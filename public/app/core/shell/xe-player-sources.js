/* Selector in-player de "Fuentes", etiquetas de país en canales y panel de Agenda Deportiva para X-SyEtv
 * Ubicación en repo: public/app/core/shell/xe-player-sources.js
 * Estilo alineado con xe-theme.css (#090c1c, #0ea5e9, #38bdf8, #f5a623)
 */
(function (w, d) {
  "use strict";

  var drawerEl = null;
  var agendaOverlayEl = null;
  var activeChannel = null;
  var activeSources = [];
  var activeSourceIndex = 0;
  var countryRegistry = {};
  var countryMisses = {};
  var registeredFirst = null;
  var registeredCount = 0;
  var decorateScheduled = false;
  var activeAgendaSport = "todos";
  var cachedAgendaEvents = null;
  var inlineAgendaOpen = false;

  function isMobileMode() {
    try { return d.documentElement.classList.contains("xe-mobile"); } catch (_) { return false; }
  }

  function isFullscreenPlayerActive() {
    var sp = d.getElementById("screen-player");
    return Boolean(sp && sp.classList.contains("is-active") && !sp.classList.contains("is-mini"));
  }

  function ensureStyles() {
    if (d.getElementById("xe-sources-style")) return;
    var style = d.createElement("style");
    style.id = "xe-sources-style";
    style.textContent = [
      ".xe-ch-country{font-size:0.74em;font-weight:400;opacity:0.72;margin-left:5px;color:#cbd5e1;white-space:nowrap;}",
      ".xe-sources-drawer{position:fixed;right:24px;bottom:146px;z-index:820;width:390px;max-width:calc(100vw - 32px);max-height:60vh;overflow-y:auto;background:rgba(9,12,28,0.96);backdrop-filter:blur(10px);border:1px solid rgba(56,189,248,0.28);border-radius:10px;padding:14px;color:#ffffff;display:none;box-shadow:0 18px 46px rgba(0,0,0,0.72);font-family:Roboto,'Helvetica Neue',Arial,sans-serif;}",
      ".xe-sources-drawer.is-open{display:block;}",
      ".xe-sources-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-size:14px;font-weight:700;border-bottom:1px solid rgba(255,255,255,0.12);padding-bottom:8px;color:#38bdf8;}",
      ".xe-src-btn{width:100%;text-align:left;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.08);border-radius:8px;padding:10px 12px;margin-bottom:6px;color:#cbd5e1;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:13px;}",
      ".xe-src-btn:hover,.xe-src-btn:focus{background:rgba(14,165,233,0.22);color:#ffffff;outline:none;}",
      ".xe-src-btn.is-active{background:linear-gradient(135deg,#0ea5e9 0%,#2563eb 100%);border-color:#38bdf8;color:#ffffff;font-weight:700;}",
      ".xe-src-meta{color:#94a3b8;font-size:11px;margin-left:6px;white-space:nowrap;}",
      ".xe-src-btn.is-active .xe-src-meta{color:#e0f2fe;}",
      ".xe-agenda-overlay{position:fixed;inset:0;z-index:780;background:rgba(8,12,18,0.94);backdrop-filter:blur(12px);display:none;flex-direction:column;padding:24px;color:#fff;font-family:Roboto,'Helvetica Neue',Arial,sans-serif;}",
      ".xe-agenda-overlay.is-open{display:flex;}",
      ".xe-agenda-top{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(255,255,255,0.12);padding-bottom:12px;margin-bottom:14px;gap:10px;flex-wrap:wrap;}",
      ".xe-agenda-title{font-size:22px;font-weight:700;color:#ffffff;}",
      ".xe-agenda-title b{color:#f5a623;}",
      ".xe-agenda-list{flex:1;overflow-y:auto;}",
      ".xe-agenda-overlay .xe-agenda-items{display:flex;flex-direction:column;gap:8px;}",
      ".xe-agenda-overlay button:focus{outline:2px solid #38bdf8;outline-offset:2px;}"
    ].join("");
    d.head.appendChild(style);
  }

  function normNameKey(name) {
    var s = String(name || "");
    if (s.normalize) s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return s.toLowerCase().replace(/\([^)]*\)|\[[^\]]*\]/g, "").replace(/\b(hd|fhd|uhd|4k|sd|tv|en vivo|live)\b/g, " ").replace(/[^a-z0-9+]+/g, "");
  }

  function stripAccLocal(s) {
    var str = String(s || "");
    if (str.normalize) str = str.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return str.toLowerCase();
  }

  function gatherAllClientPools() {
    var out = [];
    if (w.XeArgentinaLive && typeof w.XeArgentinaLive.getAll === "function") {
      var wa = w.XeArgentinaLive.getAll();
      if (Array.isArray(wa) && wa.length) out.push(wa);
    }
    if (Array.isArray(w.__masterChannelPool) && w.__masterChannelPool.length) {
      out.push(w.__masterChannelPool);
    }
    if (w.__categoryChannelsCache && typeof w.__categoryChannelsCache === "object") {
      for (var k in w.__categoryChannelsCache) {
        if (Object.prototype.hasOwnProperty.call(w.__categoryChannelsCache, k) && Array.isArray(w.__categoryChannelsCache[k])) {
          out.push(w.__categoryChannelsCache[k]);
        }
      }
    }
    return out;
  }

  function resolveChannelInClientPool(code, rawName) {
    var pools = gatherAllClientPools();
    var targetCode = String(code || "");
    var rawLow = stripAccLocal(rawName).replace(/\([^)]*\)|\[[^\]]*\]/g, " ").replace(/\s+/g, " ").trim();
    var rawKey = normNameKey(rawLow);
    var aliasMap = {
      daznlaliga: ["dazn1", "daznlaliga", "daznespana"],
      movistarlaliga: ["movistar", "laliga", "vamos"],
      movistarplus: ["movistarplus", "movistar", "vamos"],
      movistardepor: ["movistardeportes", "vamos"],
      teledeporte: ["teledeporte", "tdp", "rtve"],
      golplay: ["golplay", "goltv", "gol"],
      esport3: ["esport3"],
      tycsports: ["tycsports", "tyc"],
      tvpublica: ["tvpublica", "tvp", "canal7"],
      telefe: ["telefe", "teleferosario"],
      eltrece: ["eltrece", "eltresrosario"]
    };
    var i, arr, j, ch;
    for (i = 0; i < pools.length; i++) {
      arr = pools[i];
      for (j = 0; j < arr.length; j++) {
        ch = arr[j];
        if (!ch) continue;
        if (targetCode && ch.channelCode === targetCode) return ch;
      }
    }
    if (!rawKey) return null;
    for (i = 0; i < pools.length; i++) {
      arr = pools[i];
      for (j = 0; j < arr.length; j++) {
        ch = arr[j];
        if (!ch || !ch.name) continue;
        var ck = normNameKey(ch.name);
        if (ck === rawKey) return ch;
        for (var ak in aliasMap) {
          if (!Object.prototype.hasOwnProperty.call(aliasMap, ak)) continue;
          if (rawKey.indexOf(ak) !== -1 || ak.indexOf(rawKey) !== -1) {
            var al = aliasMap[ak];
            for (var ai = 0; ai < al.length; ai++) {
              if (ck === al[ai] || ck.indexOf(al[ai]) !== -1) return ch;
            }
          }
        }
      }
    }
    for (i = 0; i < pools.length; i++) {
      arr = pools[i];
      for (j = 0; j < arr.length; j++) {
        ch = arr[j];
        if (!ch || !ch.name) continue;
        var ck2 = normNameKey(ch.name);
        if (ck2 && (ck2.indexOf(rawKey) !== -1 || (rawKey.length >= 4 && rawKey.indexOf(ck2) !== -1))) return ch;
      }
    }
    return null;
  }

  function registerChannelCountry(ch) {
    if (!ch || !ch.name) return;
    var country = ch.country || (ch.primarySource && ch.primarySource.country) || "";
    if (!country) return;
    countryRegistry[normNameKey(ch.name)] = country;
    if (ch.channelCode) countryRegistry["code:" + String(ch.channelCode)] = country;
  }

  function registerChannelList(list) {
    if (!Array.isArray(list)) return;
    for (var i = 0; i < list.length; i++) registerChannelCountry(list[i]);
    scheduleDecorateCountryBadges();
  }

  function lookupCountryForName(name, code) {
    if (code && countryRegistry["code:" + String(code)]) return countryRegistry["code:" + String(code)];
    var k = normNameKey(name);
    if (k && countryRegistry[k]) return countryRegistry[k];
    /* Un canal sin país no se vuelve a buscar hasta que llegue una lista nueva. */
    if (countryMisses["$" + k]) return "";
    if (w.XeArgentinaLive && typeof w.XeArgentinaLive.findByCodeOrName === "function") {
      var found = w.XeArgentinaLive.findByCodeOrName(code || "", name || "");
      if (found && found.country) {
        countryRegistry[k] = found.country;
        return found.country;
      }
      countryMisses["$" + k] = true;
    }
    return "";
  }

  function decorateElementWithCountry(el, fallbackCountry) {
    if (!el || el.querySelector(".xe-ch-country")) return;
    var rawText = (el.textContent || "").replace(/^\s+|\s+$/g, "");
    if (!rawText || /\([^)]{2,24}\)\s*$/.test(rawText)) return;
    var country = fallbackCountry || lookupCountryForName(rawText);
    if (!country) return;
    var span = d.createElement("span");
    span.className = "xe-ch-country";
    span.textContent = "(" + country + ")";
    el.appendChild(span);
  }

  function decorateCountryBadges() {
    decorateScheduled = false;
    var cur = w.__xuperCurrentLiveChannel;
    if (cur) registerChannelCountry(cur);
    if (w.XeArgentinaLive && typeof w.XeArgentinaLive.getAll === "function") {
      var all = w.XeArgentinaLive.getAll();
      /* La lista completa se registra una sola vez por carga, no en cada cambio de pantalla. */
      if (all.length && (all[0] !== registeredFirst || all.length !== registeredCount)) {
        registeredFirst = all[0];
        registeredCount = all.length;
        countryMisses = {};
        for (var ai = 0; ai < all.length; ai++) registerChannelCountry(all[ai]);
      }
    }
    var listNodes = d.querySelectorAll(".live-row .row-name, .pc-row .pc-ch-name");
    for (var i = 0; i < listNodes.length; i++) {
      decorateElementWithCountry(listNodes[i], "");
    }
    var piName = d.querySelector(".player-infobar .pi-name");
    if (piName) {
      var piCountry = (activeSources[activeSourceIndex] && activeSources[activeSourceIndex].country) || (cur && cur.country) || "";
      var existing = piName.querySelector(".xe-ch-country");
      if (existing && piCountry) existing.textContent = "(" + piCountry + ")";
      else decorateElementWithCountry(piName, piCountry);
    }
  }

  function scheduleDecorateCountryBadges() {
    if (decorateScheduled) return;
    decorateScheduled = true;
    setTimeout(decorateCountryBadges, 60);
  }

  function ensureTouchBarButton() {
    ensureStyles();
    var bar = d.getElementById("player-touch-bar");
    if (!bar) return;
    var btn = d.getElementById("ptb-btn-sources");
    if (!btn) {
      btn = d.createElement("button");
      btn.type = "button";
      btn.id = "ptb-btn-sources";
      btn.className = "ptb-btn ptb-live-only focusable";
      btn.textContent = "Fuentes";
      btn.setAttribute("aria-label", "Cambiar fuente del canal");
      var favBtn = d.getElementById("ptb-btn-fav");
      if (favBtn && favBtn.parentNode === bar) bar.insertBefore(btn, favBtn);
      else bar.appendChild(btn);
    }
    btn._hasDirectClick = true;
    btn._activate = function () { toggleDrawer(null); };
    btn.onclick = function (ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      toggleDrawer(null);
    };
  }

  function ensureDrawer() {
    if (drawerEl) return drawerEl;
    ensureStyles();
    drawerEl = d.createElement("div");
    drawerEl.id = "xe-sources-drawer";
    drawerEl.className = "xe-sources-drawer";
    d.body.appendChild(drawerEl);
    return drawerEl;
  }

  function gatherBestSourcesForChannel(ch) {
    if (!ch) return [];
    if (w.__xuperCollectSourcesForChannel && typeof w.__xuperCollectSourcesForChannel === "function") {
      var collected = w.__xuperCollectSourcesForChannel(ch);
      if (Array.isArray(collected) && collected.length) return collected;
    }
    return Array.isArray(ch.sources) ? ch.sources : [];
  }

  /* Página de la señal (sportsonline) mostrada DENTRO del área del reproductor, como si fuese nuestro video.
     Usa el proxy del worker (/live/sports-page) en un iframe con sandbox sin pop-ups. Atrás lo cierra. */
  var pageEmbed = null;

  function closePageEmbed() {
    if (!pageEmbed) return false;
    var pe = pageEmbed;
    pageEmbed = null;
    if (pe.el && pe.el.parentNode) pe.el.parentNode.removeChild(pe.el);
    if (pe.restorePos && pe.host) pe.host.style.position = pe.prevPos;
    if (pe.video && pe.wasPlaying) {
      try { var rp = pe.video.play(); if (rp && typeof rp.catch === "function") rp.catch(function () {}); } catch (_) {}
    }
    var back = d.getElementById("ptb-btn-sources") || d.getElementById("xe-sources-open-page");
    if (back && typeof w.__xeFocus === "function") w.__xeFocus(back);
    return true;
  }

  function openSourcePage(agendaUrl) {
    var targetUrl = String(agendaUrl || "").replace(/^\s+|\s+$/g, "");
    if (!targetUrl) return;

    // Por si llegara una ruta del proxy /live/sports-page?url=..., extraer la URL original
    try {
      var parsed = new URL(targetUrl, w.location.origin);
      if (parsed.pathname.indexOf("/live/sports-page") !== -1) {
        var orig = parsed.searchParams.get("url");
        if (orig) targetUrl = orig;
      }
    } catch (_) {}

    if (drawerEl) drawerEl.classList.remove("is-open");

    var workerPage = (w.XeArgentinaLive && typeof w.XeArgentinaLive.getPageUrl === "function") ? w.XeArgentinaLive.getPageUrl(targetUrl) : "";
    var host = isFullscreenPlayerActive()
      ? (d.getElementById("player-stage") || d.getElementById("screen-player"))
      : d.querySelector("#screen-home .live-main");

    if (!host || !workerPage) {
      /* Sin contenedor del reproductor o sin relay: enlace en pestaña nueva (un solo clic). */
      var link = d.createElement("a");
      link.href = workerPage || targetUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      d.body.appendChild(link);
      link.click();
      if (link.parentNode) link.parentNode.removeChild(link);
      return;
    }

    closePageEmbed();
    var prevPos = host.style.position;
    var restorePos = false;
    try {
      if ((w.getComputedStyle(host).position || "static") === "static") { host.style.position = "relative"; restorePos = true; }
    } catch (_) {}

    var video = host.querySelector("video");
    var wasPlaying = Boolean(video && !video.paused);
    if (video && wasPlaying) { try { video.pause(); } catch (_) {} }

    var ov = d.createElement("div");
    ov.id = "xe-page-embed";
    ov.style.cssText = "position:absolute;left:0;top:0;right:0;bottom:0;z-index:4;background:#000;overflow:hidden;";
    var fr = d.createElement("iframe");
    fr.setAttribute("sandbox", "allow-scripts allow-same-origin allow-forms allow-presentation");
    fr.setAttribute("allow", "autoplay; fullscreen; encrypted-media");
    fr.setAttribute("allowfullscreen", "");
    fr.setAttribute("tabindex", "-1");
    fr.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;border:0;background:#000;";
    fr.src = workerPage;
    var cl = d.createElement("button");
    cl.type = "button";
    cl.className = "focusable";
    cl.textContent = "✕ Cerrar página";
    cl.style.cssText = "position:absolute;top:8px;right:8px;z-index:2;background:rgba(17,24,39,.85);border:1px solid rgba(255,255,255,.25);color:#fff;padding:6px 12px;border-radius:8px;font-size:13px;cursor:pointer;";
    cl._hasDirectClick = true;
    cl.onclick = closePageEmbed;
    cl._activate = closePageEmbed;
    cl._onMove = function () { return true; };
    ov.appendChild(fr);
    ov.appendChild(cl);
    host.appendChild(ov);
    pageEmbed = { el: ov, host: host, prevPos: prevPos, restorePos: restorePos, video: video, wasPlaying: wasPlaying };
    if (typeof w.__xeFocus === "function") w.__xeFocus(cl);
  }

  function renderDrawer() {
    var el = ensureDrawer();
    var chName = (activeChannel && activeChannel.name) || "Canal en vivo";
    var html = '<div class="xe-sources-head"><span>Fuentes · ' + String(chName).replace(/</g, "&lt;") + '</span><button type="button" id="xe-sources-close" class="focusable" style="background:none;border:none;color:#cbd5e1;cursor:pointer;font-size:15px;">✕</button></div>';
    if (!activeSources.length) {
      html += '<div style="font-size:12px;color:#94a3b8;padding:6px 0;">Única señal activa para este canal.</div>';
    } else {
      for (var i = 0; i < activeSources.length; i++) {
        var s = activeSources[i];
        var isCur = i === activeSourceIndex;
        var statusTxt = s.health === "healthy" ? "Estable" : (s.health === "failed" ? "Caída" : "Lista");
        var langMap = { es: "Español", pt: "Portugués", en: "Inglés", it: "Italiano", fr: "Francés", nl: "Neerlandés", de: "Alemán" };
        var langTxt = s.langLabel || langMap[s.language] || "";
        var countryPart = s.country ? (" (" + String(s.country).replace(/</g, "&lt;") + ")") : "";
        html += '<button type="button" class="xe-src-btn focusable' + (isCur ? " is-active" : "") + '" data-src-idx="' + i + '">';
        html += '<span>Fuente ' + (i + 1) + ' · ' + String(s.label || s.provider || "HLS").replace(/</g, "&lt;") + countryPart + '</span>';
        html += '<span class="xe-src-meta">' + (langTxt ? langTxt + " · " : "") + String(s.quality || "HD") + ' · ' + statusTxt + '</span>';
        html += '</button>';
      }
    }
    var pageSrc = activeSources[activeSourceIndex] || activeSources[0];
    var pageAgendaUrl = (pageSrc && pageSrc.agendaUrl && pageSrc.provider === "sportsonline") ? pageSrc.agendaUrl : "";
    if (pageAgendaUrl) {
      html += '<button type="button" id="xe-sources-open-page" class="xe-src-btn focusable"><span>🌐 Abrir página de esta señal</span><span class="xe-src-meta">En otra pestaña · si el video no carga</span></button>';
    }
    el.innerHTML = html;
    if (w.XeArgentinaLive && typeof w.XeArgentinaLive.prefetchAgenda === "function") {
      var pfKey = String((activeChannel && activeChannel.channelCode) || "") + "|" + activeSources.length;
      if (pfKey !== prefetchKey) {
        prefetchKey = pfKey;
        var pfUrls = [];
        for (var pi = 0; pi < activeSources.length; pi++) {
          if (pi !== activeSourceIndex && activeSources[pi] && activeSources[pi].agendaUrl) pfUrls.push(activeSources[pi].agendaUrl);
        }
        w.XeArgentinaLive.prefetchAgenda(pfUrls);
      }
    }
    var closeBtn = d.getElementById("xe-sources-close");
    var closeDrawerFn = function () {
      el.classList.remove("is-open");
      var ptbSrc = d.getElementById("ptb-btn-sources");
      if (ptbSrc && typeof w.__xeFocus === "function") w.__xeFocus(ptbSrc);
    };
    if (closeBtn) {
      closeBtn._hasDirectClick = true;
      closeBtn.onclick = closeDrawerFn;
      closeBtn._activate = closeDrawerFn;
      closeBtn._onMove = function (dir) {
        if (dir === "down" && btns.length && typeof w.__xeFocus === "function") { w.__xeFocus(btns[0]); return true; }
        return dir === "up" || dir === "left" || dir === "right";
      };
    }
    var btns = el.querySelectorAll("[data-src-idx]");
    for (var j = 0; j < btns.length; j++) {
      (function (b, bIdx) {
        var actSrc = function () { selectSource(Number(b.getAttribute("data-src-idx"))); };
        b._hasDirectClick = true;
        b.onclick = actSrc;
        b._activate = actSrc;
        b._onMove = function (dir) {
          if (dir === "up") {
            if (bIdx > 0 && typeof w.__xeFocus === "function") w.__xeFocus(btns[bIdx - 1]);
            else if (closeBtn && typeof w.__xeFocus === "function") w.__xeFocus(closeBtn);
            return true;
          }
          if (dir === "down") {
            if (bIdx < btns.length - 1 && typeof w.__xeFocus === "function") w.__xeFocus(btns[bIdx + 1]);
            return true;
          }
          return dir === "left" || dir === "right";
        };
      })(btns[j], j);
    }
    var pageBtn = d.getElementById("xe-sources-open-page");
    if (pageBtn) {
      var actPage = function () { openSourcePage(pageAgendaUrl); };
      pageBtn._hasDirectClick = true;
      pageBtn.onclick = actPage;
      pageBtn._activate = actPage;
      pageBtn._onMove = function (dir) {
        if (dir === "up") {
          var tgt = btns.length ? btns[btns.length - 1] : closeBtn;
          if (tgt && typeof w.__xeFocus === "function") w.__xeFocus(tgt);
          return true;
        }
        return dir === "down" || dir === "left" || dir === "right";
      };
      if (btns.length) {
        var lastB = btns[btns.length - 1], prevMove = lastB._onMove;
        lastB._onMove = function (dir) {
          if (dir === "down" && typeof w.__xeFocus === "function") { w.__xeFocus(pageBtn); return true; }
          return prevMove ? prevMove(dir) : false;
        };
      }
    }
  }

  function refreshActiveChannel() {
    var cur = w.__xuperCurrentLiveChannel || activeChannel;
    if (!cur) return;
    activeChannel = cur;
    var merged = gatherBestSourcesForChannel(cur);
    if (merged.length >= activeSources.length || !activeSources.length) activeSources = merged;
    var btn = d.getElementById("ptb-btn-sources");
    if (btn) btn.textContent = activeSources.length > 1 ? ("Fuentes (" + activeSources.length + ")") : "Fuentes";
    var miniBtn = d.querySelector("#screen-home .live-sources-btn");
    if (miniBtn) {
      miniBtn.setAttribute("title", activeSources.length > 1 ? ("Fuentes (" + activeSources.length + ")") : "Fuentes");
      miniBtn.setAttribute("data-src-count", String(activeSources.length || 1));
    }
    if (drawerEl && drawerEl.classList.contains("is-open")) renderDrawer();
    scheduleDecorateCountryBadges();
  }

  function positionDrawer(anchorEl) {
    var el = ensureDrawer();
    if (!anchorEl || !anchorEl.getBoundingClientRect || isFullscreenPlayerActive()) {
      el.classList.remove("is-mini-open");
      el.style.top = "";
      el.style.left = "";
      el.style.right = "";
      el.style.bottom = "";
      return;
    }
    el.classList.add("is-mini-open");
    var rc = anchorEl.getBoundingClientRect();
    var vw = w.innerWidth || 360;
    var vh = w.innerHeight || 640;
    if (isMobileMode()) {
      el.style.left = "12px";
      el.style.right = "12px";
      el.style.width = "auto";
      el.style.top = Math.max(58, Math.min(vh - 240, Math.round(rc.bottom + 8))) + "px";
      el.style.bottom = "auto";
    } else {
      var topVal = Math.max(70, Math.min(vh - 300, Math.round(rc.top)));
      var rightVal = Math.max(16, Math.round(vw - rc.left + 10));
      if (vw - rightVal < 360) {
        rightVal = Math.max(16, Math.round(vw - rc.right));
        topVal = Math.max(70, Math.round(rc.bottom + 8));
      }
      el.style.left = "auto";
      el.style.right = rightVal + "px";
      el.style.top = topVal + "px";
      el.style.bottom = "auto";
      el.style.width = "";
    }
  }

  function toggleDrawer(anchorEl) {
    var el = ensureDrawer();
    refreshActiveChannel();
    renderDrawer();
    if (el.classList.contains("is-open")) {
      el.classList.remove("is-open");
    } else {
      positionDrawer(anchorEl);
      el.classList.add("is-open");
      if (d.documentElement.classList.contains("xe-device-tv") && typeof w.__xeFocus === "function") {
        var actBtn = el.querySelector(".xe-src-btn.is-active") || el.querySelector(".xe-src-btn") || d.getElementById("xe-sources-close");
        if (actBtn) w.__xeFocus(actBtn);
      }
    }
  }

  function openFromMiniPlayer(anchorEl) {
    toggleDrawer(anchorEl || d.querySelector("#screen-home .live-sources-btn"));
  }

  function applyResolvedPlayback(res, targetCh) {
    if (!res) return;
    var ch = targetCh || activeChannel || w.__xuperCurrentLiveChannel || {};
    var playUrl = res.proxyPath || res.url || res.embedUrl || "";
    if (!playUrl) return;
    if (!isFullscreenPlayerActive()) {
      var liveMain = d.querySelector("#screen-home .live-main");
      var liveVideo = liveMain && liveMain.querySelector("video.live-preview-video");
      if (res.isYoutube && w.XeYouTube && typeof w.XeYouTube.show === "function" && liveMain && liveVideo) {
        if (typeof w.__xePauseInlineLive === "function") w.__xePauseInlineLive(true);
        var ytCh = {
          name: ch.name || "YouTube Live",
          embedUrl: res.embedUrl || playUrl,
          channelCode: ch.channelCode || ""
        };
        w.XeYouTube.show(liveMain, liveVideo, ytCh);
        liveMain.classList.remove("is-preview-loading");
        liveMain.classList.add("is-preview-playing");
        var st = liveMain.querySelector(".live-preview-status");
        if (st) st.textContent = "";
        return;
      }
      if (typeof w.__xePlayInlineResolved === "function") {
        w.__xePlayInlineResolved(playUrl, res, ch);
        return;
      }
    }
    var stage = d.getElementById("player-stage") || d.getElementById("screen-player");
    var pVideo = d.getElementById("player-video");
    if (res.isYoutube && w.XeYouTube && typeof w.XeYouTube.show === "function") {
      w.XeYouTube.show(stage, pVideo, {
        name: ch.name || "YouTube Live",
        embedUrl: res.embedUrl || playUrl
      });
    } else if (typeof w.pn === "function") {
      if (w.XeYouTube && typeof w.XeYouTube.hide === "function") w.XeYouTube.hide(stage);
      w.pn(playUrl);
    } else if (pVideo) {
      if (w.XeYouTube && typeof w.XeYouTube.hide === "function") w.XeYouTube.hide(stage);
      pVideo.src = playUrl;
      pVideo.play && pVideo.play();
    }
  }

  var selectSeq = 0;
  var prefetchKey = "";

  function selectSource(idx) {
    if (!activeChannel) return;
    var mySeq = ++selectSeq;
    closePageEmbed();
    w.__xeLiveTryState = null; /* el failover automático arranca desde la fuente elegida, sin historial viejo */
    activeSourceIndex = idx;
    var chosen = activeSources[idx] || null;
    activeChannel._sourceIndex = idx;
    if (chosen && chosen.agendaUrl) activeChannel.agendaUrl = chosen.agendaUrl;
    renderDrawer();
    scheduleDecorateCountryBadges();
    if (chosen && !chosen.isXuperPortal && (chosen.embedUrl || chosen.url || chosen.streamUrl)) {
      applyResolvedPlayback({
        url: chosen.url || chosen.streamUrl || chosen.embedUrl,
        proxyPath: chosen.url || chosen.streamUrl || chosen.embedUrl,
        embedUrl: chosen.embedUrl || "",
        isYoutube: chosen.kind === "youtube" || Boolean(chosen.embedUrl),
        isDash: Boolean(chosen.isDash),
        isHls: Boolean(chosen.isHls),
        drmScheme: chosen.drmScheme || "",
        drmLicenseUri: chosen.drmLicenseUri || "",
        clearKeys: chosen.clearKeys || null,
        referer: chosen.referer || "",
        origin: chosen.origin || "",
        userAgent: chosen.userAgent || ""
      }, activeChannel);
      if (drawerEl) drawerEl.classList.remove("is-open");
      return;
    }
    var reqAgendaUrl = (chosen && chosen.agendaUrl) || activeChannel.agendaUrl || "";
    var targetObj = {
      channelCode: (chosen && chosen.channelCode) || activeChannel.channelCode,
      name: activeChannel.name,
      liveAddressList: (chosen && chosen.liveAddressList) || activeChannel.liveAddressList,
      sources: activeSources,
      sourceIndex: idx,
      agendaUrl: reqAgendaUrl,
      forcePortal: Boolean(chosen && chosen.isXuperPortal),
      forceRefresh: Boolean(chosen && chosen.health === "failed")
    };
    var onFail = function (msg) {
      if (mySeq !== selectSeq) return;
      if (chosen) chosen.health = "failed";
      renderDrawer();
      var txt = msg || "Señal aún no disponible";
      if (!isFullscreenPlayerActive()) {
        var liveMain = d.querySelector("#screen-home .live-main");
        var st = liveMain && liveMain.querySelector(".live-preview-status");
        if (liveMain) liveMain.classList.remove("is-preview-loading", "is-preview-playing");
        if (st) st.textContent = txt;
      } else if (typeof w.cn === "function") {
        w.cn(txt, true);
      }
    };
    if (!isFullscreenPlayerActive() && reqAgendaUrl) {
      var lm = d.querySelector("#screen-home .live-main");
      var stEl = lm && lm.querySelector(".live-preview-status");
      if (lm) { lm.classList.add("is-preview-loading"); lm.classList.remove("is-preview-playing"); }
      if (stEl) stEl.textContent = "Cargando señal " + (idx + 1) + "…";
    }
    if (w.webOS && w.webOS.service && typeof w.webOS.service.request === "function") {
      w.webOS.service.request("luna://com.xuper.app", {
        method: "resolveLive",
        parameters: targetObj,
        onSuccess: function (res) {
          if (mySeq !== selectSeq) return;
          if (chosen) chosen.health = "healthy";
          if (res && Array.isArray(res.sources) && res.sources.length) activeSources = res.sources;
          renderDrawer();
          applyResolvedPlayback(res, activeChannel);
          if (drawerEl) drawerEl.classList.remove("is-open");
        },
        onFailure: function (err) {
          onFail((err && (err.errorText || err.message)) || "Señal aún no disponible");
        }
      });
    } else if (w.XeArgentinaLive && typeof w.XeArgentinaLive.resolve === "function") {
      w.XeArgentinaLive.resolve(activeChannel.channelCode, function (err, res) {
        if (mySeq !== selectSeq) return;
        if (err || !res) { onFail((err && err.message) || "Señal aún no disponible"); return; }
        if (chosen) chosen.health = "healthy";
        if (Array.isArray(res.sources) && res.sources.length) activeSources = res.sources;
        renderDrawer();
        applyResolvedPlayback(res, activeChannel);
        if (drawerEl) drawerEl.classList.remove("is-open");
      }, Boolean(chosen && chosen.health === "failed"), idx, reqAgendaUrl);
    }
  }

  /* ===== Agenda Deportiva (fuente: Worker /live/sports-events → sportsonline.st/prog.txt) =====
   * - Una sola tarjeta seleccionable por partido (nombres de los equipos); al reproducir, los demás links del
   *   mismo evento quedan en "Fuentes" (también con los nombres de los equipos). El español va primero.
   * - Los horarios llegan como instante UTC (startTs) y se muestran en la hora local del dispositivo.
   * - En TV/PC se dibuja dentro de la columna de la lista (el reproductor sigue visible) y se maneja con el control remoto. */
  var agendaEventsById = {};
  var agendaNav = { filters: [], cards: [] };

  function classifyEventSportKey(ev) {
    var txt = stripAccLocal((ev && (ev.sport || ev.competition || ev.title)) || "");
    if (/futbol|football|soccer|futsal|liga|champions|libertadores|sudamericana|copa|premier|serie a|bundesliga|ligue 1|ascenso|primera/.test(txt)) return "futbol";
    if (/basquet|basket|nba|euroleague|acb|wnba/.test(txt)) return "basquet";
    if (/tenis|tennis|atp|wta|grand slam|roland|wimbledon/.test(txt)) return "tenis";
    if (/f1|formula|motogp|moto gp|moto2|moto3|nascar|automovil|turismo carretera|rally|motor|indy/.test(txt)) return "motor";
    return "otros";
  }

  function escHtml(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function pad2(n) { return (n < 10 ? "0" : "") + n; }

  /* hora local del dispositivo (24 h) del instante startTs */
  function formatLocalTime(ts) {
    var dt = new Date(ts);
    return pad2(dt.getHours()) + ":" + pad2(dt.getMinutes());
  }

  function startOfLocalDay(ts) {
    var dt = new Date(ts);
    return new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()).getTime();
  }

  function dayGroupLabel(ts, nowTs) {
    var diff = Math.round((startOfLocalDay(ts) - startOfLocalDay(nowTs)) / 86400000);
    if (diff <= 0) return "Hoy";
    if (diff === 1) return "Mañana";
    var names = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
    var dt = new Date(ts);
    return names[dt.getDay()] + " " + pad2(dt.getDate()) + "/" + pad2(dt.getMonth() + 1);
  }

  function agendaEventEnd(ev) {
    return Number(ev.startTs || 0) + Number(ev.durationMin || 120) * 60000;
  }

  /* eventos vigentes (no terminados) con al menos un link, ordenados por hora */
  function visibleAgendaEvents(events, nowTs) {
    var out = [];
    for (var i = 0; i < events.length; i++) {
      var ev = events[i];
      if (!ev || !ev.startTs || !Array.isArray(ev.streams) || !ev.streams.length) continue;
      if (agendaEventEnd(ev) < nowTs - 15 * 60000) continue;
      out.push(ev);
    }
    out.sort(function (a, b) { return (a.startTs - b.startTs) || String(a.title).localeCompare(String(b.title)); });
    return out;
  }

  function renderAgendaMarkup(events, includeCloseBtn, loading) {
    var sportsTabs = [
      { id: "todos", label: "Todos" },
      { id: "futbol", label: "Fútbol" },
      { id: "basquet", label: "Básquet" },
      { id: "tenis", label: "Tenis" },
      { id: "motor", label: "Motor" },
      { id: "otros", label: "Otros" }
    ];
    var nowTs = Date.now();
    var vis = visibleAgendaEvents(events || [], nowTs);
    var filtered = [];
    agendaEventsById = {};
    for (var i = 0; i < vis.length; i++) {
      agendaEventsById[vis[i].id] = vis[i];
      if (activeAgendaSport === "todos" || classifyEventSportKey(vis[i]) === activeAgendaSport) filtered.push(vis[i]);
    }
    var html = '<div class="xe-agenda-inner-head">';
    html += '<div class="xe-agenda-title">⚽ Agenda Deportiva</div>';
    html += '<div class="xe-agenda-sub">Horarios en tu hora local</div>';
    html += '<div class="xe-agenda-filters">';
    for (var f = 0; f < sportsTabs.length; f++) {
      var st = sportsTabs[f];
      html += '<button type="button" class="xe-agenda-filter focusable' + (activeAgendaSport === st.id ? " is-active" : "") + '" data-agenda-sport="' + st.id + '">' + st.label + '</button>';
    }
    if (includeCloseBtn) {
      html += '<button type="button" class="xe-agenda-inline-close focusable" data-agenda-close="1">✕ Cerrar</button>';
    }
    html += '</div></div>';
    if (loading && !filtered.length) {
      html += '<div class="xe-agenda-empty">Cargando partidos y eventos…</div>';
      return html;
    }
    if (!filtered.length) {
      html += '<div class="xe-agenda-empty">No hay eventos programados en esta disciplina por ahora.</div>';
      return html;
    }
    html += '<div class="xe-agenda-items">';
    var lastDay = "";
    for (var ei = 0; ei < filtered.length; ei++) {
      var item = filtered[ei];
      var dayLabel = dayGroupLabel(item.startTs, nowTs);
      if (dayLabel !== lastDay) {
        html += '<div class="xe-agenda-day">' + escHtml(dayLabel) + '</div>';
        lastDay = dayLabel;
      }
      var isLive = nowTs >= item.startTs - 5 * 60000 && nowTs <= agendaEventEnd(item);
      var firstStream = item.streams[0] || {};
      var meta = String(item.sport || "");
      if (item.competition && item.competition !== item.sport) meta += " · " + String(item.competition);
      if (firstStream.langLabel) meta += " · " + String(firstStream.langLabel);
      if (item.streams.length > 1) meta += " · " + item.streams.length + " fuentes";
      html += '<button type="button" class="xe-agenda-card focusable' + (isLive ? " is-live" : "") + '" data-ev="' + escHtml(item.id) + '">';
      html += '<span class="xe-agenda-time">' + formatLocalTime(item.startTs) + (isLive ? '<span class="xe-agenda-badge">EN VIVO</span>' : "") + '</span>';
      html += '<span class="xe-agenda-main"><span class="xe-agenda-match">' + escHtml(item.title) + '</span>';
      html += '<span class="xe-agenda-comp">' + escHtml(meta) + '</span></span>';
      html += '</button>';
    }
    html += '</div>';
    return html;
  }

  function focusAgendaEl(el) {
    if (!el) return false;
    if (typeof w.__xeFocus === "function") return w.__xeFocus(el);
    try { el.focus(); return true; } catch (_) { return false; }
  }

  function agendaSelectedFilter() {
    for (var i = 0; i < agendaNav.filters.length; i++) {
      if (agendaNav.filters[i].classList.contains("is-active")) return agendaNav.filters[i];
    }
    return agendaNav.filters[0] || null;
  }

  function indexOfEl(arr, el) {
    for (var i = 0; i < arr.length; i++) if (arr[i] === el) return i;
    return -1;
  }

  /* navegación con control remoto dentro de la agenda (retorna true si consumió la tecla) */
  function agendaMove(el, dir) {
    var idx;
    if (indexOfEl(agendaNav.filters, el) >= 0) {
      idx = indexOfEl(agendaNav.filters, el);
      if (dir === "left") {
        if (idx > 0) focusAgendaEl(agendaNav.filters[idx - 1]);
        else if (typeof w.__xeFocusHomeTab === "function") w.__xeFocusHomeTab();
        return true;
      }
      if (dir === "right") {
        if (idx < agendaNav.filters.length - 1) focusAgendaEl(agendaNav.filters[idx + 1]);
        return true;
      }
      if (dir === "down") {
        if (agendaNav.cards.length) focusAgendaEl(agendaNav.cards[0]);
        return true;
      }
      if (dir === "up") {
        if (typeof w.__xeFocusLiveCategory === "function") w.__xeFocusLiveCategory();
        return true;
      }
      return false;
    }
    idx = indexOfEl(agendaNav.cards, el);
    if (idx < 0) return false;
    if (dir === "down") {
      if (idx < agendaNav.cards.length - 1) focusAgendaEl(agendaNav.cards[idx + 1]);
      return true;
    }
    if (dir === "up") {
      if (idx > 0) focusAgendaEl(agendaNav.cards[idx - 1]);
      else focusAgendaEl(agendaSelectedFilter());
      return true;
    }
    if (dir === "left") {
      if (typeof w.__xeFocusHomeTab === "function") w.__xeFocusHomeTab();
      return true;
    }
    if (dir === "right") return true;
    return false;
  }

  function agendaLangRankLocal(lang) {
    var order = ["es", "pt", "en", "it", "fr", "nl", "de", "other"];
    var idx = order.indexOf(lang || "other");
    return idx < 0 ? order.length : idx;
  }

  function buildAgendaEventChannel(ev) {
    var srcs = [];
    var streams = Array.isArray(ev.streams) ? ev.streams.slice() : [];
    streams.sort(function (a, b) {
      return agendaLangRankLocal(a && a.lang) - agendaLangRankLocal(b && b.lang);
    });
    for (var i = 0; i < streams.length; i++) {
      if (!streams[i] || !streams[i].url) continue;
      srcs.push({
        index: srcs.length,
        id: "evt-" + ev.id + "-" + (srcs.length + 1),
        label: streams[i].label || ("Señal " + (srcs.length + 1)),
        provider: streams[i].provider || "agenda",
        url: "",
        embedUrl: "",
        agendaUrl: streams[i].url,
        quality: streams[i].quality || "HD",
        kind: "hls",
        isHls: true,
        health: "unknown",
        language: streams[i].lang || "es",
        langLabel: streams[i].langLabel || "",
        country: "",
        isAgendaStream: true
      });
    }
    var agendaCh = {
      channelCode: "evt-" + ev.id,
      name: ev.title,
      embedUrl: "",
      agendaUrl: srcs.length ? srcs[0].agendaUrl : "",
      isYoutube: false,
      isHls: true,
      sources: srcs,
      sourceCount: srcs.length,
      category: "deportes",
      group: "deportes",
      language: srcs.length ? srcs[0].language : "es",
      logo: "",
      uhd: false,
      fav: false,
      now: "En vivo",
      next: "",
      time: "",
      _fromAgenda: true
    };
    if (w.XeArgentinaLive && typeof w.XeArgentinaLive.registerAgendaChannel === "function") {
      w.XeArgentinaLive.registerAgendaChannel(agendaCh);
    }
    return agendaCh;
  }

  function playAgendaEvent(ev, closeFn) {
    if (!ev) return;
    var ch = buildAgendaEventChannel(ev);
    if (!ch.sources.length) return;
    if (typeof closeFn === "function") closeFn();
    tuneChannelObject(ch);
  }

  function bindAgendaContainerEvents(container, opts) {
    if (!container) return;
    opts = opts || {};
    var filterBtns = container.querySelectorAll("[data-agenda-sport]");
    var cardBtns = container.querySelectorAll("[data-ev]");
    var closeBtns = container.querySelectorAll("[data-agenda-close]");
    agendaNav = { filters: [], cards: [] };
    var i;
    for (i = 0; i < filterBtns.length; i++) {
      (function (fb) {
        var act = function () {
          activeAgendaSport = fb.getAttribute("data-agenda-sport") || "todos";
          if (opts.rerender) opts.rerender(activeAgendaSport);
        };
        fb.onclick = function (ev) { if (ev) { if (ev.preventDefault) ev.preventDefault(); if (ev.stopPropagation) ev.stopPropagation(); } act(); };
        fb._activate = act;
        fb._onMove = function (dir) { return agendaMove(fb, dir); };
        agendaNav.filters.push(fb);
      })(filterBtns[i]);
    }
    for (i = 0; i < cardBtns.length; i++) {
      (function (cb) {
        var act = function () {
          playAgendaEvent(agendaEventsById[cb.getAttribute("data-ev")], opts.closeOnPlay ? opts.onClose : null);
        };
        cb.onclick = function (ev) { if (ev) { if (ev.preventDefault) ev.preventDefault(); if (ev.stopPropagation) ev.stopPropagation(); } act(); };
        cb._activate = act;
        cb._onMove = function (dir) { return agendaMove(cb, dir); };
        agendaNav.cards.push(cb);
      })(cardBtns[i]);
    }
    for (i = 0; i < closeBtns.length; i++) {
      (function (xb) {
        var act = function () { if (opts.onClose) opts.onClose(); };
        xb.onclick = function (ev) { if (ev) { if (ev.preventDefault) ev.preventDefault(); if (ev.stopPropagation) ev.stopPropagation(); } act(); };
        xb._activate = act;
        xb._onMove = function (dir) { return dir === "left" || dir === "right" ? true : false; };
      })(closeBtns[i]);
    }
  }

  function fetchAgendaEvents(cb) {
    if (!w.XeArgentinaLive || typeof w.XeArgentinaLive.loadSportsEvents !== "function") {
      return cb(new Error("Agenda no disponible"), cachedAgendaEvents || []);
    }
    w.XeArgentinaLive.loadSportsEvents(function (err, events) {
      if (!err && Array.isArray(events)) cachedAgendaEvents = events;
      cb(err, Array.isArray(events) && events.length ? events : (cachedAgendaEvents || []));
    });
  }

  function renderAgendaIntoContainer(container, opts) {
    if (!container) return;
    opts = opts || {};
    var loading = true;
    var draw = function () {
      var focusedSport = null;
      var focusedEv = null;
      var cur = container.querySelector ? container.querySelector(".is-focused") : null;
      if (cur) {
        focusedSport = cur.getAttribute("data-agenda-sport");
        focusedEv = cur.getAttribute("data-ev");
      }
      container.innerHTML = renderAgendaMarkup(cachedAgendaEvents || [], !!opts.includeCloseBtn, loading);
      bindAgendaContainerEvents(container, {
        closeOnPlay: !!opts.closeOnPlay,
        onClose: opts.onClose,
        rerender: draw
      });
      if (focusedSport || focusedEv) {
        var again = focusedSport
          ? container.querySelector('[data-agenda-sport="' + focusedSport + '"]')
          : container.querySelector('[data-ev="' + focusedEv + '"]');
        focusAgendaEl(again || agendaSelectedFilter());
      }
    };
    draw();
    fetchAgendaEvents(function (err) {
      if (!container.isConnected && !d.body.contains(container)) return;
      loading = false;
      if (err && !(cachedAgendaEvents && cachedAgendaEvents.length)) {
        container.innerHTML = renderAgendaMarkup([], !!opts.includeCloseBtn, false).replace(
          "No hay eventos programados en esta disciplina por ahora.",
          "No hay eventos disponibles ahora."
        );
        bindAgendaContainerEvents(container, { closeOnPlay: !!opts.closeOnPlay, onClose: opts.onClose, rerender: draw });
        return;
      }
      draw();
    });
  }

  function closeInlineAgenda() {
    inlineAgendaOpen = false;
    agendaNav = { filters: [], cards: [] };
    var liveMain = d.querySelector("#screen-home .live-main");
    if (liveMain) {
      liveMain.classList.remove("has-inline-agenda");
      var existing = liveMain.querySelector(".xe-inline-agenda");
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
    }
    var liveList = d.querySelector("#screen-home .live-list");
    if (liveList) {
      var listAg = liveList.querySelector(".xe-list-agenda");
      if (listAg && listAg.parentNode) listAg.parentNode.removeChild(listAg);
    }
  }

  /* Móvil, PC y TV: la agenda ocupa la columna de la lista; el reproductor (mini) sigue visible para ver el partido */
  function openInlineAgenda() {
    ensureStyles();
    if (agendaOverlayEl) agendaOverlayEl.classList.remove("is-open");
    var liveList = d.querySelector("#screen-home .live-list");
    if (!liveList) return openAgendaOverlay();
    inlineAgendaOpen = true;
    liveList.innerHTML = "";
    liveList.scrollTop = 0;
    var box = d.createElement("div");
    box.className = "xe-list-agenda";
    liveList.appendChild(box);
    renderAgendaIntoContainer(box, { includeCloseBtn: false, closeOnPlay: false });
  }

  /* primer elemento seleccionable de la agenda (para entrar con el control remoto) */
  function getAgendaFocusEl() {
    if (!inlineAgendaOpen) return null;
    return agendaNav.cards[0] || agendaSelectedFilter();
  }

  /* Overlay (reproductor a pantalla completa): teclas de flecha / OK / Atrás dentro de la agenda */
  var overlayKeysBound = false;
  function overlayKeyHandler(ev) {
    if (!agendaOverlayEl || !agendaOverlayEl.classList.contains("is-open")) return;
    var k = ev.keyCode || ev.which;
    var btns = agendaOverlayEl.querySelectorAll("button");
    if (!btns.length) return;
    var idx = indexOfEl(btns, d.activeElement);
    var stop = function () { if (ev.preventDefault) ev.preventDefault(); if (ev.stopPropagation) ev.stopPropagation(); };
    var focusIdx = function (n) {
      var t = btns[Math.max(0, Math.min(btns.length - 1, n))];
      if (t && t.focus) { try { t.focus(); } catch (_) {} if (t.scrollIntoView) { try { t.scrollIntoView({ block: "nearest" }); } catch (_) {} } }
    };
    if (k === 40 || k === 20 || k === 39 || k === 22) { stop(); focusIdx(idx < 0 ? 0 : idx + 1); return; }
    if (k === 38 || k === 19 || k === 37 || k === 21) { stop(); focusIdx(idx < 0 ? 0 : idx - 1); return; }
    if (k === 13 || k === 23 || k === 66 || k === 32) { if (idx >= 0) { stop(); btns[idx].click(); } return; }
    if (k === 27 || k === 8 || k === 4 || k === 10009 || k === 461 || k === 10182) { stop(); agendaOverlayEl.classList.remove("is-open"); }
  }

  function openAgendaOverlay() {
    ensureStyles();
    if (!agendaOverlayEl) {
      agendaOverlayEl = d.createElement("div");
      agendaOverlayEl.id = "xe-agenda-overlay";
      agendaOverlayEl.className = "xe-agenda-overlay";
      d.body.appendChild(agendaOverlayEl);
    }
    agendaOverlayEl.innerHTML = '<div class="xe-agenda-top"><div class="xe-agenda-title">Agenda Deportiva <b>X-SyEtv</b></div><button type="button" id="xe-agenda-close" class="ptb-btn focusable">✕ Cerrar</button></div><div class="xe-agenda-list" id="xe-agenda-list"></div>';
    agendaOverlayEl.classList.add("is-open");
    if (!overlayKeysBound) { overlayKeysBound = true; d.addEventListener("keydown", overlayKeyHandler, true); }
    var closeBtn = d.getElementById("xe-agenda-close");
    var closeOverlay = function () { agendaOverlayEl.classList.remove("is-open"); };
    if (closeBtn) { closeBtn.onclick = closeOverlay; closeBtn._activate = closeOverlay; }
    var box = d.getElementById("xe-agenda-list");
    renderAgendaIntoContainer(box, {
      includeCloseBtn: false,
      closeOnPlay: true,
      onClose: closeOverlay
    });
    var firstFocus = (box && (box.querySelector(".xe-agenda-card") || box.querySelector(".xe-agenda-filter"))) || closeBtn;
    if (firstFocus && firstFocus.focus) { try { firstFocus.focus(); } catch (_) {} }
  }

  function openPlayerScreenIfNeeded(chObj) {
    var sp = d.getElementById("screen-player");
    var home = d.getElementById("screen-home");
    if (sp && !sp.classList.contains("is-active")) {
      sp.classList.remove("is-vod", "is-series", "is-mini");
      sp.classList.add("is-active");
    }
    if (home && home.classList.contains("is-active") && sp && sp.classList.contains("is-active")) {
      home.classList.remove("is-active");
    }
    var piName = d.querySelector(".pi-name");
    if (piName && chObj && chObj.name) piName.textContent = chObj.name;
    var piIdx = d.querySelector(".pi-index");
    if (piIdx && chObj && chObj.index) piIdx.textContent = String(chObj.index);
  }

  /* Reproduce un objeto de canal (canal normal o evento de la agenda) en el reproductor que corresponda */
  function tuneChannelObject(found) {
    if (!found) return;
    var fromAgenda = Boolean(found._fromAgenda);
    var homeEl = d.getElementById("screen-home");
    var homeActive = Boolean(homeEl && homeEl.classList.contains("is-active"));
    if (!fromAgenda) {
      if (!isMobileMode()) closeInlineAgenda();
      else {
        var liveMain = d.querySelector("#screen-home .live-main");
        if (liveMain) {
          liveMain.classList.remove("has-inline-agenda");
          var pcAg = liveMain.querySelector(".xe-inline-agenda");
          if (pcAg && pcAg.parentNode) pcAg.parentNode.removeChild(pcAg);
        }
      }
    }
    if (typeof w.__xeTuneLiveChannel === "function" && (homeActive || isFullscreenPlayerActive())) {
      w.__xeTuneLiveChannel(found);
      if (fromAgenda) updateFromResolved(found, { sources: found.sources, activeSourceIndex: 0 });
      return;
    }
    w.__xuperCurrentLiveChannel = found;
    activeChannel = found;
    activeSources = gatherBestSourcesForChannel(found);
    activeSourceIndex = 0;
    openPlayerScreenIfNeeded(found);
    ensureTouchBarButton();
    selectSource(0);
  }

  function playChannelByCode(channelCode, channelName) {
    if (!channelCode && !channelName) return;
    var finishTune = function (found) { tuneChannelObject(found); };
    var quick = resolveChannelInClientPool(channelCode, channelName);
    if (quick) {
      finishTune(quick);
      return;
    }
    if (w.XeArgentinaLive && typeof w.XeArgentinaLive.loadAll === "function") {
      w.XeArgentinaLive.loadAll(function (list) {
        var found = resolveChannelInClientPool(channelCode, channelName);
        if (!found && Array.isArray(list)) {
          for (var i = 0; i < list.length; i++) {
            if (list[i].channelCode === channelCode) { found = list[i]; break; }
          }
        }
        finishTune(found);
      });
    }
  }

  function hookCategoryAgendaClicks() {
    d.addEventListener("click", function (ev) {
      var t = ev && ev.target;
      if (!t || !t.closest) return;
      var pill = t.closest(".pc-cat-pill, .live-cat-pill, .mlp-cat-pill, .mlp-cat-btn");
      if (!pill) return;
      var label = pill.textContent || "";
      if (/agenda deportiva/i.test(label)) {
        if (drawerEl) drawerEl.classList.remove("is-open");
        if (isFullscreenPlayerActive()) {
          ev.preventDefault();
          ev.stopPropagation();
          openAgendaOverlay();
          return;
        }
        /* Si el controlador ya gestiona la píldora (.onclick o _activate), actualiza `rt` y abre inline sin desincronizar móvil/TV. */
        if (typeof pill.onclick === "function" || typeof pill._activate === "function") return;
        ev.preventDefault();
        ev.stopPropagation();
        var homeScreen = d.getElementById("screen-home");
        if (homeScreen && homeScreen.classList.contains("is-active")) {
          openInlineAgenda();
        } else {
          openAgendaOverlay();
        }
      } else {
        if (!isMobileMode() || !t.closest(".xe-list-agenda")) {
          if (inlineAgendaOpen) closeInlineAgenda();
        }
      }
    }, true);
  }

  function hookYouTubeAndObservers() {
    if (w.XeYouTube && typeof w.XeYouTube.show === "function" && !w.XeYouTube.__xeWrapped) {
      var origShow = w.XeYouTube.show;
      w.XeYouTube.show = function (sp, pv, chObj) {
        try {
          if (chObj) updateFromResolved(chObj, chObj);
        } catch (_) {}
        return origShow.apply(this, arguments);
      };
      w.XeYouTube.__xeWrapped = true;
    }
    if (typeof w.MutationObserver === "function" && d.body) {
      var obs = new w.MutationObserver(function () { scheduleDecorateCountryBadges(); });
      obs.observe(d.body, { childList: true, subtree: true });
    }
  }

  function updateFromResolved(channelObj, resolvedPayload) {
    ensureTouchBarButton();
    if (channelObj) {
      activeChannel = channelObj;
      registerChannelCountry(channelObj);
    }
    var collected = gatherBestSourcesForChannel(channelObj || activeChannel);
    if (resolvedPayload && Array.isArray(resolvedPayload.sources) && resolvedPayload.sources.length >= collected.length) {
      activeSources = resolvedPayload.sources;
      activeSourceIndex = Number(resolvedPayload.activeSourceIndex || 0);
    } else if (collected.length) {
      activeSources = collected;
      activeSourceIndex = Number((resolvedPayload && resolvedPayload.activeSourceIndex) || 0);
    } else if (channelObj && Array.isArray(channelObj.sources)) {
      activeSources = channelObj.sources;
      activeSourceIndex = 0;
    }
    var btn = d.getElementById("ptb-btn-sources");
    if (btn) btn.textContent = activeSources.length > 1 ? ("Fuentes (" + activeSources.length + ")") : "Fuentes";
    var miniBtn = d.querySelector("#screen-home .live-sources-btn");
    if (miniBtn) {
      miniBtn.setAttribute("title", activeSources.length > 1 ? ("Fuentes (" + activeSources.length + ")") : "Fuentes");
      miniBtn.setAttribute("data-src-count", String(activeSources.length || 1));
    }
    if (drawerEl && drawerEl.classList.contains("is-open")) renderDrawer();
    scheduleDecorateCountryBadges();
  }

  w.XePlayerSources = {
    init: function () {
      ensureTouchBarButton();
      hookCategoryAgendaClicks();
      hookYouTubeAndObservers();
      scheduleDecorateCountryBadges();
    },
    registerChannelList: registerChannelList,
    refreshActiveChannel: refreshActiveChannel,
    updateFromResolved: updateFromResolved,
    gatherForChannel: gatherBestSourcesForChannel,
    selectSource: selectSource,
    closePageEmbed: closePageEmbed,
    toggle: toggleDrawer,
    openFromMiniPlayer: openFromMiniPlayer,
    openInlineAgenda: openInlineAgenda,
    closeInlineAgenda: closeInlineAgenda,
    isInlineAgendaOpen: function () { return inlineAgendaOpen; },
    getAgendaFocusEl: getAgendaFocusEl,
    playAgendaEvent: playAgendaEvent,
    openAgenda: openAgendaOverlay,
    playChannelByCode: playChannelByCode
  };

  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", w.XePlayerSources.init);
  else w.XePlayerSources.init();
})(window, document);
