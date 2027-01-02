/*
 * xe-embed-netlify.js — Modo Netlify (iframe) para fuentes HTML.
 *
 * Mantiene tus APIs actuales (/live/channels, /live/resolve en tu Worker
 * xuper-webapp.cheito55.workers.dev, /stream para HLS/DASH) y agrega el
 * método de canalesonline.netlify.app SOLO para fuentes tipo página HTML:
 *
 *   - Si /live/resolve devuelve kind:"embed"|"page" con embedUrl (o una
 *     fuente cuya URL termina en .html/.php), se muestra en un <iframe>
 *     dentro de .player-frame, como hace el sitio de Netlify.
 *   - Las fuentes HLS/DASH siguen por el reproductor nativo (HLS.js/Shaka/
 *     ExoPlayer bridge) sin cambios.
 *
 * Contrato con el Worker (ver worker/README-netlify-embed.md):
 *   GET /live/resolve?code=X ->
 *     { ok:true, kind:"embed", isHls:false, isDash:false,
 *       embedUrl:"https://.../servidores/player.html?..." ,
 *       frameBlocked:false, sources:[{kind:"embed", embedUrl:..., url:...}] }
 *
 * Si el origen manda X-Frame-Options / frame-ancestors que bloquean el
 * iframe, el controller ya marca frameBlocked y pasa a la siguiente fuente;
 * este módulo respeta ese flag y muestra el aviso correspondiente.
 *
 * Sin dependencias. No toca archivos minificados: se engancha observando
 * la respuesta de /live/resolve vía XePlayerSources si existe, y como
 * fallback exponiendo window.XeEmbedNetlify.play(res, channel).
 */
(function (w) {
  "use strict";

  var RELAY = "https://xuper-webapp.cheito55.workers.dev";
  var frame = null;
  var currentUrl = "";

  function stage() {
    return w.document && w.document.querySelector
      ? w.document.querySelector(".player-frame") || w.document.getElementById("player-stage")
      : null;
  }
  function videoEl() {
    return w.document && w.document.getElementById ? w.document.getElementById("player-video") : null;
  }
  function statusEl() {
    return w.document && w.document.getElementById ? w.document.getElementById("player-status") : null;
  }

  function isHtmlPage(url) {
    return /\.html?(?:$|[?#])/i.test(String(url || "")) || /\.php(?:$|[?#])/i.test(String(url || ""));
  }

  // Misma regla que xeShouldShowEmbedFrame() en xe-controller.js.
  function shouldShowEmbed(res) {
    if (!res) return false;
    if (res.isYoutube) return true;
    var k = String(res.kind || "").toLowerCase();
    if ((k === "embed" || k === "page") && !res.isHls && !res.isDash) return true;
    if (res.embedUrl && !res.isHls && !res.isDash) return true;
    // Fallback Netlify: URL de página aunque el worker no haya puesto kind.
    var cand = res.embedUrl || res.proxyPath || res.url || res.directUrl || "";
    return isHtmlPage(cand) && !res.isHls && !res.isDash;
  }

  function pickEmbedUrl(res) {
    if (!res) return "";
    if (res.embedUrl) return res.embedUrl;
    if (Array.isArray(res.sources)) {
      for (var i = 0; i < res.sources.length; i++) {
        var s = res.sources[i] || {};
        var u = s.embedUrl || s.url || s.proxyPath || "";
        if (u && (String(s.kind || "").toLowerCase() === "embed" || isHtmlPage(u))) return u;
      }
    }
    return res.proxyPath || res.url || res.directUrl || "";
  }

  function ensureFrame() {
    var host = stage();
    if (!host || !w.document) return null;
    if (frame && frame.parentNode === host) return frame;
    frame = w.document.createElement("iframe");
    frame.className = "xe-netlify-embed";
    frame.setAttribute("allow", "autoplay; fullscreen; encrypted-media; picture-in-picture");
    frame.setAttribute("allowfullscreen", "");
    frame.setAttribute("referrerpolicy", "origin-when-cross-origin");
    frame.style.cssText =
      "position:absolute;inset:0;width:100%;height:100%;border:0;background:#000;z-index:4;display:none;";
    host.appendChild(frame);
    return frame;
  }

  function hideNativeVideo() {
    var v = videoEl();
    if (!v) return;
    try { v.pause && v.pause(); } catch (_) {}
    try { v.removeAttribute("src"); v.load && v.load(); } catch (_) {}
    v.style.display = "none";
  }
  function showNativeVideo() {
    var v = videoEl();
    if (v) v.style.display = "";
  }

  function play(res) {
    var url = pickEmbedUrl(res);
    if (!url || !shouldShowEmbed(res)) return false;

    if (res.frameBlocked) {
      stop();
      var st = statusEl();
      if (st) st.textContent = "Esta señal no permite reproducción en iframe (X-Frame-Options). Probá otra fuente.";
      return false;
    }

    var f = ensureFrame();
    if (!f) return false;
    hideNativeVideo();
    if (currentUrl !== url) {
      f.src = url;
      currentUrl = url;
    }
    f.style.display = "block";
    var st2 = statusEl();
    if (st2) st2.textContent = "";
    return true;
  }

  function stop() {
    if (frame) {
      try { frame.removeAttribute("src"); } catch (_) {}
      frame.style.display = "none";
    }
    currentUrl = "";
    showNativeVideo();
  }

  // Enganche no invasivo: si el controller expone updateFromResolved,
  // lo envolvemos para intentar primero el iframe Netlify en fuentes HTML.
  // Si devuelve false (HLS/DASH), el flujo nativo sigue intacto.
  function hook() {
    var ps = w.XePlayerSources;
    if (!ps || typeof ps.updateFromResolved !== "function" || ps.__netlifyHooked) return;
    var orig = ps.updateFromResolved;
    ps.updateFromResolved = function (ch, res) {
      try {
        if (res && shouldShowEmbed(res) && play(res)) {
          if (ch) { ch.__xeEmbedShown = true; }
          return;
        }
      } catch (_) {}
      return orig.apply(ps, arguments);
    };
    ps.__netlifyHooked = true;
  }

  if (w.document && w.document.addEventListener) {
    w.document.addEventListener("DOMContentLoaded", hook);
  }
  // El controller carga después de este módulo en algunos ordenes: reintentar.
  var tries = 0;
  var iv = w.setInterval && w.setInterval(function () {
    hook();
    if ((w.XePlayerSources && w.XePlayerSources.__netlifyHooked) || ++tries > 20) {
      if (iv) w.clearInterval(iv);
    }
  }, 500);

  w.XeEmbedNetlify = {
    play: play,
    stop: stop,
    shouldShowEmbed: shouldShowEmbed,
    pickEmbedUrl: pickEmbedUrl,
    relay: RELAY,
  };
})(window);
