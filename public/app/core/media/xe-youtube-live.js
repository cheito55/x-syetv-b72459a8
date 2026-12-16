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

  function isTv() {
    try { return d.documentElement.classList.contains("xe-device-tv"); } catch (e) { return false; }
  }

  function embedSrc(ch) {
    var url = String((ch && ch.embedUrl) || "");
    if (!url) return "";
    /* Solo YouTube entiende controls/enablejsapi/origin; otros visores incrustados (Agenda Deportiva) van tal cual. */
    if (!/(?:youtube\.com|youtube-nocookie\.com|youtu\.be)\//i.test(url)) return url;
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

  /* Muestra el canal de YouTube dentro de `host`, justo después de `after` (el <video> de la app). */
  function show(host, after, ch) {
    if (!host) return false;
    var src = embedSrc(ch);
    if (!src) return false;
    var fr = find(host);
    if (fr && fr.getAttribute("data-src") === src) { fr.style.display = ""; return true; }
    if (fr && fr.parentNode) fr.parentNode.removeChild(fr);
    fr = d.createElement("iframe");
    fr.className = CLASS;
    fr.setAttribute("data-src", src);
    fr.setAttribute("title", String((ch && ch.name) || "YouTube"));
    fr.setAttribute("allow", "autoplay; encrypted-media; picture-in-picture; fullscreen");
    fr.setAttribute("allowfullscreen", "");
    fr.setAttribute("tabindex", "-1");
    fr.setAttribute("frameborder", "0");
    /* la página usa referrer "no-referrer"; YouTube exige un referer para incrustar */
    fr.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
    fr.src = src;
    if (after && after.parentNode === host) host.insertBefore(fr, after.nextSibling);
    else host.appendChild(fr);
    return true;
  }

  function hide(host) {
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
