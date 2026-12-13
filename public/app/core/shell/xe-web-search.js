/* ============================================================================
   X-SyEtv · Buscador de Internet (OK.ru)
   Pantalla #screen-websearch: caja de búsqueda + filtro Películas / Series + resultados.
   - La búsqueda y la resolución del video las hace el Worker (/okru/search, /okru/resolve);
     el navegador no puede leer ok.ru directamente (CORS) ni guarda ninguna sesión.
   - Películas: solo videos de más de 50 min. Series: solo videos de más de 15 min.
   - El video se abre con el mismo reproductor/ficha del catálogo (host.openDetail).
   ES5 a propósito: debe correr en Chromium 69 (Samsung Tizen 5.5) y navegadores de TV viejos.
   ============================================================================ */
(function (w, d) {
  "use strict";

  var KIND_KEY = "xe_ws_kind";
  var MIN_LABEL = { movie: "más de 50 min", series: "más de 15 min" };
  var st = {
    built: false,
    host: null,
    kind: "movie",
    query: "",
    items: [],
    seen: {},
    page: 1,
    hasMore: false,
    busy: false,
    opening: false,
    seq: 0
  };
  var els = {};

  function byId(id) { return d.getElementById(id); }
  function mk(tag, cls, text) {
    var el = d.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined && text !== null) el.textContent = text;
    return el;
  }

  function relayBase() {
    try {
      var base = w.XuperRelay && w.XuperRelay.relayBase ? w.XuperRelay.relayBase() : "";
      return String(base || "").replace(/\/+$/, "");
    } catch (e) { return ""; }
  }

  function savedKind() {
    try { return localStorage.getItem(KIND_KEY) === "series" ? "series" : "movie"; } catch (e) { return "movie"; }
  }
  function saveKind(kind) {
    try { localStorage.setItem(KIND_KEY, kind); } catch (e) {}
  }

  /* GET JSON al Worker. cb(err, data). err.status trae el HTTP si lo hubo. */
  function getJson(path, cb) {
    var base = relayBase();
    if (!base) { cb({ code: "no_relay" }); return; }
    var done = false;
    function finish(err, data) { if (done) return; done = true; cb(err, data); }
    var xhr = new XMLHttpRequest();
    xhr.open("GET", base + path, true);
    xhr.timeout = 40000;
    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4) return;
      var data = null;
      try { data = JSON.parse(xhr.responseText); } catch (e) {}
      if (xhr.status >= 200 && xhr.status < 300 && data) { finish(null, data); return; }
      finish({ code: "http", status: xhr.status, data: data });
    };
    xhr.ontimeout = function () { finish({ code: "timeout" }); };
    xhr.onerror = function () { finish({ code: "network" }); };
    try { xhr.send(); } catch (e) { finish({ code: "network" }); }
  }

  function describeError(err, data) {
    if (data && (data.error === "login_required" || data.error === "cookie_missing")) {
      return data.message || "OK.ru pide iniciar sesión para buscar. Falta configurar el secret OK_COOKIE en el Worker.";
    }
    if (data && (data.error === "cookie_expired" || data.error === "login_failed")) {
      return data.message || "Las cookies de OK.ru (OK_COOKIE) caducaron. Actualiza OK_COOKIE en el Worker.";
    }
    if (data && data.error === "upstream") return (data.message || "No se pudo conectar con OK.ru.") + " Intenta de nuevo.";
    if (data && data.message) return data.message;
    if (err) {
      if (err.code === "no_relay") return "El buscador necesita la conexión del Worker, que no está disponible.";
      if (err.code === "timeout") return "OK.ru tardó demasiado en responder. Intenta de nuevo.";
      if (err.code === "network") return "Sin conexión con el Worker. Revisa tu internet.";
      if (err.code === "http" && err.status === 403) {
        return "Acceso bloqueado por origen (403). Abre la app desde https://x-syetv.lovable.app y revisa ALLOWED_ORIGINS en el Worker.";
      }
      if (err.code === "http" && err.status === 404) {
        return "El Worker no tiene activada la búsqueda de OK.ru (hay que publicar la versión 7.20.12).";
      }
      if (err.code === "http") return "El Worker respondió con error " + err.status + ".";
    }
    return "No se pudo completar la búsqueda.";
  }

  function fmtDuration(sec) {
    sec = Math.max(0, Math.floor(Number(sec) || 0));
    var h = Math.floor(sec / 3600);
    var m = Math.floor((sec % 3600) / 60);
    if (h > 0) return h + " h " + (m < 10 ? "0" : "") + m + " min";
    return m + " min";
  }

  function imgUrl(url) {
    url = String(url || "");
    if (!url) return "";
    try { if (w.XuperRelay && w.XuperRelay.imageUrl) return w.XuperRelay.imageUrl(url) || url; } catch (e) {}
    return url;
  }

  function setStatus(text, isError) {
    if (!els.status) return;
    els.status.textContent = text || "";
    els.status.className = "ws-status" + (isError ? " is-error" : "") + (text ? "" : " is-empty");
  }

  function focusEl(el) {
    if (el && st.host && st.host.focus) st.host.focus(el);
  }

  function refreshChips() {
    for (var i = 0; i < els.chips.length; i++) {
      var on = els.chips[i]._kind === st.kind;
      if (on) els.chips[i].classList.add("is-on"); else els.chips[i].classList.remove("is-on");
      els.chips[i].setAttribute("aria-pressed", on ? "true" : "false");
    }
  }

  function setKind(kind) {
    if (kind !== "movie" && kind !== "series") return;
    if (st.kind === kind) return;
    st.kind = kind;
    saveKind(kind);
    refreshChips();
    if (st.query) startSearch();
    else setStatus("Escribe qué quieres ver. Solo se muestran videos de " + MIN_LABEL[st.kind] + ".", false);
  }

  function clearResults() {
    st.items = [];
    st.seen = {};
    st.page = 1;
    st.hasMore = false;
    while (els.grid.firstChild) els.grid.removeChild(els.grid.firstChild);
    els.more.style.display = "none";
    els.results.scrollTop = 0;
  }

  function buildCard(item) {
    var card = mk("div", "ws-item focusable");
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");
    var thumb = mk("div", "ws-thumb");
    var src = imgUrl(item.thumbnail);
    if (src) {
      var img = d.createElement("img");
      img.alt = "";
      img.decoding = "async";
      img.src = src;
      img.onerror = function () { if (img.parentNode) img.parentNode.removeChild(img); };
      thumb.appendChild(img);
    }
    if (item.duration > 0) thumb.appendChild(mk("span", "ws-dur", fmtDuration(item.duration)));
    card.appendChild(thumb);
    card.appendChild(mk("div", "ws-item-title", item.title));
    card.appendChild(mk("div", "ws-item-sub", "OK.ru"));
    card._item = item;
    card._activate = function () { openItem(item, card); };
    return card;
  }

  function appendItems(list) {
    var added = 0;
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      if (!it || !it.id || st.seen[it.id]) continue;
      st.seen[it.id] = true;
      st.items.push(it);
      els.grid.appendChild(buildCell(it));
      added++;
    }
    return added;
  }

  /* ---- Canal del autor: videos y carpetas ---- */
  var ch = { stack: [], seen: {}, page: 1, busy: false, seq: 0 };

  function buildCell(item) {
    var cell = mk("div", "ws-cell");
    cell.appendChild(buildCard(item));
    var b = mk("div", "ws-channel focusable", "Ver canal");
    b._activate = function () { ch.stack = []; enter("video=" + encodeURIComponent(item.id), "Canal del autor"); };
    cell.appendChild(b);
    return cell;
  }

  function showChannel(on) {
    els.chips[0].parentNode.style.display = on ? "none" : "";
    els.grid.style.display = on ? "none" : "";
    els.more.style.display = !on && st.hasMore ? "" : "none";
    els.chBox.style.display = on ? "" : "none";
    els.go.textContent = on ? "Filtrar" : "Buscar";
    els.input.value = on ? "" : st.query;
    els.input.placeholder = on ? "Filtrar en este canal…" : "Escribe o habla el nombre…";
  }

  function enter(query, name) {
    st.seq++; st.busy = false; els.go.classList.remove("is-busy");
    ch.stack.push({ query: query, name: name });
    showChannel(true);
    load(false);
    focusEl(els.up);
  }

  function back() {
    if (!ch.stack.length) return false;
    ch.stack.pop();
    ch.seq++; ch.busy = false;
    if (ch.stack.length) { els.input.value = ""; load(false); focusEl(els.up); }
    else { showChannel(false); setStatus("", false); focusEl(els.box); }
    return true;
  }

  function filterChannel() {
    var q = String(els.input.value || "").toLowerCase().trim();
    var list = els.cgrid.children;
    for (var i = 0; i < list.length; i++) list[i].style.display = !q || list[i]._name.indexOf(q) >= 0 ? "" : "none";
  }

  /* Número para ordenar: temporada*100000 + capítulo; sin número, al final. */
  function chapterNum(title) {
    var s = String(title || "").toLowerCase(), se = 0, m;
    m = s.match(/\bs(\d{1,2})\s*e(\d{1,4})\b/) || s.match(/\b(\d{1,2})x(\d{1,3})\b/);
    if (m) return Number(m[1]) * 100000 + Number(m[2]);
    m = s.match(/(?:temporada|temp\.?)\s*(\d{1,2})/);
    if (m) { se = Number(m[1]); s = s.replace(m[0], " "); }
    m = s.match(/(?:cap[ií]tulo|cap\.?|episodio|ep\.?)\s*#?\s*(\d{1,4})/);
    if (!m) m = s.replace(/\b(19|20)\d\d\b/g, " ").match(/(\d{1,4})(?!.*\d)/);
    return m ? se * 100000 + Number(m[1]) : 1e9;
  }

  function sortChannel() {
    var list = Array.prototype.slice.call(els.cgrid.children);
    list.sort(function (a, b) { return a._num - b._num || a._pos - b._pos; });
    for (var i = 0; i < list.length; i++) els.cgrid.appendChild(list[i]);
  }

  function addCard(card, name, num) {
    card._num = num === undefined ? chapterNum(name) : num;
    card._pos = els.cgrid.children.length;
    card._name = String(name).toLowerCase();
    els.cgrid.appendChild(card);
  }

  function load(more) {
    if (ch.busy) return;
    var node = ch.stack[ch.stack.length - 1], seq = ++ch.seq;
    if (!more) {
      ch.page = 1; ch.seen = {}; ch.cursor = ""; ch.tail = [];
      while (els.cgrid.firstChild) els.cgrid.removeChild(els.cgrid.firstChild);
      els.results.scrollTop = 0;
    }
    ch.busy = true;
    els.chMore.style.display = "none";
    setStatus("Cargando " + node.name + "…", false);
    var extra = ch.cursor ? "&cursor=" + ch.cursor + "&tail=" + ch.tail.slice(-60).join(",") : "&page=" + ch.page;
    getJson("/okru/channel?" + node.query + extra, function (err, data) {
      if (seq !== ch.seq) return;
      ch.busy = false;
      if (err || !data || data.ok === false) {
        if (more) els.chMore.style.display = "";
        setStatus(err && err.status === 404 ? "Publica el Worker 7.20.13 para ver canales." : describeError(err, err ? err.data : data), true);
        return;
      }
      if (data.name) node.name = data.name;
      node.query = "path=" + encodeURIComponent(data.path);
      var i, added = 0;
      var folders = data.folders || [], items = data.items || [];
      for (i = 0; i < folders.length; i++) {
        (function (f) {
          var card = mk("div", "ws-item ws-folder focusable", "📁 " + f.name);
          card._activate = function () { els.input.value = ""; enter("path=" + encodeURIComponent(f.path), f.name); };
          addCard(card, f.name, -1);
        })(folders[i]);
      }
      for (i = 0; i < items.length; i++) {
        if (ch.seen[items[i].id]) continue;
        ch.seen[items[i].id] = true;
        ch.tail.push(items[i].id);
        addCard(buildCard(items[i]), items[i].title);
        added++;
      }
      ch.page = data.nextPage || ch.page + 1;
      ch.cursor = data.cursor || "";
      var go = data.hasMore && added && ch.page <= 60;
      sortChannel();
      els.chMore.style.display = go ? "" : "none";
      setStatus(node.name + " · " + ch.tail.length + " videos" + (go ? " · cargando más…" : ""), false);
      filterChannel();
      if (go) load(true); /* trae la lista completa sola */
    });
  }

  function search(more) {
    if (st.busy) return;
    var seq = ++st.seq;
    st.busy = true;
    els.go.classList.add("is-busy");
    setStatus(more ? "Buscando más resultados…" : "Buscando «" + st.query + "» en OK.ru…", false);
    var path = "/okru/search?q=" + encodeURIComponent(st.query) + "&kind=" + st.kind + "&page=" + st.page;
    getJson(path, function (err, data) {
      if (seq !== st.seq) return;
      st.busy = false;
      els.go.classList.remove("is-busy");
      if (err || !data || data.ok === false) {
        setStatus(describeError(err, err ? err.data : data), true);
        els.more.style.display = (more && st.hasMore) ? "" : "none";
        return;
      }
      var added = appendItems(data.items || []);
      st.page = Number(data.nextPage) || (st.page + 1);
      st.hasMore = !!data.hasMore;
      els.more.style.display = st.hasMore ? "" : "none";
      if (!st.items.length) {
        setStatus(st.hasMore
          ? "Ningún video de " + MIN_LABEL[st.kind] + " en estas páginas. Prueba con «Más resultados»."
          : "No hay videos de " + MIN_LABEL[st.kind] + " para «" + st.query + "».", false);
      } else {
        setStatus(st.items.length + " video" + (st.items.length === 1 ? "" : "s") + " de " + MIN_LABEL[st.kind] + (added ? "" : " · no hay más nuevos"), false);
      }
      if (!more && st.items.length && st.host && st.host.focus) {
        var first = els.grid.querySelector(".ws-item");
        if (first && !isTypingInInput()) focusEl(first);
      }
    });
  }

  function isTypingInInput() {
    return d.activeElement === els.input;
  }

  function startSearch() {
    if (ch.stack.length) { filterChannel(); return; }
    var q = String(els.input.value || "").replace(/\s+/g, " ").trim();
    if (q.length < 2) {
      setStatus("Escribe al menos 2 letras para buscar.", true);
      return;
    }
    st.query = q;
    st.seq++;           // invalida respuestas anteriores
    st.busy = false;
    clearResults();
    search(false);
  }

  /* MP4 directo primero (se reproduce con Range por el Worker); HLS como respaldo. */
  /* Calidad de cada archivo MP4 de OK.ru (mismo criterio que el Worker). */
  var QUALITY_RANK = { ultra: 100, highest: 95, quad: 90, higher: 85, full: 80, fullhd: 80, hd: 70, hdp: 70, sd: 50, sdp: 50, low: 30, lq: 30, lqp: 30, lowest: 10, mobile: 5 };
  var TV_MAX_RANK = 70; /* en TV se empieza en HD (720p): los decodificadores de TV fallan con 1440p/4K */

  function rankOf(label) {
    var r = QUALITY_RANK[String(label || "").toLowerCase()];
    return r === undefined ? 40 : r;
  }

  function isTvDevice() {
    try {
      var cl = d.documentElement.classList;
      if (cl.contains("xe-device-tv")) return true;
      if (cl.contains("xe-device-pc") || cl.contains("xe-mobile")) return false;
    } catch (e) {}
    try { return /Tizen|Web0S|webOS|SMART-TV|SmartTV|Android ?TV|AFT[A-Z0-9]+|TV Bro|\bTV\b/i.test(navigator.userAgent || ""); } catch (e2) { return false; }
  }

  /* Orden en que se prueban las fuentes: en TV desde HD hacia abajo y al final las más pesadas;
     en el resto, de mejor a peor. El HLS (si existe) queda como último recurso. */
  function heightOf(label) {
    var r = rankOf(label);
    return r >= 100 ? 2160 : r >= 90 ? 1440 : r >= 80 ? 1080 : r >= 70 ? 720 : r >= 50 ? 480 : r >= 30 ? 360 : 240;
  }

  /* Cambio de calidad desde el reproductor: devuelve true si el video es de OK.ru. */
  function setQuality() {
    var item = okruItem(), v = byId("player-video");
    if (!item || !v || !fb.data) return false;
    var chain = buildChain(fb.data);
    if (!chain.length) return false;
    clearStall();
    fb.chain = chain;
    fb.idx = 0;
    fb.switching = false;
    fb.resume = v.currentTime > 3 ? v.currentTime : 0;
    var url = wrapRelay(chain[0].url);
    item.streamUrl = url;
    item.streamMime = chain[0].hls ? "application/vnd.apple.mpegurl" : "video/mp4";
    item.isHls = chain[0].hls;
    if (w.pn) w.pn(url);
    return true;
  }

  function buildChain(data) {
    var list = [], i;
    var mp4 = (data && data.mp4 && data.mp4.length) ? data.mp4.slice(0) : [];
    mp4.sort(function (a, b) { return rankOf(b.label) - rankOf(a.label); });
    var want = parseInt(w.__xuperVodRes, 10) || 0; /* 1080 / 720 / 480; 0 = automática */
    if (want) {
      var fit = [], over = [];
      for (i = 0; i < mp4.length; i++) (heightOf(mp4[i].label) <= want ? fit : over).push(mp4[i]);
      over.reverse();
      mp4 = fit.concat(over);
    } else if (isTvDevice()) {
      var low = [], high = [];
      for (i = 0; i < mp4.length; i++) (rankOf(mp4[i].label) <= TV_MAX_RANK ? low : high).push(mp4[i]);
      high.reverse();
      mp4 = low.concat(high);
    }
    for (i = 0; i < mp4.length; i++) if (mp4[i] && mp4[i].url) list.push({ url: mp4[i].url, hls: false, label: String(mp4[i].label || "") });
    if (data && data.hls) list.push({ url: data.hls, hls: true, label: "hls" });
    return list;
  }

  function wrapRelay(url) {
    try { if (w.XuperRelay && w.XuperRelay.streamUrl && w.XuperRelay.relayBase()) return w.XuperRelay.streamUrl({ url: url }); } catch (e) {}
    return url;
  }

  function pickSource(data) {
    var chain = buildChain(data);
    if (!chain.length) return null;
    var first = chain[0];
    return { url: wrapRelay(first.url), hls: first.hls, chain: chain };
  }

  /* ---- Respaldo: si una calidad no se reproduce en este dispositivo, prueba la siguiente ---- */
  var fb = { chain: null, idx: 0, bound: false, timer: 0, switching: false, resume: 0 };

  function okruItem() {
    try {
      var it = st.host && st.host.currentItem ? st.host.currentItem() : null;
      return it && it._web === "okru" ? it : null;
    } catch (e) { return null; }
  }

  function clearStall() { if (fb.timer) { clearTimeout(fb.timer); fb.timer = 0; } }

  function hasFallback() {
    var item = okruItem();
    return Boolean(item && fb.chain && (fb.switching || fb.idx + 1 < fb.chain.length));
  }

  function tryNext(why) {
    clearStall();
    if (fb.switching || !fb.chain) return;
    var item = okruItem();
    var v = byId("player-video");
    if (!item || !v) return;
    if (fb.chain[fb.idx] && fb.chain[fb.idx].hls) return; /* el HLS ya tiene su propia recuperación */
    if (fb.idx + 1 >= fb.chain.length) return;
    fb.switching = true;
    var t = 0;
    try { t = v.currentTime || 0; } catch (e) {}
    setTimeout(function () {
      fb.switching = false;
      fb.idx += 1;
      var src = fb.chain[fb.idx];
      var url = wrapRelay(src.url);
      item.streamUrl = url;
      item.streamMime = src.hls ? "application/vnd.apple.mpegurl" : "video/mp4";
      item.isHls = src.hls;
      fb.resume = t > 3 ? t : 0;
      try { if (w.console && console.info) console.info("[OK.ru] calidad no reproducible (" + why + "), probando " + (src.label || "siguiente")); } catch (e2) {}
      try { if (w.pn) w.pn(url); } catch (e3) {}
    }, 0);
  }

  function armStall() {
    clearStall();
    var item = okruItem();
    if (!item || !fb.chain || (fb.chain[fb.idx] && fb.chain[fb.idx].hls)) return;
    fb.timer = setTimeout(function () {
      var v = byId("player-video");
      if (!v || !okruItem()) return;
      if ((v.currentTime || 0) > 0.2 || v.ended) return;
      tryNext("sin avance");
    }, 25000);
  }

  function bindPlayerWatch() {
    if (fb.bound) return;
    var v = byId("player-video");
    if (!v || !v.addEventListener) return;
    fb.bound = true;
    v.addEventListener("error", function () { if (okruItem()) tryNext("error"); }, false);
    v.addEventListener("loadstart", function () { if (okruItem()) armStall(); }, false);
    v.addEventListener("playing", clearStall, false);
    v.addEventListener("timeupdate", function () { if ((v.currentTime || 0) > 0.2) clearStall(); }, false);
    v.addEventListener("loadedmetadata", function () {
      if (!okruItem() || !fb.resume) return;
      var r = fb.resume;
      fb.resume = 0;
      try { v.currentTime = r; } catch (e) {}
    }, false);
    v.addEventListener("loadeddata", function () {
      /* audio sin imagen: el decodificador de la TV no soporta este video */
      if (okruItem() && v.videoWidth === 0 && fb.chain && fb.chain[fb.idx] && !fb.chain[fb.idx].hls) tryNext("sin imagen");
    }, false);
  }

  function openItem(item, card) {
    if (st.opening) return;
    st.opening = true;
    card.classList.add("is-loading");
    setStatus("Abriendo «" + item.title + "»…", false);
    getJson("/okru/resolve?id=" + encodeURIComponent(item.id), function (err, data) {
      st.opening = false;
      card.classList.remove("is-loading");
      if (err || !data || data.ok === false) {
        setStatus(describeError(err, err ? err.data : data), true);
        return;
      }
      fb.data = data;
      var src = pickSource(data);
      var url = src ? src.url : "";
      fb.chain = src ? src.chain : null;
      fb.idx = 0;
      fb.resume = 0;
      fb.switching = false;
      clearStall();
      bindPlayerWatch();
      if (!url) { setStatus("OK.ru no entregó una fuente reproducible para este video.", true); return; }
      var title = data.title || item.title;
      var poster = data.poster || item.thumbnail || "";
      var raw = {
        id: "okru:" + item.id,
        title: title,
        poster: poster,
        landscape: poster,
        backdrop: poster,
        duration: Math.max(1, Math.round((data.duration || item.duration || 0) / 60)), /* el catálogo espera minutos */
        synopsis: data.description || "Video de OK.ru.",
        streamUrl: url,
        streamMime: src.hls ? "application/vnd.apple.mpegurl" : "video/mp4",
        isHls: src.hls,
        kind: "película",
        type: "movie",
        genres: ["OK.ru"],
        audio: "Original"
      };
      var norm = st.host && st.host.normalize ? st.host.normalize(raw, 1) : raw;
      norm._portal = false;
      norm._detailsLoaded = true;
      norm._web = "okru";
      norm.streamUrl = url;
      norm.streamMime = raw.streamMime;
      norm.isHls = raw.isHls;
      setStatus("", false);
      if (st.host && st.host.openDetail) st.host.openDetail(norm);
    });
  }

  function build() {
    var panel = byId("ws-panel");
    if (!panel || st.built) return !!panel;
    st.built = true;
    st.kind = savedKind();

    var head = mk("div", "ws-head");
    head.appendChild(mk("div", "ws-title", "Buscador de Internet"));
    head.appendChild(mk("div", "ws-sub", "Resultados de OK.ru"));
    panel.appendChild(head);

    var bar = mk("div", "ws-bar");
    var box = mk("div", "ws-input-box focusable");
    var input = d.createElement("input");
    input.type = "text";
    input.id = "ws-input";
    input.className = "ws-input";
    input.placeholder = "Escribe o habla el nombre…";
    input.setAttribute("inputmode", "search");
    input.setAttribute("enterkeyhint", "search");
    input.setAttribute("autocomplete", "off");
    input.setAttribute("autocapitalize", "off");
    input.setAttribute("autocorrect", "off");
    input.setAttribute("spellcheck", "false");
    input.setAttribute("lang", "es");
    input.setAttribute("aria-label", "Buscar en OK.ru");
    box.appendChild(input);
    box._activate = function () { try { input.focus(); } catch (e) {} };
    bar.appendChild(box);

    var go = mk("div", "ws-go focusable", "Buscar");
    go._activate = function () { try { input.blur(); } catch (e) {} startSearch(); };
    bar.appendChild(go);
    panel.appendChild(bar);

    var chips = mk("div", "ws-chips");
    var kinds = [["movie", "Películas · más de 50 min"], ["series", "Series · más de 15 min"]];
    var chipEls = [];
    for (var i = 0; i < kinds.length; i++) {
      (function (k, label) {
        var chip = mk("div", "ws-chip focusable", label);
        chip._kind = k;
        chip._activate = function () { setKind(k); };
        chips.appendChild(chip);
        chipEls.push(chip);
      })(kinds[i][0], kinds[i][1]);
    }
    panel.appendChild(chips);

    var status = mk("div", "ws-status is-empty");
    panel.appendChild(status);

    var results = mk("div", "ws-results scrollable");
    var grid = mk("div", "ws-grid");
    results.appendChild(grid);
    var more = mk("div", "ws-more focusable", "Más resultados");
    more.style.display = "none";
    more._activate = function () { if (st.hasMore) search(true); };
    results.appendChild(more);
    var chBox = mk("div", "ws-chbox");
    var up = mk("div", "ws-more ws-up focusable", "← Subir un nivel");
    up._activate = back;
    var cgrid = mk("div", "ws-grid");
    var chMore = mk("div", "ws-more focusable", "Más videos del canal");
    chMore._activate = function () { load(true); };
    chBox.appendChild(up); chBox.appendChild(cgrid); chBox.appendChild(chMore);
    chBox.style.display = "none";
    results.appendChild(chBox);
    panel.appendChild(results);
    els.chBox = chBox; els.up = up; els.cgrid = cgrid; els.chMore = chMore;

    els.panel = panel; els.input = input; els.box = box; els.go = go; els.chips = chipEls;
    els.status = status; els.results = results; els.grid = grid; els.more = more;

    input.addEventListener("keydown", function (ev) {
      var k = ev.keyCode || ev.which, nm = ev.key || "";
      if (13 === k || "Enter" === nm || "Go" === nm || "Search" === nm) {
        ev.preventDefault(); ev.stopPropagation();
        try { input.blur(); } catch (e) {}
        startSearch();
        return;
      }
      if (4 === k || 27 === k || 461 === k || 10009 === k || "Escape" === nm || "Back" === nm || "GoBack" === nm || "BrowserBack" === nm || "XF86Back" === nm) {
        ev.preventDefault(); ev.stopPropagation();
        w.__xeLastBackKeyTs = Date.now();
        try { input.blur(); } catch (e) {}
        focusEl(box);
        return;
      }
      if (40 === k || "ArrowDown" === nm) {
        ev.preventDefault(); ev.stopPropagation();
        try { input.blur(); } catch (e) {}
        if (st.host && st.host.move) st.host.move("down");
        return;
      }
      if (38 === k || "ArrowUp" === nm) {
        ev.preventDefault(); ev.stopPropagation();
        try { input.blur(); } catch (e) {}
        if (st.host && st.host.move) st.host.move("up");
      }
    });
    input.addEventListener("blur", function () {
      /* al cerrarse el teclado, recalcular el escalado de la UI */
      try {
        w.setTimeout(function () {
          var ev = d.createEvent("Event");
          ev.initEvent("resize", true, true);
          w.dispatchEvent(ev);
        }, 200);
      } catch (e) {}
    });

    refreshChips();
    setStatus("Escribe qué quieres ver. Solo se muestran videos de " + MIN_LABEL[st.kind] + ".", false);
    return true;
  }

  /* host: { focus(el), move(dir), normalize(raw), openDetail(item) } (lo aporta el controlador). */
  function open(host) {
    st.host = host || st.host;
    if (!build()) return false;
    refreshChips();
    var target = els.box;
    if (st.host && st.host.focus) st.host.focus(target);
    return true;
  }

  w.XeWebSearch = {
    open: open,
    hasFallback: hasFallback,
    back: back,
    setQuality: setQuality,
    version: "1.1.0",
    /* Solo para pruebas */
    _state: st
  };
})(window, document);
