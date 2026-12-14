/* Cargador en ES5 para canales en vivo alojados en Cloudflare Worker (sin listas ni claves expuestas en el repo). */
(function (w) {
  "use strict";
  var loaded = false;
  var loading = false;
  var lastFailTs = 0;
  var baseWaitTries = 0;
  var baseWaitTimer = null;
  var waiters = [];
  var resolveCache = {};
  var activeResolveXhr = null;
  var activeResolveAbort = null;
  var resolveTicket = 0;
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
      var fromRelay = trimSlash(w.XuperRelay.relayBase());
      if (fromRelay && /^https?:\/\//i.test(fromRelay)) return fromRelay;
    }
    var cfg = w.XuperConfig;
    if (cfg && cfg.RELAY_ENABLED === false) return "";
    var candidates = [
      cfg && cfg.RELAY_URL,
      cfg && cfg.DEFAULT_RELAY_URL,
      w.RELAY_URL,
      w.DEFAULT_RELAY_URL
    ];
    for (var i = 0; i < candidates.length; i++) {
      var raw = trimSlash(candidates[i]);
      if (!raw || !/^https?:\/\//i.test(raw)) continue;
      if (cfg && typeof cfg.isTrustedRelayUrl === "function" && !cfg.isTrustedRelayUrl(raw)) continue;
      return raw;
    }
    return "";
  }

  function cleanStreamTail(u) {
    return String(u || "").replace(/^\s+|\s+$/g, "").replace(/\?\*$/, "").replace(/#t=[^&]*$/i, "");
  }

  function isCorsBlockedHost(rawUrl) {
    return /(?:^|\/\/|\.)(?:sensa\.com\.ar|rcs\.net\.ar|providers\.com\.ar|cvattv\.com\.ar)(?:[:\/?#]|$)/i.test(String(rawUrl || ""));
  }

  function shouldForceProxy(item, rawUrl) {
    var u = String(rawUrl || "");
    if (!u || /\/stream\?url=/i.test(u)) return false;
    if (item && (item.referer || item.origin || item.userAgent || item.isDash || item.drmScheme)) return true;
    if (isCorsBlockedHost(u)) return true;
    return !!(w.location && w.location.protocol === "https:" && /^http:\/\//i.test(u));
  }

  function buildProxiedUrl(rawUrl, item) {
    var base = relayBase();
    var clean = cleanStreamTail(rawUrl);
    if (!base || !clean || /\/stream\?url=/i.test(clean)) return clean;
    var out = base + "/stream?url=" + encodeURIComponent(clean);
    if (item) {
      if (item.referer && /^https?:\/\//i.test(item.referer)) out += "&h_ref=" + encodeURIComponent(item.referer);
      if (item.origin && /^https?:\/\//i.test(item.origin)) out += "&h_org=" + encodeURIComponent(item.origin);
      if (item.userAgent) out += "&h_ua=" + encodeURIComponent(item.userAgent);
    }
    return out;
  }

  function abortInflight() {
    resolveTicket += 1;
    if (activeResolveXhr) { try { activeResolveXhr.abort(); } catch (_) {} activeResolveXhr = null; }
    if (activeResolveAbort) { try { activeResolveAbort.abort(); } catch (_) {} activeResolveAbort = null; }
  }

  function parseClearKeysFromUri(uri) {
    if (!uri) return undefined;
    var str = String(uri), out = {}, qIdx = str.indexOf("?"), query, parts, keyId = "", keyVal = "", count = 0;
    if (qIdx === -1) return undefined;
    query = str.slice(qIdx + 1).split("#")[0]; parts = query.split("&");
    for (var i = 0; i < parts.length; i++) {
      var eq = parts[i].indexOf("="); if (eq === -1) continue;
      var k, v;
      try { k = decodeURIComponent(parts[i].slice(0, eq)).toLowerCase().replace(/^\s+|\s+$/g, ""); } catch (_) { k = parts[i].slice(0, eq).toLowerCase(); }
      try { v = decodeURIComponent(parts[i].slice(eq + 1)); } catch (_) { v = parts[i].slice(eq + 1); }
      v = v.replace(/[^0-9a-fA-F]/g, "").toLowerCase();
      if ((k === "keyid" || k === "kid" || k === "id[]" || k === "id") && v.length === 32) keyId = v;
      else if ((k === "key" || k === "k") && v.length === 32) keyVal = v;
      if (keyId && keyVal) { out[keyId] = keyVal; count++; keyId = ""; keyVal = ""; }
    }
    return count ? out : undefined;
  }

  function badgeUrl(name) {
    var label = String(name || "TV").replace(/^\s+|\s+$/g, "") || "TV";
    var base = relayBase();
    if (!base) return "";
    return base + "/img?badge=" + encodeURIComponent(label);
  }

  function fallbackLogo(channelOrName) {
    if (channelOrName && typeof channelOrName === "object") {
      return badgeUrl(channelOrName.name || channelOrName.title || channelOrName.channelCode || "TV");
    }
    return badgeUrl(channelOrName);
  }

  function normalizeLogoUrl(rawLogo, name) {
    var s = String(rawLogo || "").replace(/^\s+|\s+$/g, "");
    if (!s) return badgeUrl(name);
    if (s.indexOf("//") === 0) s = "https:" + s;
    var nested = /^https?:\/\/(?:i\.)?postimg\.cc\/[^/]+\/(https?:\/\/.+)$/i.exec(s);
    if (nested) s = nested[1].replace(/^\s+|\s+$/g, "");
    return s || badgeUrl(name);
  }

  function normalizeChannel(ch, groupName) {
    var item = {};
    var k;
    if (ch && typeof ch === "object") {
      for (k in ch) {
        if (Object.prototype.hasOwnProperty.call(ch, k)) item[k] = ch[k];
      }
    }
    var label = String(item.name || item.channelCode || "TV");
    var badge = badgeUrl(label);
    item.group = item.group || groupName || "argentina";
    item.logo = normalizeLogoUrl(item.logo, label);
    item.fallbackLogo = badge;
    return item;
  }

  function normalizeChannelList(list, groupName) {
    var src = Array.isArray(list) ? list : [];
    var out = [];
    for (var i = 0; i < src.length; i++) {
      out.push(normalizeChannel(src[i], groupName));
    }
    return out;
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

  function httpGetJson(url, cb, opts) {
    opts = opts || {};
    var trackResolve = !!opts.trackResolve;
    var XHR = w.XMLHttpRequest || (typeof XMLHttpRequest !== "undefined" ? XMLHttpRequest : null);
    if (XHR) {
      try {
        var xhr = new XHR(), done = false;
        if (trackResolve) activeResolveXhr = xhr;
        function finish(err, data) { if (done) return; done = true; if (trackResolve && activeResolveXhr === xhr) activeResolveXhr = null; cb(err, data); }
        xhr.open("GET", url, true); xhr.timeout = opts.timeout || 10000;
        xhr.onreadystatechange = function () { if (xhr.readyState !== 4 || done) return; if (xhr.status >= 200 && xhr.status < 300) { try { finish(null, JSON.parse(xhr.responseText || "{}")); } catch (e) { finish(e, null); } } else finish(new Error(xhr.status ? "HTTP " + xhr.status : "Solicitud cancelada"), null); };
        xhr.onerror = function () { finish(new Error("Error de red"), null); };
        xhr.ontimeout = function () { finish(new Error("Tiempo de espera agotado"), null); };
        xhr.send(null); return;
      } catch (_) {}
    }
    var fetchFn = w.fetch || (typeof fetch === "function" ? fetch : null);
    if (fetchFn) {
      var ctrl = typeof AbortController === "function" ? new AbortController() : null;
      if (trackResolve && ctrl) activeResolveAbort = ctrl;
      fetchFn(url, { method: "GET", cache: "no-store", signal: ctrl ? ctrl.signal : undefined }).then(function (r) {
        if (!r || !r.ok) throw new Error("HTTP " + (r ? r.status : 0)); return r.json();
      }).then(function (j) { if (trackResolve && activeResolveAbort === ctrl) activeResolveAbort = null; cb(null, j); }, function (err) { if (trackResolve && activeResolveAbort === ctrl) activeResolveAbort = null; cb(err || new Error("Error de red"), null); });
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
      if (typeof setTimeout === "function" && baseWaitTries < 15) {
        baseWaitTries += 1;
        if (!baseWaitTimer) {
          baseWaitTimer = setTimeout(function () {
            baseWaitTimer = null;
            ensureLoaded(null, true);
          }, 200);
        }
        return;
      }
      baseWaitTries = 0;
      loading = false;
      lastFailTs = Date.now();
      flushWaiters();
      return;
    }

    baseWaitTries = 0;
    loading = true;
    httpGetJson(base + "/live/channels?group=all", function (err, json) {
      loading = false;
      if (!err && json && json.ok && json.groups) {
        groups.argentina = normalizeChannelList(json.groups.argentina, "argentina");
        groups.sensa = normalizeChannelList(json.groups.sensa, "sensa");
        groups.deportes = normalizeChannelList(json.groups.deportes, "deportes");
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

  function normalizeResolvedPayload(json, cleanCode) {
    var out = {}, k;
    if (json && typeof json === "object") for (k in json) if (Object.prototype.hasOwnProperty.call(json, k)) out[k] = json[k];
    var directClean = cleanStreamTail(out.directUrl || "");
    var rawPlay = cleanStreamTail(out.url || out.proxyPath || out.streamUrl || directClean);
    var probeUrl = directClean || rawPlay;
    out.ok = true; out.returnValue = true; out.channelCode = String(out.channelCode || cleanCode);
    out.directUrl = directClean; out.referer = String(out.referer || ""); out.origin = String(out.origin || ""); out.userAgent = String(out.userAgent || "");
    out.drmScheme = String(out.drmScheme || ""); out.drmLicenseUri = String(out.drmLicenseUri || "");
    out.clearKeys = out.clearKeys && typeof out.clearKeys === "object" && Object.keys(out.clearKeys).length ? out.clearKeys : parseClearKeysFromUri(out.drmLicenseUri);
    if (out.clearKeys && out.drmScheme === "clearkey") out.drmLicenseUri = "";
    out.isDash = !!(out.isDash || /\.mpd(?:$|[?#])|\/manifest(?:\.mpd)?(?:$|[?#])/i.test(probeUrl) || out.drmScheme);
    out.isHls = !!(!out.isDash && (out.isHls || /\.m3u8(?:$|[?#])/i.test(probeUrl)));
    var forceProxy = shouldForceProxy(out, probeUrl), proxied = buildProxiedUrl(directClean || rawPlay, out);
    out.url = forceProxy ? (out.proxyPath || proxied || rawPlay) : (rawPlay || proxied);
    out.proxyPath = String(out.proxyPath || proxied || out.url);
    out.streamUrl = String(out.streamUrl || out.proxyPath || out.url);
    out.forceProxy = forceProxy;
    return out;
  }

  function resolve(code, cb, forceRefresh) {
    var cleanCode = String(code || "").replace(/^\s+|\s+$/g, "");
    var done = typeof cb === "function" ? cb : null;
    var promise = null;
    if (!done && typeof w.Promise === "function") {
      promise = new w.Promise(function (res, rej) {
        done = function (err, data) {
          if (err) rej(err);
          else res(data);
        };
      });
    }

    if (!cleanCode) {
      if (done) done(new Error("Falta identificador del canal"), null);
      return promise;
    }

    abortInflight();
    var myTicket = resolveTicket;
    var cached = resolveCache[cleanCode];
    if (!forceRefresh && cached && (Date.now() - cached.ts) < 90000) {
      if (done) done(null, cached.data);
      return promise;
    }

    function attemptResolve(attemptNum) {
      if (myTicket !== resolveTicket) return;
      var base = relayBase();
      if (!base) {
        if (attemptNum === 0 && typeof setTimeout === "function") {
          setTimeout(function () { attemptResolve(1); }, 250);
          return;
        }
        if (done) done(new Error("Worker no configurado"), null);
        return;
      }

      var noCache = Boolean(forceRefresh || attemptNum > 0);
      var reqUrl = base + "/live/resolve?code=" + encodeURIComponent(cleanCode) + (noCache ? "&_r=1" : "");
      httpGetJson(reqUrl, function (err, json) {
        if (myTicket !== resolveTicket) return;
        if (!err && json && json.ok && (json.url || json.proxyPath || json.streamUrl || json.directUrl)) {
          var normalized = normalizeResolvedPayload(json, cleanCode);
          resolveCache[cleanCode] = { ts: Date.now(), data: normalized };
          if (done) done(null, normalized);
          return;
        }
        if (attemptNum < 1) {
          attemptResolve(attemptNum + 1);
          return;
        }
        var msg = (json && json.error) || (err && err.message) || "Canal no disponible";
        if (done) done(new Error(msg), null);
      }, { trackResolve: true, timeout: 9000 });
    }

    attemptResolve(0);
    return promise;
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
    abortResolve: abortInflight,
    shouldForceProxy: shouldForceProxy,
    badgeUrl: badgeUrl,
    fallbackLogo: fallbackLogo,
    reload: function (cb) {
      loaded = false;
      lastFailTs = 0;
      baseWaitTries = 0;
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
