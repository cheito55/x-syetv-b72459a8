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
      ".xe-agenda-top{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(255,255,255,0.12);padding-bottom:12px;margin-bottom:14px;}",
      ".xe-agenda-title{font-size:22px;font-weight:700;color:#ffffff;}",
      ".xe-agenda-title b{color:#f5a623;}",
      ".xe-agenda-list{flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:8px;}",
      ".xe-agenda-row{background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.08);border-radius:8px;padding:12px 14px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;}",
      ".xe-agenda-ch-btn{background:linear-gradient(135deg,#0ea5e9 0%,#2563eb 100%);color:#ffffff;border:none;border-radius:6px;padding:7px 12px;font-size:12px;font-weight:700;cursor:pointer;}",
      ".xe-agenda-ch-btn:hover,.xe-agenda-ch-btn:focus{filter:brightness(1.12);outline:none;}"
    ].join("");
    d.head.appendChild(style);
  }

  function normNameKey(name) {
    var s = String(name || "");
    if (s.normalize) s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return s.toLowerCase().replace(/\([^)]*\)|\[[^\]]*\]/g, "").replace(/\b(hd|fhd|uhd|4k|sd|tv)\b/g, " ").replace(/[^a-z0-9+]+/g, "");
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
      toggleDrawer();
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
    if (merged.length >= activeSources.length) activeSources = merged;
    var btn = d.getElementById("ptb-btn-sources");
    if (btn) btn.textContent = activeSources.length > 1 ? ("Fuentes (" + activeSources.length + ")") : "Fuentes";
    if (drawerEl && drawerEl.classList.contains("is-open")) renderDrawer();
    scheduleDecorateCountryBadges();
  }

  function toggleDrawer() {
    var el = ensureDrawer();
    refreshActiveChannel();
    renderDrawer();
    el.classList.toggle("is-open");
  }

  function applyResolvedPlayback(res) {
    if (!res) return;
    var playUrl = res.proxyPath || res.url || "";
    if (!playUrl) return;
    if (res.isYoutube && w.XeYouTube && typeof w.XeYouTube.show === "function") {
      w.XeYouTube.show(d.getElementById("screen-player"), d.getElementById("player-video"), res);
    } else if (typeof w.pn === "function") {
      w.pn(playUrl);
    } else {
      var v = d.getElementById("player-video");
      if (v) { v.src = playUrl; v.play && v.play(); }
    }
  }

  function selectSource(idx) {
    if (!activeChannel) return;
    activeSourceIndex = idx;
    var chosen = activeSources[idx] || null;
    renderDrawer();
    scheduleDecorateCountryBadges();
    if (chosen && !chosen.isXuperPortal && (chosen.embedUrl || chosen.url)) {
      applyResolvedPlayback({
        url: chosen.url || chosen.embedUrl,
        proxyPath: chosen.url || chosen.embedUrl,
        embedUrl: chosen.embedUrl || "",
        isYoutube: chosen.kind === "youtube" || Boolean(chosen.embedUrl),
        referer: chosen.referer || "",
        origin: chosen.origin || "",
        userAgent: chosen.userAgent || ""
      });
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
          applyResolvedPlayback(res);
          if (drawerEl) drawerEl.classList.remove("is-open");
        }
      });
    } else if (w.XeArgentinaLive && typeof w.XeArgentinaLive.resolve === "function") {
      w.XeArgentinaLive.resolve(activeChannel.channelCode, function (err, res) {
        if (err || !res) return;
        if (Array.isArray(res.sources) && res.sources.length) activeSources = res.sources;
        renderDrawer();
        applyResolvedPlayback(res);
        if (drawerEl) drawerEl.classList.remove("is-open");
      }, true, idx);
    }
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

    if (!w.XeArgentinaLive || typeof w.XeArgentinaLive.loadSportsEvents !== "function") return;
    w.XeArgentinaLive.loadSportsEvents(function (err, events) {
      var box = d.getElementById("xe-agenda-list");
      if (!box) return;
      if (err || !events || !events.length) {
        box.innerHTML = '<div style="color:#94a3b8;padding:20px;">No hay eventos disponibles ahora.</div>';
        return;
      }
      var html = "";
      for (var i = 0; i < events.length; i++) {
        var ev = events[i];
        html += '<div class="xe-agenda-row"><div><div style="font-size:12px;color:#38bdf8;">' + String(ev.time || "") + ' · ' + String(ev.sport || "") + ' · ' + String(ev.competition || "") + '</div><div style="font-size:15px;font-weight:700;margin-top:2px;">' + String(ev.title || "").replace(/</g, "&lt;") + '</div></div><div style="display:flex;gap:6px;flex-wrap:wrap;">';
        var chs = Array.isArray(ev.channels) ? ev.channels : [];
        for (var j = 0; j < chs.length; j++) {
          var c = chs[j];
          if (c.playable && c.matchedChannelCode) {
            html += '<button type="button" class="xe-agenda-ch-btn" data-ch-code="' + String(c.matchedChannelCode) + '">▶ ' + String(c.matchedChannelName || c.rawName).replace(/</g, "&lt;") + '</button>';
          } else {
            html += '<span style="font-size:12px;color:#94a3b8;padding:6px 8px;">' + String(c.rawName).replace(/</g, "&lt;") + '</span>';
          }
        }
        html += '</div></div>';
      }
      box.innerHTML = html;
      var playBtns = box.querySelectorAll("[data-ch-code]");
      for (var k = 0; k < playBtns.length; k++) {
        (function (pb) {
          pb.onclick = function () {
            var code = pb.getAttribute("data-ch-code");
            agendaOverlayEl.classList.remove("is-open");
            playChannelByCode(code);
          };
        })(playBtns[k]);
      }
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

  function playChannelByCode(channelCode) {
    if (!w.XeArgentinaLive || !channelCode) return;
    w.XeArgentinaLive.loadAll(function (list) {
      var found = null;
      for (var i = 0; i < list.length; i++) {
        if (list[i].channelCode === channelCode) { found = list[i]; break; }
      }
      if (!found) return;
      w.__xuperCurrentLiveChannel = found;
      activeChannel = found;
      activeSources = gatherBestSourcesForChannel(found);
      activeSourceIndex = 0;
      openPlayerScreenIfNeeded(found);
      ensureTouchBarButton();
      selectSource(0);
    });
  }

  function hookCategoryAgendaClicks() {
    d.addEventListener("click", function (ev) {
      var t = ev && ev.target;
      if (!t || !t.closest) return;
      var pill = t.closest(".pc-cat-pill, .live-cat-pill, .mlp-cat-pill");
      if (pill && /agenda deportiva/i.test(pill.textContent || "")) {
        ev.preventDefault();
        ev.stopPropagation();
        openAgendaOverlay();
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
    selectSource: selectSource,
    toggle: toggleDrawer,
    openAgenda: openAgendaOverlay,
    playChannelByCode: playChannelByCode
  };

  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", w.XePlayerSources.init);
  else w.XePlayerSources.init();
})(window, document);
