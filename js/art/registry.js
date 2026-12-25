// Painter registry and sprite cache.
// A painter is (ctx, s, o) => void. It draws centred on (0,0) inside a box of side s.
// o: { seed, rnd, d (doneness 0 raw / 1 perfect / 2 burnt), level (0..1 fill), amount (0..1), ...extra }
import { makeCanvas, rng, hash, col } from './paint.js';

const painters = new Map();
const meta = new Map();
const cache = new Map();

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

// Cached picture of a painter. Returned canvas is square, side = s * pad * dpr; draw it with drawSprite().
// Doneness and level are snapped to steps so the cache stays small.
export function sprite(id, s, o = {}, pad = 1.4) {
  const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
  const d = o.d == null ? 1 : Math.round(o.d * 8) / 8;
  const level = o.level == null ? 1 : Math.round(o.level * 10) / 10;
  const amount = o.amount == null ? 1 : Math.round(o.amount * 6) / 6;
  const key = `${id}|${Math.round(s)}|${d}|${level}|${amount}|${o.seed ?? ''}|${o.variant ?? ''}|${pad}|${dpr}`;
  let c = cache.get(key);
  if (!c) {
    const side = s * pad * dpr;
    c = makeCanvas(side, side);
    const g = c.getContext('2d');
    g.scale(dpr, dpr);
    paint(g, id, (s * pad) / 2, (s * pad) / 2, s, { ...o, d, level, amount });
    c.logical = s * pad;
    cache.set(key, c);
  }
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

export function clearSprites() {
  cache.clear();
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
