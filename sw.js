const CACHE = 'warung-rush-2-v13';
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
  'audio/bell.mp3',
  'audio/boil.mp3',
  'audio/chop.mp3',
  'audio/clank.mp3',
  'audio/coin.mp3',
  'audio/crowd.mp3',
  'audio/dishes.mp3',
  'audio/fry.mp3',
  'audio/grill.mp3',
  'audio/ignite.mp3',
  'audio/lid.mp3',
  'audio/paper.mp3',
  'audio/pour.mp3',
  'audio/printer.mp3',
  'audio/rain.mp3',
  'audio/sizzle.mp3',
  'audio/tear.mp3',
  'audio/till.mp3',
  'js/app/router.js',
  'js/app/save.js',
  'js/app/stage.js',
  'js/art/compose.js',
  'js/art/fx.js',
  'js/art/paint.js',
  'js/art/painters/appliances.js',
  'js/art/painters/badges.js',
  'js/art/painters/cooked_a.js',
  'js/art/painters/cooked_b.js',
  'js/art/painters/exemplars.js',
  'js/art/painters/hatch.js',
  'js/art/painters/index.js',
  'js/art/painters/more_a.js',
  'js/art/painters/more_b.js',
  'js/art/painters/people.js',
  'js/art/painters/props.js',
  'js/art/painters/surfaces.js',
  'js/art/painters/trays_a.js',
  'js/art/painters/trays_b.js',
  'js/art/painters/trays_c.js',
  'js/art/painters/vessels.js',
  'js/art/registry.js',
  'js/audio/audio.js',
  'js/core/bot.js',
  'js/core/daily.js',
  'js/core/grading.js',
  'js/core/loyalty.js',
  'js/core/mood.js',
  'js/core/progress.js',
  'js/core/recipe.js',
  'js/core/rng.js',
  'js/core/service.js',
  'js/core/trophies.js',
  'js/data/appliances.js',
  'js/data/batches.js',
  'js/data/customers.js',
  'js/data/days.js',
  'js/data/dishes.js',
  'js/data/index.js',
  'js/data/ingredients.js',
  'js/data/regulars.js',
  'js/data/techniques.js',
  'js/data/trophies.js',
  'js/data/upgrades.js',
  'js/data/venues.js',
  'js/main.js',
  'js/ui/kitchen/board.js',
  'js/ui/kitchen/cards.js',
  'js/ui/kitchen/coach.js',
  'js/ui/kitchen/crowd.js',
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
  'js/ui/screens/ending.js',
  'js/ui/screens/guide.js',
  'js/ui/screens/kitchen.js',
  'js/ui/screens/map.js',
  'js/ui/screens/receipt.js',
  'js/ui/screens/recipes.js',
  'js/ui/screens/regulars.js',
  'js/ui/screens/settings.js',
  'js/ui/screens/shop.js',
  'js/ui/screens/title.js',
  'js/ui/screens/trophies.js',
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

const WAIT = 4000; // a weak connection must not hold the game back longer than this
let cacheUntil = 0;

const inTime = (promise) => Promise.race([promise, new Promise((_, no) => setTimeout(() => no(new Error('Too slow')), WAIT))]);

// The cache holds one complete version, written by install only. Loaded files are never added to it:
// a load cut short halfway would leave a mix of two versions for the next offline start.
async function networkFirst(e) {
  const cached = async () => {
    const cache = await caches.open(CACHE);
    return await cache.match(e.request, { ignoreSearch: true }) ?? (e.request.mode === 'navigate' ? cache.match('./') : undefined);
  };
  if (Date.now() < cacheUntil) {
    const hit = await cached();
    if (hit) return hit;
  }
  // no-cache: ask the server every time, or the browser's own cache could mix old and new files.
  const net = fetch(e.request, { cache: 'no-cache' });
  try {
    const res = await inTime(net);
    if (res.ok) return res;
  } catch { /* offline or too slow */ }
  const hit = await cached();
  if (!hit) return net;
  cacheUntil = Date.now() + 15000; // the rest of this load comes from the cache as well: faster, and one version
  return hit;
}

async function cacheFirst(e, wait = inTime) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(e.request);
  if (hit) return hit;
  const net = fetch(e.request).then((res) => {
    if (res.ok) e.waitUntil(cache.put(e.request, res.clone()));
    return res;
  });
  e.waitUntil(net.catch(() => {})); // slow fonts still arrive for next time
  return wait(net);
}

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const own = url.origin === location.origin;
  if (FONT_HOSTS.includes(url.hostname) || (own && url.pathname.includes('/icons/'))) e.respondWith(cacheFirst(e));
  // no time limit: the game plays its synthesised sound until the recording arrives
  else if (own && url.pathname.endsWith('.mp3')) e.respondWith(cacheFirst(e, (net) => net));
  else if (own && (e.request.mode === 'navigate' || /\.(js|css|json)$/.test(url.pathname))) e.respondWith(networkFirst(e));
});
