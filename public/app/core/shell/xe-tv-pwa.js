(function () {
  'use strict';
  var ua = (navigator.userAgent || '') + ' ' + (navigator.platform || '');
  var tvUa = /(Android TV|GoogleTV|BRAVIA|AFT[A-Z0-9]*|MiBOX|SMART-TV|SmartTV|Tizen|webOS|NetCast|HbbTV|Viera|VIDAA|Hisense)/i.test(ua);
  var androidTvLike = /Android/i.test(ua) && (navigator.maxTouchPoints || 0) === 0 && Math.max(screen.width || 0, screen.height || 0) >= 1100;
  if (tvUa || androidTvLike) {
    document.documentElement.classList.add('xe-tv-mode');
    document.documentElement.setAttribute('data-xe-input-mode', 'remote');
  }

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
