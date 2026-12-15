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
      ".xe-agenda-filters{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;}",
      ".xe-agenda-filter-btn{background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.12);color:#cbd5e1;border-radius:6px;padding:5px 10px;font-size:12px;font-weight:600;cursor:pointer;}",
      ".xe-agenda-filter-btn.is-selected{background:#0ea5e9;border-color:#38bdf8;color:#ffffff;}",
      ".xe-agenda-list{flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:8px;}",
      ".xe-agenda-row{background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.08);border-radius:8px;padding:10px 12px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;}",
      ".xe-agenda-ch-btn{background:linear-gradient(135deg,#0ea5e9 0%,#2563eb 100%);color:#ffffff;border:none;border-radius:6px;padding:6px 11px;font-size:12px;font-weight:700;cursor:pointer;}",
      ".xe-agenda-ch-btn:hover,.xe-agenda-ch-btn:focus{filter:brightness(1.12);outline:none;}"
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
    if (w.XeArgentinaLive && typeof w.XeArgentinaLive.findByCodeOrName === "function") {
      var found = w.XeArgentinaLive.findByCodeOrName(code || "", name || "");
      if (found && found.country) {
        countryRegistry[k] = found.country;
        return found.country;
      }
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
      for (var ai = 0; ai < all.length; ai++) registerChannelCountry(all[ai]);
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

  function renderDrawer() {
    var el = ensureDrawer();
    var chName = (activeChannel && activeChannel.name) || "Canal en vivo";
    var html = '<div class="xe-sources-head"><span>Fuentes · ' + String(chName).replace(/</g, "&lt;") + '</span><button type="button" id="xe-sources-close" style="background:none;border:none;color:#cbd5e1;cursor:pointer;font-size:15px;">✕</button></div>';
    if (!activeSources.length) {
      html += '<div style="font-size:12px;color:#94a3b8;padding:6px 0;">Única señal activa para este canal.</div>';
    } else {
      for (var i = 0; i < activeSources.length; i++) {
        var s = activeSources[i];
        var isCur = i === activeSourceIndex;
        var statusTxt = s.health === "healthy" ? "Estable" : (s.health === "failed" ? "Caída" : "Lista");
        var langTxt = s.language === "es" ? "Español" : (s.language === "pt" ? "Portugués" : (s.language === "en" ? "Inglés" : ""));
        var countryPart = s.country ? (" (" + String(s.country).replace(/</g, "&lt;") + ")") : "";
        html += '<button type="button" class="xe-src-btn' + (isCur ? " is-active" : "") + '" data-src-idx="' + i + '">';
        html += '<span>Fuente ' + (i + 1) + ' · ' + String(s.label || s.provider || "HLS").replace(/</g, "&lt;") + countryPart + '</span>';
        html += '<span class="xe-src-meta">' + (langTxt ? langTxt + " · " : "") + String(s.quality || "HD") + ' · ' + statusTxt + '</span>';
        html += '</button>';
      }
    }
    el.innerHTML = html;
    var closeBtn = d.getElementById("xe-sources-close");
    if (closeBtn) closeBtn.onclick = function () { el.classList.remove("is-open"); };
    var btns = el.querySelectorAll("[data-src-idx]");
    for (var j = 0; j < btns.length; j++) {
      (function (b) {
        b.onclick = function () { selectSource(Number(b.getAttribute("data-src-idx"))); };
      })(btns[j]);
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

  function selectSource(idx) {
    if (!activeChannel) return;
    activeSourceIndex = idx;
    var chosen = activeSources[idx] || null;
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
    var targetObj = {
      channelCode: (chosen && chosen.channelCode) || activeChannel.channelCode,
      name: activeChannel.name,
      liveAddressList: (chosen && chosen.liveAddressList) || activeChannel.liveAddressList,
      sources: activeSources,
      sourceIndex: idx,
      forcePortal: Boolean(chosen && chosen.isXuperPortal),
      forceRefresh: true
    };
    if (w.webOS && w.webOS.service && typeof w.webOS.service.request === "function") {
      w.webOS.service.request("luna://com.xuper.app", {
        method: "resolveLive",
        parameters: targetObj,
        onSuccess: function (res) {
          if (res && Array.isArray(res.sources) && res.sources.length) activeSources = res.sources;
          renderDrawer();
          applyResolvedPlayback(res, activeChannel);
          if (drawerEl) drawerEl.classList.remove("is-open");
        }
      });
    } else if (w.XeArgentinaLive && typeof w.XeArgentinaLive.resolve === "function") {
      w.XeArgentinaLive.resolve(activeChannel.channelCode, function (err, res) {
        if (err || !res) return;
        if (Array.isArray(res.sources) && res.sources.length) activeSources = res.sources;
        renderDrawer();
        applyResolvedPlayback(res, activeChannel);
        if (drawerEl) drawerEl.classList.remove("is-open");
      }, true, idx);
    }
  }

  function classifyEventSportKey(ev) {
    var txt = stripAccLocal((ev && (ev.sport || ev.competition || ev.title)) || "");
    if (/futbol|football|soccer|liga|champions|libertadores|sudamericana|copa|premier|serie a|bundesliga|ligue 1|ascenso|primera/.test(txt)) return "futbol";
    if (/basquet|basket|nba|euroleague|acb|wnba/.test(txt)) return "basquet";
    if (/tenis|tennis|atp|wta|grand slam|roland|wimbledon/.test(txt)) return "tenis";
    if (/f1|formula|motogp|moto gp|moto2|moto3|nascar|automovil|turismo carretera|rally|motor|indy/.test(txt)) return "motor";
    return "otros";
  }

  function renderAgendaMarkup(events, includeCloseBtn) {
    var sportsTabs = [
      { id: "todos", label: "Todos" },
      { id: "futbol", label: "Fútbol" },
      { id: "basquet", label: "Básquet" },
      { id: "tenis", label: "Tenis" },
      { id: "motor", label: "Motor" },
      { id: "otros", label: "Otros" }
    ];
    var filtered = [];
    for (var i = 0; i < events.length; i++) {
      var ev = events[i];
      if (!ev) continue;
      if (activeAgendaSport === "todos" || classifyEventSportKey(ev) === activeAgendaSport) {
        filtered.push(ev);
      }
    }
    var html = '<div class="xe-agenda-inner-head">';
    html += '<div class="xe-agenda-filters">';
    for (var f = 0; f < sportsTabs.length; f++) {
      var st = sportsTabs[f];
      html += '<button type="button" class="xe-agenda-filter-btn' + (activeAgendaSport === st.id ? " is-selected" : "") + '" data-agenda-sport="' + st.id + '">' + st.label + '</button>';
    }
    html += '</div>';
    if (includeCloseBtn) {
      html += '<button type="button" class="xe-agenda-inline-close" data-agenda-close="1">✕ Reproductor</button>';
    }
    html += '</div>';
    if (!filtered.length) {
      html += '<div class="xe-agenda-empty">No hay eventos programados en esta disciplina para hoy o mañana.</div>';
      return html;
    }
    html += '<div class="xe-agenda-items">';
    for (var ei = 0; ei < filtered.length; ei++) {
      var item = filtered[ei];
      var dayBadge = item.dayLabel || "Hoy";
      html += '<div class="xe-agenda-row">';
      html += '<div class="xe-agenda-info">';
      html += '<div class="xe-agenda-meta"><span class="xe-agenda-day">' + String(dayBadge).replace(/</g, "&lt;") + '</span> · <span class="xe-agenda-time">' + String(item.time || "").replace(/</g, "&lt;") + '</span> · ' + String(item.sport || "").replace(/</g, "&lt;") + (item.competition ? (" · " + String(item.competition).replace(/</g, "&lt;")) : "") + '</div>';
      html += '<div class="xe-agenda-match">' + String(item.title || "").replace(/</g, "&lt;") + '</div>';
      html += '</div>';
      html += '<div class="xe-agenda-channels">';
      var chs = Array.isArray(item.channels) ? item.channels : [];
      for (var j = 0; j < chs.length; j++) {
        var c = chs[j];
        var clientMatch = resolveChannelInClientPool(c.matchedChannelCode, c.matchedChannelName || c.rawName);
        var playCode = (clientMatch && clientMatch.channelCode) || c.matchedChannelCode || "";
        var playName = (clientMatch && clientMatch.name) || c.matchedChannelName || c.rawName;
        if ((c.playable && c.matchedChannelCode) || (clientMatch && playCode)) {
          html += '<button type="button" class="xe-agenda-ch-btn" data-ch-code="' + String(playCode).replace(/"/g, "&quot;") + '" data-ch-name="' + String(playName).replace(/"/g, "&quot;") + '">▶ ' + String(playName).replace(/</g, "&lt;") + '</button>';
        } else {
          html += '<span class="xe-agenda-ch-tag">' + String(c.rawName || "").replace(/</g, "&lt;") + '</span>';
        }
      }
      html += '</div></div>';
    }
    html += '</div>';
    return html;
  }

  function bindAgendaContainerEvents(container, opts) {
    if (!container) return;
    opts = opts || {};
    var filterBtns = container.querySelectorAll("[data-agenda-sport]");
    for (var fi = 0; fi < filterBtns.length; fi++) {
      (function (fb) {
        fb.onclick = function (ev) {
          if (ev && ev.stopPropagation) ev.stopPropagation();
          activeAgendaSport = fb.getAttribute("data-agenda-sport") || "todos";
          if (opts.rerender) opts.rerender();
        };
      })(filterBtns[fi]);
    }
    var closeBtns = container.querySelectorAll("[data-agenda-close]");
    for (var ci = 0; ci < closeBtns.length; ci++) {
      closeBtns[ci].onclick = function (ev) {
        if (ev && ev.stopPropagation) ev.stopPropagation();
        if (opts.onClose) opts.onClose();
      };
    }
    var playBtns = container.querySelectorAll("[data-ch-code]");
    for (var pi = 0; pi < playBtns.length; pi++) {
      (function (pb) {
        pb.onclick = function (ev) {
          if (ev && ev.stopPropagation) ev.stopPropagation();
          var code = pb.getAttribute("data-ch-code");
          var chName = pb.getAttribute("data-ch-name") || "";
          if (opts.closeOnPlay && opts.onClose) opts.onClose();
          playChannelByCode(code, chName);
        };
      })(playBtns[pi]);
    }
  }

  function fetchAgendaEventsWithPool(cb) {
    var ensureList = function (done) {
      if (w.XeArgentinaLive && typeof w.XeArgentinaLive.loadAll === "function") {
        w.XeArgentinaLive.loadAll(function () { done(); }, false);
      } else {
        done();
      }
    };
    ensureList(function () {
      if (!w.XeArgentinaLive || typeof w.XeArgentinaLive.loadSportsEvents !== "function") {
        return cb(new Error("Agenda no disponible"), []);
      }
      w.XeArgentinaLive.loadSportsEvents(function (err, events) {
        if (!err && Array.isArray(events)) cachedAgendaEvents = events;
        cb(err, Array.isArray(events) ? events : (cachedAgendaEvents || []));
      });
    });
  }

  function renderAgendaIntoContainer(container, opts) {
    if (!container) return;
    opts = opts || {};
    var draw = function (events) {
      container.innerHTML = renderAgendaMarkup(events || [], !!opts.includeCloseBtn);
      bindAgendaContainerEvents(container, {
        closeOnPlay: !!opts.closeOnPlay,
        onClose: opts.onClose,
        rerender: function () { draw(cachedAgendaEvents || events || []); }
      });
    };
    if (cachedAgendaEvents && cachedAgendaEvents.length) {
      draw(cachedAgendaEvents);
    } else {
      container.innerHTML = '<div class="xe-agenda-loading">Cargando partidos y eventos de hoy…</div>';
    }
    fetchAgendaEventsWithPool(function (err, events) {
      if (!container.isConnected) return;
      if (err && (!events || !events.length)) {
        container.innerHTML = '<div class="xe-agenda-empty">No hay eventos disponibles ahora.</div>';
        return;
      }
      draw(events || []);
    });
  }

  function closeInlineAgenda() {
    inlineAgendaOpen = false;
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

  function openInlineAgenda() {
    ensureStyles();
    if (agendaOverlayEl) agendaOverlayEl.classList.remove("is-open");
    inlineAgendaOpen = true;
    if (isMobileMode()) {
      var liveList = d.querySelector("#screen-home .live-list");
      if (!liveList) return openAgendaOverlay();
      liveList.innerHTML = "";
      liveList.scrollTop = 0;
      var mobBox = d.createElement("div");
      mobBox.className = "xe-list-agenda";
      liveList.appendChild(mobBox);
      renderAgendaIntoContainer(mobBox, {
        includeCloseBtn: false,
        closeOnPlay: false
      });
      return;
    }
    var liveMain = d.querySelector("#screen-home .live-main");
    if (!liveMain) return openAgendaOverlay();
    if (typeof w.__xePauseInlineLive === "function") w.__xePauseInlineLive(true);
    var oldBox = liveMain.querySelector(".xe-inline-agenda");
    if (oldBox && oldBox.parentNode) oldBox.parentNode.removeChild(oldBox);
    liveMain.classList.add("has-inline-agenda");
    var pcBox = d.createElement("div");
    pcBox.className = "xe-inline-agenda";
    pcBox.innerHTML = '<div class="xe-agenda-inline-head"><div class="xe-agenda-title">Agenda Deportiva <b>X-SyEtv</b></div></div><div class="xe-agenda-inline-body"></div>';
    liveMain.appendChild(pcBox);
    var bodyEl = pcBox.querySelector(".xe-agenda-inline-body");
    renderAgendaIntoContainer(bodyEl, {
      includeCloseBtn: true,
      closeOnPlay: true,
      onClose: closeInlineAgenda
    });
  }

  function openAgendaOverlay() {
    ensureStyles();
    if (!agendaOverlayEl) {
      agendaOverlayEl = d.createElement("div");
      agendaOverlayEl.id = "xe-agenda-overlay";
      agendaOverlayEl.className = "xe-agenda-overlay";
      d.body.appendChild(agendaOverlayEl);
    }
    agendaOverlayEl.innerHTML = '<div class="xe-agenda-top"><div class="xe-agenda-title">Agenda Deportiva <b>X-SyEtv</b></div><button type="button" id="xe-agenda-close" class="ptb-btn">✕ Cerrar</button></div><div class="xe-agenda-list" id="xe-agenda-list">Cargando partidos y eventos de hoy…</div>';
    agendaOverlayEl.classList.add("is-open");
    var closeBtn = d.getElementById("xe-agenda-close");
    if (closeBtn) closeBtn.onclick = function () { agendaOverlayEl.classList.remove("is-open"); };
    var box = d.getElementById("xe-agenda-list");
    renderAgendaIntoContainer(box, {
      includeCloseBtn: false,
      closeOnPlay: true,
      onClose: function () { agendaOverlayEl.classList.remove("is-open"); }
    });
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

  function playChannelByCode(channelCode, channelName) {
    if (!channelCode && !channelName) return;
    var finishTune = function (found) {
      if (!found) return;
      if (!isMobileMode()) closeInlineAgenda();
      else {
        var liveMain = d.querySelector("#screen-home .live-main");
        if (liveMain) {
          liveMain.classList.remove("has-inline-agenda");
          var pcAg = liveMain.querySelector(".xe-inline-agenda");
          if (pcAg && pcAg.parentNode) pcAg.parentNode.removeChild(pcAg);
        }
      }
      if (typeof w.__xeTuneLiveChannel === "function" && d.getElementById("screen-home") && d.getElementById("screen-home").classList.contains("is-active") && !isFullscreenPlayerActive()) {
        w.__xeTuneLiveChannel(found);
        return;
      }
      w.__xuperCurrentLiveChannel = found;
      activeChannel = found;
      activeSources = gatherBestSourcesForChannel(found);
      activeSourceIndex = 0;
      openPlayerScreenIfNeeded(found);
      ensureTouchBarButton();
      selectSource(0);
    };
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
        ev.preventDefault();
        ev.stopPropagation();
        if (drawerEl) drawerEl.classList.remove("is-open");
        var homeScreen = d.getElementById("screen-home");
        if (homeScreen && homeScreen.classList.contains("is-active") && !isFullscreenPlayerActive()) {
          if (pill.parentNode) {
            var siblings = pill.parentNode.querySelectorAll(".live-cat-pill, .mlp-cat-btn");
            for (var i = 0; i < siblings.length; i++) siblings[i].classList.remove("is-selected");
          }
          pill.classList.add("is-selected");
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
    toggle: toggleDrawer,
    openFromMiniPlayer: openFromMiniPlayer,
    openInlineAgenda: openInlineAgenda,
    closeInlineAgenda: closeInlineAgenda,
    isInlineAgendaOpen: function () { return inlineAgendaOpen; },
    openAgenda: openAgendaOverlay,
    playChannelByCode: playChannelByCode
  };

  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", w.XePlayerSources.init);
  else w.XePlayerSources.init();
})(window, document);
