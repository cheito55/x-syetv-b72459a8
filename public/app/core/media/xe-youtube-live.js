/* ============================================================================
   X-SyEtv · Canales en vivo que salen de YouTube (iframe)
   - Un canal con `embedUrl` no se reproduce con el reproductor de video de la app:
     se muestra el visor incrustado de YouTube dentro del mismo marco (mini y maximizado).
   - El HLS y los demás canales no cambian en nada.
   ES5 a propósito: debe correr en Chromium 69 (Samsung Tizen 5.5) y TVs viejas.
   ============================================================================ */
(function (w, d) {
  "use strict";

  var CLASS = "xe-yt-frame";
  var YT_ORIGINS = ["https://www.youtube.com", "https://www.youtube-nocookie.com"];
  var boundMsg = false;
  var ytListenId = 0;
  var activeHost = null;
  var activeCh = null;
  var activeOnRefresh = null;
  var lastRefreshByKey = {};
  var refreshCountByKey = {};

  function isTv() {
    try { return d.documentElement.classList.contains("xe-device-tv"); } catch (e) { return false; }
  }

  function isYoutubeUrl(url) {
    return /(?:youtube\.com|youtube-nocookie\.com|youtu\.be)\//i.test(String(url || ""));
  }

  function needsUnsandboxedFrame(url) {
    return /(?:tvf90\.com|tv-90\.com|msvhub\.sbs|pinkfruti\.sbs|bestleague\.day|mdstrm\.com|streamtp|pelisjuanita\.com)/i.test(String(url || ""));
  }

  function triggerRefresh(reason) {
    if (!activeHost || !activeCh) return;
    var key = String((activeCh.channelCode || activeCh.embedUrl || activeCh.name || "yt"));
    var now = Date.now();
    if (lastRefreshByKey[key] && (now - lastRefreshByKey[key]) < 12000) return;
    /* máximo 3 renovaciones por canal cada 5 min: evita bucles si la señal sigue caída */
    var rc = refreshCountByKey[key];
    if (!rc || (now - rc.ts) > 300000) rc = refreshCountByKey[key] = { ts: now, n: 0 };
    if (rc.n >= 3) return;
    rc.n++;
    lastRefreshByKey[key] = now;
    try {
      if (typeof activeOnRefresh === "function") activeOnRefresh(activeCh, activeHost, reason);
      else if (typeof w.__xeOnYouTubeSignalEnd === "function") w.__xeOnYouTubeSignalEnd(activeCh, activeHost, reason);
    } catch (_) {}
  }

  function onYtMessage(ev) {
    if (!ev || YT_ORIGINS.indexOf(ev.origin) === -1 || !activeHost) return;
    var msg = ev.data;
    if (typeof msg === "string") {
      try { msg = JSON.parse(msg); } catch (e) { return; }
    }
    if (!msg || typeof msg !== "object") return;
    var infoState = (msg.info && typeof msg.info === "object") ? msg.info.playerState : msg.info;
    var ended = (msg.event === "onStateChange" && (infoState === 0 || infoState === "0"));
    var errored = (msg.event === "onError");
    /* 100/101/150: vídeo no disponible o sin permiso de incrustación; renovar no lo arregla */
    var fatalEmbed = errored && (infoState === 100 || infoState === 101 || infoState === 150 || infoState === "100" || infoState === "101" || infoState === "150");
    if (ended || (errored && !fatalEmbed)) {
      triggerRefresh(errored ? ("yt-error:" + String(infoState || "")) : "yt-ended");
    }
  }

  function bindMessageListener() {
    if (boundMsg || !w.addEventListener) return;
    boundMsg = true;
    w.addEventListener("message", onYtMessage, false);
  }

  function embedSrc(ch) {
    var url = String((ch && ch.embedUrl) || "");
    if (!url) return "";
    if (url.indexOf("//") === 0) url = "https:" + url;
    url = url.replace(/^http:\/\/((?:www\.)?pelisjuanita\.com\/)/i, "https://$1");
    /* Solo YouTube entiende controls/enablejsapi/origin; otros visores incrustados (Agenda Deportiva) van tal cual. */
    if (!isYoutubeUrl(url)) return url;
    /* En TV no hay puntero: se ocultan los controles de YouTube (se maneja con el mando de la app). */
    var ctrl = "controls=" + (isTv() ? "0" : "1");
    if (!/[?&]controls=/.test(url)) {
      url += (url.indexOf("?") === -1 ? "?" : "&") + ctrl;
    } else {
      url = url.replace(/([?&])controls=\d+/i, "$1" + ctrl);
    }
    if (!/[?&]enablejsapi=/.test(url)) {
      url += "&enablejsapi=1";
    }
    try {
      if (w.location && /^https?:/i.test(String(w.location.origin || "")) && !/[?&]origin=/.test(url)) {
        url += "&origin=" + encodeURIComponent(String(w.location.origin));
      }
    } catch (_) {}
    return url;
  }

  function find(host) {
    if (!host || !host.querySelector) return null;
    return host.querySelector("iframe." + CLASS);
  }


  function syncFrameBounds(frame, videoEl) {
    if (!frame || !videoEl || !videoEl.parentNode) return;
    try {
      var cs = w.getComputedStyle ? w.getComputedStyle(videoEl) : null;
      if (cs && cs.position && cs.position !== "static") {
        var props = ["position", "top", "right", "bottom", "left", "width", "height", "zIndex", "margin", "transform"];
        for (var i = 0; i < props.length; i++) { var prop = props[i]; if (cs[prop] && cs[prop] !== "auto") frame.style[prop] = cs[prop]; }
      } else {
        frame.style.position = "absolute"; frame.style.top = "0"; frame.style.right = "0"; frame.style.bottom = "0"; frame.style.left = "0";
        frame.style.width = "100%"; frame.style.height = "100%";
      }
      frame.style.border = "0"; frame.style.display = "block"; frame.style.maxWidth = "none"; frame.style.maxHeight = "none";
    } catch (_) { frame.style.position = "absolute"; frame.style.inset = "0"; frame.style.width = "100%"; frame.style.height = "100%"; frame.style.border = "0"; }
  }
  function syncAllFrameBounds() {
    var frames = d.querySelectorAll("iframe." + CLASS);
    for (var i = 0; i < frames.length; i++) syncFrameBounds(frames[i], frames[i]._xeAfterVideo);
  }
  if (w.addEventListener) w.addEventListener("resize", syncAllFrameBounds, false);

  /* Muestra el canal de YouTube dentro de `host`, justo después de `after` (el <video> de la app). */
  function show(host, after, ch, opts) {
    if (!host) return false;
    var src = embedSrc(ch);
    if (!src) return false;
    var isYt = isYoutubeUrl(src);
    var forceReload = !!((opts && opts.forceReload) || (ch && ch._forceReload));
    if (ch && ch._forceReload) {
      try { delete ch._forceReload; } catch (_) { ch._forceReload = false; }
    }
    var fr = find(host);
    activeHost = host;
    activeCh = ch || null;
    activeOnRefresh = (opts && typeof opts.onNeedRefresh === "function") ? opts.onNeedRefresh : null;
    if (isYt) bindMessageListener();
    if (fr && !forceReload && fr.getAttribute("data-src") === src) { fr._xeAfterVideo = after || fr._xeAfterVideo || null; syncFrameBounds(fr, fr._xeAfterVideo); fr.style.display = ""; return true; }
    if (fr && fr.parentNode) fr.parentNode.removeChild(fr);
    fr = d.createElement("iframe");
    fr.className = CLASS + (isYt ? "" : " xe-agenda-frame");
    fr.setAttribute("data-src", src);
    fr.setAttribute("title", String((ch && ch.name) || (isYt ? "YouTube" : "En vivo")));
    fr.setAttribute("allow", "autoplay; encrypted-media; picture-in-picture; fullscreen");
    fr.setAttribute("allowfullscreen", "");
    fr.setAttribute("tabindex", "-1");
    fr.setAttribute("frameborder", "0");
    if (!isYt && !needsUnsandboxedFrame(src)) {
      /* Bloquea pop-ups/pop-unders publicitarios en embeds externos sin romper reproductores anti-sandbox. */
      fr.setAttribute("sandbox", "allow-scripts allow-same-origin allow-forms allow-presentation");
    }
    /* la página usa referrer "no-referrer"; YouTube y embeds externos exigen referer */
    fr.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
    fr._xeAfterVideo = after || null;
    syncFrameBounds(fr, fr._xeAfterVideo);
    if (isYt) {
      var listenId = ++ytListenId;
      fr.onload = function () {
        try {
          if (!fr.contentWindow) return;
          var ytTarget = /youtube-nocookie\.com/i.test(src) ? "https://www.youtube-nocookie.com" : "https://www.youtube.com";
          fr.contentWindow.postMessage(JSON.stringify({ event: "listening", id: listenId, channel: "widget" }), ytTarget);
          fr.contentWindow.postMessage(JSON.stringify({ event: "command", func: "addEventListener", args: ["onStateChange"], id: listenId }), ytTarget);
          fr.contentWindow.postMessage(JSON.stringify({ event: "command", func: "addEventListener", args: ["onError"], id: listenId }), ytTarget);
        } catch (e) {}
      };
    }
    fr.src = src;
    if (after && after.parentNode === host) host.insertBefore(fr, after.nextSibling);
    else host.appendChild(fr);
    return true;
  }

  function hide(host) {
    if (host === activeHost) {
      activeHost = null;
      activeCh = null;
      activeOnRefresh = null;
    }
    var fr = find(host);
    if (!fr) return;
    try { fr.src = "about:blank"; } catch (e) {}
    if (fr.parentNode) fr.parentNode.removeChild(fr);
  }

  w.XeYouTube = {
    isEmbed: function (ch) { return !!(ch && ch.embedUrl); },
    show: show,
    hide: hide
  };
})(window, document);
