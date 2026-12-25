// Painter registry and sprite cache.
// A painter is (ctx, s, o) => void. It draws centred on (0,0) inside a box of side s.
// o: { seed, rnd, d (doneness 0 raw / 1 perfect / 2 burnt), level (0..1 fill), amount (0..1), ...extra }
import { makeCanvas, rng, hash, col } from './paint.js';

const painters = new Map();
const meta = new Map();
const cache = new Map(); // least recently used first
let bytes = 0;
// An iPad has a few hundred MB for all canvases together, and shows blank ones beyond that.
const MAX_BYTES = 120e6;

// Bitmap pixels per logical pixel. The app sets it to what the screen can show (js/app/stage.js).
let density = Math.min(2, globalThis.devicePixelRatio || 1);
export const spriteDensity = () => density;
export function setSpriteDensity(k) { density = k; }

// info: { group, cook: true if the painter reacts to o.d, level: true if it reacts to o.level }
export function register(id, fn, info = {}) {
  painters.set(id, fn);
  meta.set(id, { group: 'misc', ...info });
}

export const has = (id) => painters.has(id);
export const ids = () => [...painters.keys()];
export const info = (id) => meta.get(id);

function options(id, o) {
  const seed = o.seed ?? hash(id);
  return { d: 1, level: 1, amount: 1, ...o, seed, rnd: rng(seed) };
}

// Paint straight onto ctx at (x,y). Use for one-off or animated drawing.
export function paint(ctx, id, x, y, s, o = {}) {
  ctx.save();
  ctx.translate(x, y);
  if (o.rot) ctx.rotate(o.rot);
  const fn = painters.get(id);
  if (fn) fn(ctx, s, options(id, o));
  else placeholder(ctx, s, id);
  ctx.restore();
}

// Cached picture of a painter. Returned canvas is square, side = s * pad * density; draw it with drawSprite().
// Doneness and level are snapped to steps so the cache stays small.
export function sprite(id, s, o = {}, pad = 1.4) {
  const d = o.d == null ? 1 : Math.round(o.d * 8) / 8;
  const level = o.level == null ? 1 : Math.round(o.level * 10) / 10;
  const amount = o.amount == null ? 1 : Math.round(o.amount * 6) / 6;
  // Every other option (liquid, foam, ice, variant, seed...) is part of the key; rot is applied by drawSprite.
  const extra = JSON.stringify(o, (k, v) => (k === 'rnd' || k === 'rot' || k === 'alpha' || k === 'd' || k === 'level' || k === 'amount' ? undefined : typeof v === 'number' ? Math.round(v * 10) / 10 : v));
  const key = `${id}|${Math.round(s)}|${d}|${level}|${amount}|${extra}|${pad}|${density}`;
  let c = cache.get(key);
  if (c) cache.delete(key); // put back below, as the latest used
  else {
    const side = s * pad * density;
    c = makeCanvas(side, side);
    const g = c.getContext('2d');
    g.scale(density, density);
    paint(g, id, (s * pad) / 2, (s * pad) / 2, s, { ...o, d, level, amount, rot: 0 });
    c.logical = s * pad;
    bytes += c.width * c.height * 4;
    for (const [k, old] of cache) {
      if (bytes <= MAX_BYTES) break;
      cache.delete(k);
      bytes -= old.width * old.height * 4;
      old.width = 0; // Safari frees the memory now, not at some later garbage collection
    }
  }
  cache.set(key, c);
  return c;
}

export function drawSprite(ctx, id, x, y, s, o = {}, pad = 1.4) {
  const c = sprite(id, s, o, pad);
  ctx.save();
  ctx.translate(x, y);
  if (o.rot) ctx.rotate(o.rot);
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.drawImage(c, -c.logical / 2, -c.logical / 2, c.logical, c.logical);
  ctx.restore();
}

/** Free the cached pictures of one painter whose options contain `text`. */
export function forgetSprites(id, text) {
  for (const [k, c] of cache) {
    if (!k.startsWith(`${id}|`) || !k.includes(text)) continue;
    cache.delete(k);
    bytes -= c.width * c.height * 4;
    c.width = 0;
  }
}

export function clearSprites() {
  cache.clear();
  bytes = 0;
}

// Shown when a painter is missing, so the game still runs and the gap is obvious.
function placeholder(ctx, s, id) {
  ctx.fillStyle = col([200, 60, 160], 0.85);
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `600 ${Math.max(9, s * 0.11)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(id, 0, 0, s * 0.75);
}
