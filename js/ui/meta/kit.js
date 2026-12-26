// Shared pieces of the menu screens: painted surfaces, pictures, tags, medals.
import { el, onTap, canvasEl, GLYPH } from '../widgets.js';
import { paint, drawSprite } from '../../art/registry.js';
import { makeCanvas, noiseTex, texture } from '../../art/paint.js';
import { dishIcon } from '../../art/compose.js';
import { setBackdrop } from '../../app/stage.js';
import '../../art/painters/index.js';

export const CATEGORY = { drink: 'Drinks', rice: 'Rice', noodle: 'Noodles', bread: 'Bread', grill: 'Grill', snack: 'Snacks', soup: 'Soup', dessert: 'Dessert' };

// Paper fibre and metal grain, made once and shared with the CSS as custom properties.
function noiseUrl(w, h, alpha) {
  const c = makeCanvas(w, h), g = c.getContext('2d'), px = g.createImageData(w, h);
  for (let i = 0; i < px.data.length; i += 4) {
    const v = Math.random();
    px.data.fill(v > 0.5 ? 255 : 40, i, i + 3);
    px.data[i + 3] = Math.random() * alpha;
  }
  g.putImageData(px, 0, 0);
  return `url(${c.toDataURL()})`;
}
document.documentElement.style.setProperty('--grain', noiseUrl(180, 180, 26));

/** Common start of every menu screen. */
export function begin(root, app) {
  root.classList.add('meta');
  app.audio.music(app.save.settings.music > 0);
}

export function nav(app, name, params) {
  app.audio.play('page');
  app.go(name, params);
}

/** A painted surface from the art registry; `extra(ctx)` draws more on top of it. */
export function surface(id, w = 1600, h = 900, extra) {
  const { canvas, ctx } = canvasEl(w, h);
  canvas.className = 'surface';
  paint(ctx, id, w / 2, h / 2, Math.max(w, h), { w, h });
  extra?.(ctx);
  if (w === 1600 && h === 900) setBackdrop({ base: id });
  return canvas;
}

// The first painting of a dish can take tens of ms on a tablet. Pictures queue up and fill in over a few frames,
// so a screen with two dozen of them still opens at once.
const queue = [];
function drain() {
  const end = performance.now() + 10;
  try {
    while (queue.length && performance.now() < end) {
      const [canvas, fn] = queue.shift();
      if (canvas.isConnected) fn(); // skip pages already turned
    }
  } finally {
    if (queue.length) requestAnimationFrame(drain); // one broken painter must not blank the rest
  }
}
export function paintSoon(canvas, fn) {
  if (queue.push([canvas, fn]) === 1) requestAnimationFrame(drain);
}

export function dishPic(dish, s) {
  const { canvas, ctx } = canvasEl(s, s);
  // Never painted below 220 px: small icons would lose their detail.
  paintSoon(canvas, () => ctx.drawImage(dishIcon(dish, Math.max(s, 220)), 0, 0, s, s));
  return canvas;
}

export function artPic(id, s, o, size = 0.92) {
  const { canvas, ctx } = canvasEl(s, s);
  paintSoon(canvas, () => drawSprite(ctx, id, s / 2, s / 2, s * size, o));
  return canvas;
}

/** Wooden frame `t` thick round a w x h board, shadow falling inwards from the top-left light. */
export function woodFrame(ctx, w, h, t) {
  for (const [x, y, fw, fh] of [[0, 0, w, t], [0, h - t, w, t], [0, 0, t, h], [w - t, 0, t, h]]) {
    ctx.save();
    ctx.shadowColor = 'rgba(30,14,4,.7)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetX = 4;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#6d4526';
    ctx.fillRect(x, y, fw, fh);
    ctx.restore();
    texture(ctx, x, y, fw, fh, fw > fh ? noiseTex(512, 21, 256, 5, 1.3) : noiseTex(512, 24, 5, 256, 1.3), 0.5, 'overlay');
  }
}

/** A kraft-paper tag: the ordinary way to go somewhere. */
export const tag = (label, fn, cls = '') => onTap(el('button', { class: `tag ${cls}` }, el('span', null, label)), fn);

const METAL = ['none', 'bronze', 'silver', 'gold'];
/** Stamped metal disc; the number is its worth in medal points. */
export const medal = (n, cls = '') =>
  el('span', { class: `medal medal-${METAL[n]} ${cls}`, role: 'img', 'aria-label': n ? `${METAL[n]} medal` : 'no medal' }, n ? String(n) : '');

/** Three hearts or stars, `n` of them earned. */
export const marks = (kind, n) => el('span', { class: `marks ${kind}`, role: 'img', 'aria-label': `${n} of 3 ${kind}s` },
  GLYPH[kind].repeat(n), el('i', null, GLYPH[kind].repeat(3 - n)));

export const tape = (cls = '') => el('i', { class: `tape ${cls}`, 'aria-hidden': 'true' });

/** A 'YYYY-MM-DD' key as dd/MM/yyyy. */
export const dayDate = (key) => key.split('-').reverse().join('/');

/** Price in whole ringgit when there are no sen, as on a price sticker. */
export const ringgit = (n) => `RM ${Number.isInteger(n) ? n : n.toFixed(2)}`;
