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
        return "El Worker no tiene activada la búsqueda de OK.ru (hay que publicar la versión 7.20.11).";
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
    thumb.appendChild(mk("span", "ws-dur", fmtDuration(item.duration)));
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
      els.grid.appendChild(buildCard(it));
      added++;
    }
    return added;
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
  function pickSource(data) {
    var url = "", hls = false;
    if (data.mp4 && data.mp4.length) url = data.mp4[0].url;
    else if (data.hls) { url = data.hls; hls = true; }
    if (!url) return null;
    try { if (w.XuperRelay && w.XuperRelay.streamUrl && w.XuperRelay.relayBase()) url = w.XuperRelay.streamUrl({ url: url }); } catch (e) {}
    return { url: url, hls: hls };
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
      var src = pickSource(data);
      var url = src ? src.url : "";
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
    panel.appendChild(results);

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
    version: "1.0.0",
    /* Solo para pruebas */
    _state: st
  };
})(window, document);
