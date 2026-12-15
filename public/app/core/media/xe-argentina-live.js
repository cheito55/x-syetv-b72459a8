/* Cargador complementario de TV en vivo y Agenda Deportiva para X-SyEtv Worker v7.21.0 (ES5 compatible Tizen/webOS/Web) */
(function (w) {
  "use strict";

  var LIVE_LIST_TTL_MS = 10 * 60 * 1000;
  var SPORTS_TTL_MS = 5 * 60 * 1000;

  var unifiedList = [];
  var categoryList = [];
  var groups = { argentina: [], deportes: [] };
  var resolveCache = {};
  var waiters = [];
  var loaded = false;
  var loadedTs = 0;
  var loading = false;
  var lastFailTs = 0;

  var sportsEventsCache = [];
  var sportsLoadedTs = 0;

  function relayBase() {
    try {
      if (w.XuperRelay && typeof w.XuperRelay.relayBase === "function") {
        return String(w.XuperRelay.relayBase() || "").replace(/\/+$/, "");
      }
      if (w.XuperConfig && w.XuperConfig.RELAY_URL) {
        return String(w.XuperConfig.RELAY_URL || "").replace(/\/+$/, "");
      }
    } catch (_) {}
    return "";
  }

  function badgeUrl(label) {
    var base = relayBase();
    var text = String(label || "TV");
    if (base) return base + "/img?badge=" + encodeURIComponent(text);
    return "";
  }

  function normalizeLogoUrl(rawLogo, name) {
    var s = String(rawLogo || "").replace(/^\s+|\s+$/g, "");
    if (!s) return badgeUrl(name);
    if (s.indexOf("//") === 0) s = "https:" + s;
    var nested = /^https?:\/\/(?:i\.)?postimg\.cc\/[^/]+\/(https?:\/\/.+)$/i.exec(s);
    if (nested) s = nested[1].replace(/^\s+|\s+$/g, "");
    var base = relayBase();
    if (base && /^https?:\/\//i.test(s) && s.indexOf(base + "/img") !== 0) {
      return base + "/img?url=" + encodeURIComponent(s) + "&label=" + encodeURIComponent(String(name || "TV"));
    }
    return s || badgeUrl(name);
  }

  function stripAcc(s) {
    var str = String(s || "");
    if (str.normalize) str = str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return str.toLowerCase();
  }

  function canonicalKey(rawName) {
    var rawLow = stripAcc(rawName).replace(/\|.*$/, "").replace(/\[[^\]]*\]/g, "").replace(/\([^)]*\)/g, "").trim();
    var s = rawLow.replace(/\b(hd|fhd|uhd|4k|sd|tv|en vivo|live|oficial|latino|panregional|argentina|ar)\b/g, " ").replace(/\s+/g, " ").trim();
    if (/\brosario\b/.test(rawLow)) {
      if (/\btelefe\b/.test(s)) return "teleferosario";
      if (/\b(el tres|canal 3|lt83)\b/.test(s)) return "eltresrosario";
      if (/\bsomos\b/.test(s)) return "somosrosario";
    }
    if (/^(?:el\s*trece|eltrece|canal\s*13)$/.test(s) || /\beltrece\b|\bel trece\b/.test(rawLow)) return "eltrece";
    if (/^(?:telefe|canal\s*11)$/.test(s)) return "telefe";
    if (/^(?:america(?:\s*2)?|america\s*tv)$/.test(s)) return "americatv";
    if (/^(?:el\s*nueve|el\s*9|canal\s*9)$/.test(s)) return "elnueve";
    if (/^(?:tv\s*publica|canal\s*7|tvp)$/.test(s)) return "tvpublica";
    if (/^(?:tn|todo noticias)$/.test(s)) return "tn";
    if (/^espn\s*2$/.test(s)) return "espn2";
    if (/^espn\s*3$/.test(s)) return "espn3";
    if (/^espn\s*4$/.test(s)) return "espn4";
    if (/^espn\s*(?:1)?$/.test(s)) return "espn";
    if (/^tyc\s*sports?$/.test(s)) return "tycsports";
    if (/^hbo\s*(?:1)?$/.test(s)) return "hbo";
    if (/^hbo\s*2$/.test(s)) return "hbo2";
    if (/^hbo\s*plus$/.test(s)) return "hboplus";
    return s.replace(/[^a-z0-9+]+/g, "") || rawLow.replace(/[^a-z0-9+]+/g, "");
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
    item.group = item.category || item.group || groupName || "argentina";
    item.category = item.category || item.group || "argentina";
    item.categoryLabel = item.categoryLabel || "TV en vivo";
    item.country = item.country || (item.primarySource && item.primarySource.country) || "LATAM";
    item.language = item.language || (item.primarySource && item.primarySource.language) || "es";
    item.logo = normalizeLogoUrl(item.logo, label);
    item.fallbackLogo = badgeUrl(label);
    item.sources = Array.isArray(item.sources) ? item.sources : [];
    return item;
  }

  function httpJson(method, url, body, cb) {
    var XHR = w.XMLHttpRequest || (typeof XMLHttpRequest !== "undefined" ? XMLHttpRequest : null);
    if (XHR) {
      try {
        var xhr = new XHR();
        var done = false;
        xhr.open(method, url, true);
        xhr.timeout = 12000;
        if (body) xhr.setRequestHeader("Content-Type", "application/json");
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
        xhr.send(body ? JSON.stringify(body) : null);
        return;
      } catch (_) {}
    }
    var fetchFn = w.fetch || (typeof fetch === "function" ? fetch : null);
    if (fetchFn) {
      var opts = { method: method, cache: "no-store" };
      if (body) {
        opts.headers = { "Content-Type": "application/json" };
        opts.body = JSON.stringify(body);
      }
      fetchFn(url, opts).then(function (r) {
        if (!r || !r.ok) throw new Error("HTTP " + (r ? r.status : 0));
        return r.json();
      }).then(function (data) {
        cb(null, data);
      }).catch(function (err) {
        cb(err || new Error("Error de red"), null);
      });
      return;
    }
    cb(new Error("Sin transporte HTTP"), null);
  }

  function flushWaiters() {
    var list = waiters.splice(0, waiters.length);
    for (var i = 0; i < list.length; i++) {
      try { list[i](unifiedList.slice()); } catch (_) {}
    }
  }

  function loadAll(cb, forceRefresh) {
    var now = Date.now();
    if (!forceRefresh && loaded && unifiedList.length && (now - loadedTs) < LIVE_LIST_TTL_MS) {
      if (typeof cb === "function") cb(unifiedList.slice());
      return;
    }
    if (typeof cb === "function") waiters.push(cb);
    if (loading) return;
    if (!forceRefresh && lastFailTs && (now - lastFailTs) < 12000) {
      flushWaiters();
      return;
    }
    var base = relayBase();
    if (!base) {
      lastFailTs = now;
      flushWaiters();
      return;
    }
    loading = true;
    var endpoint = base + "/live/channels?group=unified" + (forceRefresh ? "&refresh=1" : "");
    httpJson("GET", endpoint, null, function (err, data) {
      loading = false;
      if (!err && data && data.ok && Array.isArray(data.channels)) {
        unifiedList = data.channels.map(function (c) { return normalizeChannel(c, c.category); });
        categoryList = Array.isArray(data.categories) ? data.categories : [];
        groups.argentina = unifiedList.filter(function (c) { return (c.category === "argentina" || c.country === "Argentina") && c.category !== "deportes"; });
        groups.deportes = unifiedList.filter(function (c) { return c.category === "deportes"; });
        loaded = true;
        loadedTs = Date.now();
        lastFailTs = 0;
        if (w.XePlayerSources && typeof w.XePlayerSources.refreshActiveChannel === "function") {
          try { w.XePlayerSources.refreshActiveChannel(); } catch (_) {}
        }
      } else {
        lastFailTs = Date.now();
      }
      flushWaiters();
    });
  }

  function loadGroup(groupId, cb, forceRefresh) {
    var g = String(groupId || "unified").toLowerCase();
    loadAll(function (all) {
      if (g === "all" || g === "unified" || g === "todos") return cb(all);
      if (g === "76206" || g === "sports" || g === "deportes") {
        return cb(all.filter(function (c) { return c.category === "deportes"; }));
      }
      if (g === "argentina") {
        return cb(all.filter(function (c) { return (c.category === "argentina" || c.country === "Argentina") && c.category !== "deportes"; }));
      }
      return cb(all.filter(function (c) { return c.category === g; }));
    }, forceRefresh);
  }

  function findByCodeOrName(code, name) {
    var c = String(code || "");
    var k = name ? canonicalKey(name) : "";
    for (var i = 0; i < unifiedList.length; i++) {
      var item = unifiedList[i];
      if (!item) continue;
      if (c && item.channelCode === c) return item;
      if (k && canonicalKey(item.name) === k) return item;
    }
    return null;
  }

  function resolve(code, cb, forceRefresh, sourceIndex) {
    var c = String(code || "").replace(/^\s+|\s+$/g, "");
    if (!c) return cb(new Error("Código inválido"), null);
    var sIdx = (sourceIndex !== undefined && sourceIndex !== null && sourceIndex !== "") ? Number(sourceIndex) : -1;
    var cacheKey = c + "::" + (sIdx >= 0 ? sIdx : "auto");
    var now = Date.now();
    if (!forceRefresh && resolveCache[cacheKey] && (now - resolveCache[cacheKey].ts) < 90000) {
      return cb(null, resolveCache[cacheKey].data);
    }
    var base = relayBase();
    if (!base) return cb(new Error("Sin relay configurado"), null);
    var url = base + "/live/resolve?code=" + encodeURIComponent(c);
    if (sIdx >= 0) url += "&sourceIndex=" + encodeURIComponent(String(sIdx));
    httpJson("GET", url, null, function (err, data) {
      if (err || !data || !data.ok) {
        return cb(err || new Error((data && data.error) || "Canal no disponible"), null);
      }
      resolveCache[cacheKey] = { ts: Date.now(), data: data };
      cb(null, data);
    });
  }

  function reportHealth(streamUrl, ok) {
    var base = relayBase();
    if (!base || !streamUrl) return;
    httpJson("POST", base + "/live/report-health", { url: streamUrl, ok: Boolean(ok) }, function () {});
  }

  function loadSportsEvents(cb, forceRefresh) {
    var now = Date.now();
    if (!forceRefresh && sportsEventsCache.length && (now - sportsLoadedTs) < SPORTS_TTL_MS) {
      return cb(null, sportsEventsCache.slice());
    }
    var base = relayBase();
    if (!base) return cb(new Error("Sin relay configurado"), []);
    var url = base + "/live/sports-events" + (forceRefresh ? "?refresh=1" : "");
    httpJson("GET", url, null, function (err, data) {
      if (err || !data || !data.ok || !Array.isArray(data.events)) {
        return cb(err || new Error("No se pudo cargar la agenda deportiva"), []);
      }
      sportsEventsCache = data.events;
      sportsLoadedTs = Date.now();
      cb(null, sportsEventsCache.slice());
    });
  }

  w.XeArgentinaLive = {
    load: function (cb) { return loadGroup("argentina", cb); },
    loadGroup: loadGroup,
    loadAll: loadAll,
    getAll: function () { return unifiedList.slice(); },
    getCategories: function () { return categoryList.slice(); },
    getByCode: function (code) { return findByCodeOrName(code, ""); },
    findByCodeOrName: findByCodeOrName,
    canonicalKey: canonicalKey,
    resolve: resolve,
    reportHealth: reportHealth,
    loadSportsEvents: loadSportsEvents,
    fallbackLogo: function (chOrName) {
      if (chOrName && typeof chOrName === "object") return chOrName.fallbackLogo || badgeUrl(chOrName.name || "TV");
      return badgeUrl(chOrName);
    },
    isSupportedChannelCode: function (code) {
      var s = String(code || "");
      return s.indexOf("ch-") === 0 || s.indexOf("arg-") === 0 || s.indexOf("dep-") === 0 || s.indexOf("yt-") === 0;
    }
  };

  setTimeout(function () { loadAll(function () {}, false); }, 400);
})(window);
