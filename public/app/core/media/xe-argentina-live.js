/* Cargador en ES5 para canales en vivo alojados en Cloudflare Worker (sin listas ni claves expuestas en el repo). */
(function (w) {
  "use strict";
  var loaded = false;
  var loading = false;
  var lastFailTs = 0;
  var waiters = [];
  var resolveCache = {};
  var groups = {
    argentina: [],
    sensa: [],
    deportes: []
  };

  w.__ARG_CHANNELS = groups.argentina;
  w.__SENSA_ARG_CHANNELS = groups.sensa;
  w.__SPORTS_ARG_CHANNELS = groups.deportes;

  function trimSlash(u) {
    return String(u || "").replace(/\/+$/, "");
  }

  function relayBase() {
    if (w.XuperRelay && typeof w.XuperRelay.relayBase === "function") {
      return trimSlash(w.XuperRelay.relayBase());
    }
    var cfg = w.XuperConfig;
    if (!cfg || cfg.RELAY_ENABLED === false) return "";
    var raw = trimSlash(cfg.RELAY_URL || "");
    if (!raw || !/^https?:\/\//i.test(raw)) return "";
    if (typeof cfg.isTrustedRelayUrl === "function" && !cfg.isTrustedRelayUrl(raw)) return "";
    return raw;
  }

  function normGroup(id) {
    var s = String(id || "").toLowerCase();
    if (s === "sensa" || s === "sensa-argentina") return "sensa";
    if (s === "deportes" || s === "sports" || s === "xsy_deportes") return "deportes";
    return "argentina";
  }

  function copy(list) {
    return (list || []).slice();
  }

  function httpGetJson(url, cb) {
    var XHR = w.XMLHttpRequest || (typeof XMLHttpRequest !== "undefined" ? XMLHttpRequest : null);
    if (XHR) {
      try {
        var xhr = new XHR();
        var done = false;
        xhr.open("GET", url, true);
        xhr.timeout = 12000;
        xhr.onreadystatechange = function () {
          if (done || xhr.readyState !== 4) return;
          done = true;
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              cb(null, JSON.parse(xhr.responseText || "{}"));
            } catch (e) {
              cb(e, null);
            }
          } else {
            cb(new Error("HTTP " + (xhr.status || 0)), null);
          }
        };
        xhr.onerror = function () {
          if (!done) { done = true; cb(new Error("Error de red"), null); }
        };
        xhr.ontimeout = function () {
          if (!done) { done = true; cb(new Error("Tiempo de espera agotado"), null); }
        };
        xhr.send(null);
        return;
      } catch (_) {}
    }
    var fetchFn = w.fetch || (typeof fetch === "function" ? fetch : null);
    if (fetchFn) {
      fetchFn(url, { method: "GET", cache: "no-store" }).then(function (r) {
        if (!r || !r.ok) throw new Error("HTTP " + (r ? r.status : 0));
        return r.json();
      }).then(function (j) {
        cb(null, j);
      }, function (err) {
        cb(err || new Error("Error de red"), null);
      });
      return;
    }
    cb(new Error("Sin transporte HTTP disponible"), null);
  }

  function flushWaiters() {
    var q = waiters.slice();
    waiters = [];
    for (var i = 0; i < q.length; i++) {
      try { q[i](); } catch (_) {}
    }
  }

  function ensureLoaded(cb, forceReload) {
    if (loaded && !forceReload) {
      if (typeof cb === "function") cb();
      return;
    }
    if (!forceReload && lastFailTs && (Date.now() - lastFailTs) < 4000) {
      if (typeof cb === "function") cb();
      return;
    }
    if (typeof cb === "function") waiters.push(cb);
    if (loading && !forceReload) return;

    var base = relayBase();
    if (!base) {
      loading = false;
      lastFailTs = Date.now();
      flushWaiters();
      return;
    }

    loading = true;
    httpGetJson(base + "/live/channels?group=all", function (err, json) {
      loading = false;
      if (!err && json && json.ok && json.groups) {
        groups.argentina = Array.isArray(json.groups.argentina) ? json.groups.argentina : [];
        groups.sensa = Array.isArray(json.groups.sensa) ? json.groups.sensa : [];
        groups.deportes = Array.isArray(json.groups.deportes) ? json.groups.deportes : [];
        w.__ARG_CHANNELS = groups.argentina;
        w.__SENSA_ARG_CHANNELS = groups.sensa;
        w.__SPORTS_ARG_CHANNELS = groups.deportes;
        loaded = true;
        lastFailTs = 0;
        if (typeof w.__onXeArgentinaLiveLoaded === "function") {
          try { w.__onXeArgentinaLiveLoaded(); } catch (_) {}
        }
      } else {
        lastFailTs = Date.now();
      }
      flushWaiters();
    });
  }

  function get(id) {
    return copy(groups[normGroup(id)]);
  }

  function loadGroup(id, cb) {
    ensureLoaded(function () {
      if (typeof cb === "function") cb(get(id));
    });
  }

  function resolve(code, cb, forceRefresh) {
    var cleanCode = String(code || "").replace(/^\s+|\s+$/g, "");
    if (!cleanCode) {
      if (typeof cb === "function") cb(new Error("Falta identificador del canal"), null);
      return;
    }
    var cached = resolveCache[cleanCode];
    if (!forceRefresh && cached && (Date.now() - cached.ts) < 90000) {
      if (typeof cb === "function") cb(null, cached.data);
      return;
    }
    var base = relayBase();
    if (!base) {
      if (typeof cb === "function") cb(new Error("Worker no configurado"), null);
      return;
    }
    httpGetJson(base + "/live/resolve?code=" + encodeURIComponent(cleanCode), function (err, json) {
      if (!err && json && json.ok && (json.url || json.proxyPath)) {
        resolveCache[cleanCode] = { ts: Date.now(), data: json };
        if (typeof cb === "function") cb(null, json);
        return;
      }
      var msg = (json && json.error) || (err && err.message) || "Canal no disponible";
      if (typeof cb === "function") cb(new Error(msg), null);
    });
  }

  w.XeArgentinaLive = {
    loadGroup: loadGroup,
    whenReady: function (cb) { loadGroup("argentina", cb); },
    whenSensaReady: function (cb) { loadGroup("sensa", cb); },
    whenSportsReady: function (cb) { loadGroup("deportes", cb); },
    whenAllReady: function (cb) {
      ensureLoaded(function () {
        if (typeof cb === "function") {
          cb({
            argentina: copy(groups.argentina),
            sensa: copy(groups.sensa),
            deportes: copy(groups.deportes)
          });
        }
      });
    },
    get: get,
    resolve: resolve,
    reload: function (cb) {
      loaded = false;
      lastFailTs = 0;
      ensureLoaded(cb, true);
      return true;
    },
    parse: function () { return copy(groups.argentina); },
    channels: function () { return copy(groups.argentina); }
  };

  if (typeof setTimeout === "function") {
    setTimeout(function () { ensureLoaded(); }, 0);
  }
})(window);
