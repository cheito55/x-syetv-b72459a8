/* X-SyeTV PWA service worker. Deliberately does not cache API, streams, credentials or media. */
const CACHE_NAME = 'x-syetv-shell-v2';
const scopeUrl = self.registration.scope;
const shellUrl = new URL('index.html', scopeUrl).toString();

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    try { await cache.add(shellUrl); } catch (_) { /* online install can still complete */ }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('x-syetv-shell-') && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

// Network-first only for app navigation. All API, HLS, MP4 and other requests pass through untouched.
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.mode !== 'navigate') return;
  const url = new URL(request.url);
  const scope = new URL(scopeUrl);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  event.respondWith((async () => {
    try {
      const response = await fetch(request);
      if (response && response.ok) {
        const cache = await caches.open(CACHE_NAME);
        cache.put(shellUrl, response.clone()).catch(() => {});
      }
      return response;
    } catch (_) {
      const cached = await caches.match(shellUrl);
      if (cached) return cached;
      return new Response('X-SyeTV no está disponible sin conexión.', {status: 503, headers: {'Content-Type':'text/plain; charset=utf-8'}});
    }
  })());
});
