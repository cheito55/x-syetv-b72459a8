/* ============================================================================
   X-SyEtv · Canales de Argentina (categoría "Argentina" de Canales en vivo)
   Famelack arma su lista de TV con el proyecto iptv-org; acá se lee la misma
   lista de Argentina (playlist pública M3U) y se convierte en canales como los
   demás de la app: window.__ARG_CHANNELS.
   - Se descarga al iniciar (sin bloquear) y se guarda una copia en localStorage,
     así la categoría sigue funcionando sin conexión con la fuente.
   - La reproducción usa el mismo reproductor de la app (HLS con respaldo por el Worker).
   ES5 a propósito: debe correr en Chromium 69 (Samsung Tizen 5.5) y TVs viejas.
   ============================================================================ */
(function (w) {
  "use strict";

  var SOURCES = [
    "https://iptv-org.github.io/iptv/countries/ar.m3u"
  ];
  var CACHE_KEY = "xe_arg_live_v1";
  var CACHE_TTL = 12 * 60 * 60 * 1000; /* refresca cada 12 h */
  var MAX_CHANNELS = 400;

  w.__ARG_CHANNELS = w.__ARG_CHANNELS || [];
  var waiters = [];
  var loading = false;
  var loaded = false;

  function slug(s) {
    return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
  }

  /* Lee los atributos tvg-id="..." tvg-logo="..." de una línea #EXTINF */
  function attr(line, name) {
    var m = new RegExp(name + '="([^"]*)"', "i").exec(line);
    return m ? m[1] : "";
  }

  function parseM3u(text) {
    var lines = String(text || "").split(/\r?\n/);
    var out = [];
    var cur = null;
    for (var i = 0; i < lines.length; i++) {
      var ln = lines[i].replace(/^\s+|\s+$/g, "");
      if (!ln) continue;
      if (ln.indexOf("#EXTINF") === 0) {
        var comma = ln.lastIndexOf(",");
        var rawName = comma >= 0 ? ln.slice(comma + 1) : "";
        cur = { id: attr(ln, "tvg-id"), logo: attr(ln, "tvg-logo"), group: attr(ln, "group-title"), raw: rawName };
        continue;
      }
      if (ln.charAt(0) === "#") continue;
      if (cur && /^https?:\/\//i.test(ln)) {
        cur.url = ln;
        out.push(cur);
      }
      cur = null;
    }
    return out;
  }

  function cleanName(raw) {
    return String(raw || "")
      .replace(/\s*\[[^\]]*\]/g, "")        /* [Geo-blocked], [Not 24/7] */
      .replace(/\s*\(\s*\d{3,4}[pi]\s*\)/gi, "") /* (1080p) */
      .replace(/\s+/g, " ")
      .replace(/^\s+|\s+$/g, "");
  }

  function qualityOf(raw) {
    var m = /\(\s*(\d{3,4})[pi]\s*\)/i.exec(String(raw || ""));
    return m ? parseInt(m[1], 10) : 0;
  }

  function isRestricted(raw) {
    return /geo-?blocked/i.test(String(raw || ""));
  }

  /* Convierte entradas M3U en canales con la forma que usa el resto de la app. */
  function buildChannels(entries) {
    var byName = {};
    var order = [];
    var i;
    for (i = 0; i < entries.length; i++) {
      var e = entries[i];
      var name = cleanName(e.raw);
      if (!name || !e.url) continue;
      var key = name.toLowerCase();
      var score = (isRestricted(e.raw) ? 0 : 10000) + qualityOf(e.raw);
      var prev = byName[key];
      if (!prev) {
        byName[key] = { e: e, name: name, score: score };
        order.push(key);
      } else if (score > prev.score) {
        byName[key] = { e: e, name: name, score: score };
      }
    }
    var list = [];
    for (i = 0; i < order.length && list.length < MAX_CHANNELS; i++) {
      var it = byName[order[i]];
      var code = "arg-" + slug(it.e.id || it.name);
      list.push({
        channelCode: code,
        index: 8000 + list.length,
        name: it.name,
        logo: it.e.logo || "",
        uhd: false,
        fav: false,
        now: "En vivo",
        next: "",
        time: "EN VIVO",
        url: it.e.url,
        streamUrl: it.e.url,
        liveAddressList: [],
        _restricted: isRestricted(it.e.raw)
      });
    }
    /* los que no tienen bloqueo geográfico primero, el resto al final (orden estable) */
    var good = [], bad = [];
    for (i = 0; i < list.length; i++) (list[i]._restricted ? bad : good).push(list[i]);
    list = good.concat(bad);
    for (i = 0; i < list.length; i++) { list[i].index = 8000 + i; delete list[i]._restricted; }
    return list;
  }

  function readCache() {
    try {
      var raw = w.localStorage && w.localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (o && o.list && o.list.length) return o;
    } catch (e) {}
    return null;
  }
  function writeCache(list) {
    try { w.localStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), list: list })); } catch (e) {}
  }

  function finish() {
    loading = false;
    loaded = true;
    var ws = waiters.slice();
    waiters = [];
    for (var i = 0; i < ws.length; i++) { try { ws[i](w.__ARG_CHANNELS); } catch (e) {} }
  }

  function fetchText(url, cb) {
    var done = false;
    function end(err, text) { if (done) return; done = true; cb(err, text); }
    try {
      var xhr = new XMLHttpRequest();
      xhr.open("GET", url, true);
      xhr.timeout = 20000;
      xhr.onload = function () {
        if (xhr.status >= 200 && xhr.status < 300 && xhr.responseText) end(null, xhr.responseText);
        else end(new Error("http " + xhr.status));
      };
      xhr.onerror = function () { end(new Error("network")); };
      xhr.ontimeout = function () { end(new Error("timeout")); };
      xhr.send();
    } catch (e) { end(e); }
  }

  function loadFromSources(idx) {
    if (idx >= SOURCES.length) { finish(); return; }
    fetchText(SOURCES[idx], function (err, text) {
      if (err) { loadFromSources(idx + 1); return; }
      var list = buildChannels(parseM3u(text));
      if (!list.length) { loadFromSources(idx + 1); return; }
      w.__ARG_CHANNELS = list;
      writeCache(list);
      finish();
    });
  }

  /* cb(canales) se llama cuando la lista está lista (o cuando ya no hay más que esperar). */
  function whenReady(cb) {
    if (loaded || w.__ARG_CHANNELS.length) { cb(w.__ARG_CHANNELS); start(); return; }
    waiters.push(cb);
    start();
  }

  function start() {
    if (loading || loaded) return;
    loading = true;
    var cache = readCache();
    if (cache) {
      w.__ARG_CHANNELS = cache.list;
      if (Date.now() - (cache.t || 0) < CACHE_TTL) { finish(); return; }
      /* copia vieja: se usa ya mismo y se refresca en segundo plano */
      var ws = waiters.slice();
      waiters = [];
      for (var i = 0; i < ws.length; i++) { try { ws[i](w.__ARG_CHANNELS); } catch (e) {} }
      loadFromSources(0);
      return;
    }
    loadFromSources(0);
  }

  w.XeArgentinaLive = {
    whenReady: whenReady,
    reload: function () { loaded = false; loading = false; start(); },
    parse: function (text) { return buildChannels(parseM3u(text)); },
    channels: function () { return w.__ARG_CHANNELS; }
  };

  /* Precarga al iniciar, sin frenar la pantalla. */
  setTimeout(start, 1500);
})(window);
