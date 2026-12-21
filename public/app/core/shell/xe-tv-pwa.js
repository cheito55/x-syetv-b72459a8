(function () {
  'use strict';
  var ua = (navigator.userAgent || '') + ' ' + (navigator.platform || '');
  var tvUa = /SMART-TV|SmartTV|Tizen|Maple|SmartHub|Web0S|webOS|NetCast|HbbTV|BRAVIA|SonyCEBrowser|SonyDTV|KDL-\d+|XBR-\d+|AFT[A-Z0-9]+|Fire\s?TV|FireTV|Google\s?TV|GoogleTV|Android\s?TV|AndroidTV|Chromecast|CrKey|Sabrina|Boreal|ADT-\d|VIDAA|Roku|AppleTV|PhilipsTV|NETTV|Opera TV|OMI\/|TV Safari|MIBOX|Mi\s?Box|Mi\s?TV|MiTV|Mi\s?Stick|MiStick|TV\s?Stick|TVStick|Aquaman|MDZ-\d+|TV\s?Box|TVBox|OTT\s?Box|SHIELD|Nexus Player|Leanback|WhaleTV|Vewd|Hisense|Skyworth|Changhong|MECOOL|Homatics|Beelink|Ugoos|Tanix|Zidoo|Minix|Vontar|X96\w*|H96\w*|HK1\w*|MXQ\w*|MX10\w*|TX[369]\w*|T95\w*|Onn[\s_-]*(?:4K|FHD|HD|TV|Box|Stick)|Realme.*(?:TV|Stick)|BrowseHere|Odin|Zeus|TV\s?Bro|TVBro|PuffinTV|JioPagesTV|Viera|\bTV\b/i.test(ua);
  function syncTvPwaMode() {
    var w = window.innerWidth || screen.width || 0;
    var h = window.innerHeight || screen.height || 0;
    var landscape = w > h;
    var noTouch = navigator.maxTouchPoints === 0;
    var androidTvLike = (/Android/i.test(ua) || (/SamsungBrowser/i.test(ua) && /Linux/i.test(ua))) && noTouch && landscape;
    var bridgeTv = false;
    try {
      bridgeTv = typeof window.__xeDetectDeviceKind === 'function' &&
        window.__xeDetectDeviceKind(w, h) === 'tv';
    } catch (_) {}
    var isTv = !!(tvUa || androidTvLike || bridgeTv);
    document.documentElement.classList.toggle('xe-tv-mode', isTv);
    if (isTv) {
      document.documentElement.setAttribute('data-xe-input-mode', 'remote');
    } else {
      document.documentElement.removeAttribute('data-xe-input-mode');
    }
  }
  syncTvPwaMode();
  window.addEventListener('xe-layout-mode', syncTvPwaMode);
  // Register only within /app/. The worker never intercepts portal/API or media requests.
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./service-worker.js', { scope: './' })
        .then(function (registration) {
          window.__xuperPwaRegistration = registration;
        })
        .catch(function (error) {
          console.warn('[X-SyeTV PWA] No se pudo registrar el Service Worker:', error);
        });
    }, { once: true });
  }
})();
