const CACHE = 'warung-rush-2-v2';
// precache:start (written by tools/precache.mjs)
const ASSETS = [
  './',
  'index.html',
  'manifest.json',
  'css/base.css',
  'css/kitchen.css',
  'css/screens.css',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'js/app/router.js',
  'js/app/save.js',
  'js/app/stage.js',
  'js/art/compose.js',
  'js/art/fx.js',
  'js/art/paint.js',
  'js/art/painters/appliances.js',
  'js/art/painters/cooked_a.js',
  'js/art/painters/cooked_b.js',
  'js/art/painters/exemplars.js',
  'js/art/painters/index.js',
  'js/art/painters/props.js',
  'js/art/painters/surfaces.js',
  'js/art/painters/trays_a.js',
  'js/art/painters/trays_b.js',
  'js/art/painters/trays_c.js',
  'js/art/painters/vessels.js',
  'js/art/registry.js',
  'js/audio/audio.js',
  'js/core/bot.js',
  'js/core/grading.js',
  'js/core/progress.js',
  'js/core/recipe.js',
  'js/core/rng.js',
  'js/core/service.js',
  'js/data/appliances.js',
  'js/data/batches.js',
  'js/data/customers.js',
  'js/data/days.js',
  'js/data/dishes.js',
  'js/data/index.js',
  'js/data/ingredients.js',
  'js/data/techniques.js',
  'js/data/upgrades.js',
  'js/data/venues.js',
  'js/main.js',
  'js/ui/kitchen/board.js',
  'js/ui/kitchen/cards.js',
  'js/ui/kitchen/coach.js',
  'js/ui/kitchen/hud.js',
  'js/ui/kitchen/input.js',
  'js/ui/kitchen/scene.js',
  'js/ui/kitchen/tickets.js',
  'js/ui/kitchen/tools.js',
  'js/ui/kitchen/trays.js',
  'js/ui/kitchen/warm.js',
  'js/ui/kitchen/wells.js',
  'js/ui/meta/kit.js',
  'js/ui/meta/peninsula.js',
  'js/ui/screens/briefing.js',
  'js/ui/screens/kitchen.js',
  'js/ui/screens/map.js',
  'js/ui/screens/receipt.js',
  'js/ui/screens/recipes.js',
  'js/ui/screens/settings.js',
  'js/ui/screens/shop.js',
  'js/ui/screens/title.js',
  'js/ui/widgets.js',
];
// precache:end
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
