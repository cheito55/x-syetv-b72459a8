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

  /* Canales argentinos que transmiten en vivo por YouTube (id de canal UC…).
     Se agregan solo si no están ya en la lista M3U. Para sumar otro, basta una línea más:
     { name: "Nombre", id: "UC…", alias: ["otro nombre con el que aparece en la lista"] } */
  var YT_CHANNELS = [
    { name: "TN", id: "UCj6PcyLvpnIRT_2W_mwa9Aw", alias: ["Todo Noticias", "TN Todo Noticias"] },
    { name: "C5N", id: "UCFgk2Q2mVO1BklRQhSv6p0w", alias: ["Canal 5 Noticias"] },
    { name: "A24", id: "UCR9120YBAqMfntqgRTKmkjQ", alias: ["A24 Noticias"] },
    { name: "LN+", id: "UCba3hpU7EFBSk817y9qZkiA", alias: ["LN Plus", "La Nacion Mas", "LN mas"] },
    { name: "Canal 26", id: "UCrpMfcQNog595v5gAS-oUsQ", alias: ["Canal 26 Noticias"] },
    { name: "Crónica TV", id: "UCT7KFGv6s2a-rh2Jq8ZdM1g", alias: ["Cronica"] },
    { name: "Infobae TV", id: "UCvsU0EGXN7Su7MfNqcTGNHg", alias: ["Infobae"] },
    { name: "Telefe Noticias", id: "UChxGASjdNEYHhVKpl667Huw", alias: [] },
    { name: "elTrece", id: "UC0DM_mHV2u6dj8ig51GkQwg", alias: ["El Trece", "Canal 13", "Canal 13 Argentina"] },
    { name: "América TV", id: "UC6NVDkuzY2exMOVFw4i9oHw", alias: ["America", "America 2", "América 2"] },
    { name: "TV Pública Noticias", id: "UCqmZBc7T8J5TFuRT5uf-j_g", alias: ["Canal 7 Noticias", "Canal Siete Noticias"] },
    { name: "El Nueve", id: "UCUT4NmGqjrVpKf2JyiS_bbA", alias: ["Canal 9", "Canal 9 Argentina", "El 9"] },
    { name: "Canal de la Ciudad", id: "UCOV_Vx1baZJY9Tfvgm-UI3w", alias: ["La Ciudad"] },
    { name: "El Tres Rosario", id: "UCW1sJwBOGgPhSPXJ-6pjF6w", alias: ["El Tres", "El Tres TV", "Canal 3 Rosario", "LT83", "LT 83 Canal 3"] },
    { name: "Telefe Córdoba", id: "UC3OQ66wEJaOPHK25IBdWR_g", alias: ["Telefe Cordoba"] },
    { name: "Canal 10 Córdoba", id: "UCUzonpa3XKurQVycdMY70XQ", alias: ["Canal 10 Cordoba", "Canal 10"] }
  ];

  w.__ARG_CHANNELS = w.__ARG_CHANNELS || [];
  var waiters = [];
  var loading = false;
  var loaded = false;

  function slug(s) {
    var t = String(s || "").toLowerCase();
    try { t = t.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); } catch (e) {}
    return t.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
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

  /* Clave para comparar nombres: sin tildes, sin mayúsculas ni adornos (HD, TV, canal, argentina…) */
  function nameKey(name) {
    var t = String(name || "").toLowerCase();
    try { t = t.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); } catch (e) {}
    t = t.replace(/\b(hd|fhd|uhd|sd|tv|canal|argentina|ar|en vivo|live|oficial)\b/g, " ");
    return t.replace(/[^a-z0-9+]+/g, "");
  }

  /* Canales de YouTube que todavía no están en la lista M3U (no se duplican). */
  function buildYoutubeChannels(existing, startIndex) {
    var have = {};
    var i, j;
    for (i = 0; i < existing.length; i++) {
      var k = nameKey(existing[i].name);
      if (k) have[k] = true;
    }
    var out = [];
    for (i = 0; i < YT_CHANNELS.length; i++) {
      var y = YT_CHANNELS[i];
      var keys = [nameKey(y.name)].concat((function (al) { var r = []; for (var a = 0; a < al.length; a++) r.push(nameKey(al[a])); return r; })(y.alias || []));
      var dup = false;
      for (j = 0; j < keys.length; j++) if (keys[j] && have[keys[j]]) { dup = true; break; }
      if (dup) continue;
      for (j = 0; j < keys.length; j++) if (keys[j]) have[keys[j]] = true;
      out.push({
        channelCode: "yt-" + slug(y.name),
        index: startIndex + out.length,
        name: y.name,
        logo: "",
        uhd: false,
        fav: false,
        now: "En vivo",
        next: "",
        time: "EN VIVO",
        url: "",
        streamUrl: "",
        embedUrl: "https://www.youtube.com/embed/live_stream?channel=" + y.id + "&autoplay=1&playsinline=1&rel=0&modestbranding=1",
        isYoutube: true,
        liveAddressList: []
      });
    }
    return out;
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
    return list.concat(buildYoutubeChannels(list, 8000 + list.length));
  }

  function readCache() {
    try {
      var raw = w.localStorage && w.localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (o && o.list && o.list.length) {
        /* la copia guardada no trae los de YouTube nuevos: se recalculan siempre */
        var keep = [];
        for (var i = 0; i < o.list.length; i++) if (!o.list[i].isYoutube) keep.push(o.list[i]);
        o.list = keep.concat(buildYoutubeChannels(keep, 8000 + keep.length));
        return o;
      }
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
    youtube: function () { return YT_CHANNELS.slice(); },
    channels: function () { return w.__ARG_CHANNELS; }
  };

  /* Precarga al iniciar, sin frenar la pantalla. */
  setTimeout(start, 1500);
})(window);
