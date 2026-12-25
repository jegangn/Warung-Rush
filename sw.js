const CACHE = 'warung-rush-2-v1';
const ASSETS = ['./', 'manifest.json', 'css/base.css', 'js/main.js', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.map((url) => new Request(url, { cache: 'reload' })))));
});

self.addEventListener('activate', (e) => {
  // Other sites on the same github.io origin share this cache storage: only remove our own old caches.
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('warung-rush') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function fromNetwork(e, options) {
  const res = await fetch(e.request, options);
  if (res.ok || res.type === 'opaque') {
    const copy = res.clone();
    e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy)));
  }
  return res;
}

async function networkFirst(e) {
  try {
    // no-cache: ask the server every time, or the browser's own cache could mix old and new files.
    return await fromNetwork(e, { cache: 'no-cache' });
  } catch (err) {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(e.request, { ignoreSearch: true })
      ?? (e.request.mode === 'navigate' ? await cache.match('./') : undefined);
    if (hit) return hit;
    throw err;
  }
}

async function cacheFirst(e) {
  const cache = await caches.open(CACHE);
  return await cache.match(e.request) ?? fromNetwork(e);
}

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const own = url.origin === location.origin;
  if (FONT_HOSTS.includes(url.hostname) || (own && url.pathname.includes('/icons/'))) e.respondWith(cacheFirst(e));
  else if (own && (e.request.mode === 'navigate' || /\.(js|css|json)$/.test(url.pathname))) e.respondWith(networkFirst(e));
});
