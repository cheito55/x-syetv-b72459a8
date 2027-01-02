/* X-SyeTV PWA service worker. Deliberately does not cache API, streams, credentials or media. */
const CACHE_NAME = 'x-syetv-shell-v148';
const ASSET_CACHE = 'x-syetv-assets-v148';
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
    await Promise.all(
      keys
        .filter(key => (key.startsWith('x-syetv-shell-') && key !== CACHE_NAME) || (key.startsWith('x-syetv-assets-') && key !== ASSET_CACHE))
        .map(key => caches.delete(key))
    );
    await self.clients.claim();
  })());
});

function isVersionedShellAsset(url, scope) {
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return false;
  if (!url.searchParams.has('v')) return false;
  const rel = url.pathname.slice(scope.pathname.length);
  return /^(styles|core|lib|store|pwa-icons)\//.test(rel);
}

// Network-first for app navigation; cache-first only for ?v= versioned shell assets.
// All API, HLS, MP4, images and other requests pass through untouched.
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const scope = new URL(scopeUrl);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(shellUrl);
      const netFetch = fetch(request).then(response => {
        if (response && response.ok) {
          cache.put(shellUrl, response.clone()).catch(() => {});
        }
        return response;
      });
      if (!cached) {
        try {
          return await netFetch;
        } catch (_) {
          return new Response('X-SyeTV no está disponible sin conexión.', {status: 503, headers: {'Content-Type':'text/plain; charset=utf-8'}});
        }
      }
      event.waitUntil(netFetch.catch(() => {}));
      let timerId = null;
      try {
        const fast = await Promise.race([
          netFetch.catch(() => null),
          new Promise(resolve => { timerId = setTimeout(() => resolve(null), 900); })
        ]);
        if (timerId) clearTimeout(timerId);
        if (fast && fast.ok) return fast;
      } catch (_) {}
      if (timerId) clearTimeout(timerId);
      return cached;
    })());
    return;
  }

  if (isVersionedShellAsset(url, scope)) {
    event.respondWith((async () => {
      const cache = await caches.open(ASSET_CACHE);
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response && response.ok) {
        cache.put(request, response.clone()).catch(() => {});
      }
      return response;
    })());
  }
});
