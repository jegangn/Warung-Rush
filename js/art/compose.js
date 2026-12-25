// Puts painters together: a plated dish, a cooking bay, a holding well, an ingredient tray.
// Still pictures come from the sprite cache; only fire, bubbles and vapour are drawn live.
import { TAU, makeCanvas, rng, hash, clamp, lerp } from './paint.js';
import { drawSprite, sprite } from './registry.js';
import { drawFlame, drawFlameRow, drawEmbers, drawBubbles, drawSteam, drawSmoke } from './fx.js';
import { GRILL_BED, FRYER_TANK, FRYER_SLOT } from './painters/appliances.js';

// ---------- plated dish ----------
// Arts added before the first pour. They dissolve into the drink; anything added later floats on it.
function poured(dish) {
  const stages = dish.stages || [], at = stages.findIndex((st) => st.type === 'fill');
  return new Set(stages.slice(0, Math.max(0, at)).flatMap((st) => st.items || []));
}

// items follow dish.plating (key order = draw order). A repeated item sits beside the first.
export function drawVessel(ctx, dish, x, y, s, { items = [], level = 0, foam = 0, plates } = {}) {
  const k = dish.drink;
  if (k) {
    // sprite() does not key on liquid, foam or ice, so they go into the variant.
    const f = Math.round(clamp(foam) * 5) / 5, l = clamp(level);
    const o = { liquid: k.liquid, foam: f, ice: k.ice, variant: `${k.liquid}/${f}/${!!k.ice}` };
    // Sprites come in tenths of a glass: blend two so a pour rises smoothly.
    const lo = Math.floor(l * 10 + 1e-6) / 10, t = l * 10 - lo * 10;
    drawSprite(ctx, dish.vessel, x, y, s, { ...o, level: lo });
    if (t > 0.02) drawSprite(ctx, dish.vessel, x, y, s, { ...o, level: lo + 0.1, alpha: t });
    if (k.ice && dish.vessel === 'vessel_glass_mug') drawSprite(ctx, 'vessel_ice', x, y, s, o);
  } else drawSprite(ctx, dish.vessel, x, y, s, { variant: plates });

  const plating = dish.plating || {}, order = Object.keys(plating);
  const rank = (it) => (order.indexOf(it.art) + order.length + 1) % (order.length + 1); // unknown arts last
  const sorted = items.map((it, i) => ({ it, i })).sort((a, b) => rank(a.it) - rank(b.it) || a.i - b.i);
  const strays = items.filter((it) => !plating[it.art]).length;
  const gone = k ? poured(dish) : null, seen = {};
  let stray = 0;
  for (const { it } of sorted) {
    const n = (seen[it.art] = (seen[it.art] ?? -1) + 1);
    let slot = plating[it.art];
    if (!slot) {
      const a = (stray++ / Math.max(1, strays)) * TAU - Math.PI / 2;
      slot = [Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.28];
    }
    const alpha = gone?.has(it.art) ? 1 - clamp(level / 0.5) : 1;
    if (alpha <= 0.01) continue;
    const [px, py, size] = slot;
    // A second helping sits beside the first, unless it is big (a ladle of broth): then it goes on top, a little wider.
    const big = size >= 0.6, off = big ? 0 : n * size;
    drawSprite(ctx, it.art, x + (px + off * 0.22) * s, y + (py + off * 0.16) * s, size * (big && n ? 1.06 : 1) * s, { d: it.d ?? 1, alpha, seed: n ? hash(it.art) + n : undefined });
  }
}

// ---------- cook line ----------
// food = size of the finished food, raw = size of one raw item, rx/ry = area raw items land in, y = centre of the cooking area.
export const PAN = {
  wok: { food: 0.76, raw: 0.34, rx: 0.19, ry: 0.19, y: 0 },
  fryer: { food: 0.68, raw: 0.3, rx: 0.2, ry: 0.15, y: FRYER_TANK.y },
  grill: { food: 0.7, raw: 0.42, rx: 0.24, ry: 0.1, y: 0 },
  griddle: { food: 0.8, raw: 0.4, rx: 0.18, ry: 0.18, y: 0 },
  pot: { food: 0.64, raw: 0.3, rx: 0.17, ry: 0.17, y: 0 },
  steamer: { food: 0.72, raw: 0.34, rx: 0.18, ry: 0.18, y: 0 },
};
const RAW_FADE = 0.35; // share of the cook time in which raw food turns into the cooked picture

// The first item lies in the middle, the rest on a golden-angle ring round it, so a place depends only on the
// item's index and nothing moves when another one is added. `solo`: the pan will never hold more than this one item.
function drawRaw(ctx, contents, pan, x, y, s, { solo = false, alpha = 1 } = {}) {
  const rnd = rng(hash(contents[0] || '')), a0 = rnd() * TAU;
  contents.forEach((art, i) => {
    const a = a0 + i * 2.4 + (rnd() - 0.5) * 0.4, d = i && 0.85 + rnd() * 0.3;
    const size = solo ? pan.food * 0.85 : pan.raw;
    // Turn the canvas, not the sprite: the sprite cache does not key on rot.
    ctx.save();
    ctx.translate(x + Math.cos(a) * d * pan.rx * s, y + Math.sin(a) * d * pan.ry * s);
    ctx.rotate((rnd() - 0.5) * 0.8);
    drawSprite(ctx, art, 0, 0, size * s, { d: 0, alpha });
    ctx.restore();
  });
}

// bay: Contract C2 bays[i]. lit = heat is on (gas has pressure).
export function drawBay(ctx, bay, appliance, x, y, s, time, { lit = true } = {}) {
  const id = appliance.id, pan = PAN[id], item = bay.item;
  const cooking = item?.state === 'cooking', burnt = item?.state === 'burnt';
  const heat = !lit || !item ? 0 : cooking || burnt ? 1 : 0.45;
  const cy = y + pan.y * s;

  // Fire goes under the pan. Charcoal never goes out, it only burns lower between orders.
  if (id === 'grill') {
    drawSprite(ctx, appliance.art, x, y, s, { variant: 'bed' });
    drawEmbers(ctx, x, y, s * GRILL_BED.w, s * GRILL_BED.h, time, lit ? lerp(0.5, 1, heat) : 0.15);
    drawSprite(ctx, appliance.art, x, y, s, { variant: 'rack' });
  } else {
    if (appliance.gas && id !== 'fryer') drawFlame(ctx, x, y, s * 0.455, time, heat);
    drawSprite(ctx, appliance.art, x, y, s);
    if (id === 'fryer') drawFlameRow(ctx, x + FRYER_SLOT.x * s, y + FRYER_SLOT.y * s, FRYER_SLOT.w * s, FRYER_SLOT.h * s, time, heat);
  }

  if (item) {
    const wet = id === 'fryer' || id === 'pot';
    const oil = id === 'fryer' ? [214, 146, 46] : [206, 146, 66];
    // Bubbles under the food first, a few more over its edge after.
    if (wet) drawBubbles(ctx, x, cy, s * (id === 'fryer' ? 0.29 : 0.32), time, heat * (cooking ? 1 : 0.5), oil);
    const contents = item.contents || [];
    if (item.state === 'loading' || !item.result) drawRaw(ctx, contents, pan, x, cy, s);
    else {
      // Food trembles a little on high heat
      const j = cooking && lit ? s * 0.0022 : 0;
      // Raw ingredients melt into the cooked picture over the first third. One of the two is always solid enough to hide the pan.
      const k = cooking && contents.length && contents[0] !== item.result ? clamp(item.t / (item.time * RAW_FADE)) : 1;
      if (k < 1) drawRaw(ctx, contents, pan, x, cy, s, { solo: contents.length === 1, alpha: 1 - clamp((k - 0.35) / 0.65) });
      drawSprite(ctx, item.result, x + Math.sin(time * 31) * j, cy + Math.cos(time * 27) * j, pan.food * s, { d: burnt ? 2 : clamp(item.d, 0, 2), alpha: clamp(k / 0.75) });
    }
    if (wet) drawBubbles(ctx, x, cy, s * 0.27, time + 40, heat * (cooking ? 0.45 : 0), oil);
  }

  if (burnt) drawSmoke(ctx, x, cy, s * 0.5, time, 1.2);
  else if (heat) {
    const steam = { pot: 1, steamer: 1.15, wok: 0.4, fryer: 0.3, griddle: 0.3, grill: 0.4 }[id];
    drawSteam(ctx, x, cy, s * 0.4, time, steam * heat);
    // Food past its best starts to catch
    if (cooking && item.d > 1.3) drawSmoke(ctx, x, cy, s * 0.36, time, clamp((item.d - 1.3) / 0.7) * 0.6);
  }
}

// ---------- holding well ----------
const stale = new Map();
// Food that has sat too long: the same picture under a dull grey-brown skin. Cached per sprite.
function stalePicture(id, s, amount) {
  const src = sprite(id, s, { amount });
  if (!stale.has(src)) {
    const c = makeCanvas(src.width, src.height), g = c.getContext('2d');
    g.drawImage(src, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = 'rgba(92,86,66,0.62)';
    g.fillRect(0, 0, c.width, c.height);
    c.logical = src.logical;
    stale.set(src, c);
  }
  return stale.get(src);
}

export function drawWell(ctx, well, x, y, s) {
  drawSprite(ctx, 'well_bain', x, y, s);
  if (!well?.batchId || well.state === 'empty') return;
  if (well.state === 'cooking') {
    drawSprite(ctx, 'well_bain', x, y, s, { variant: 'lid' });
    return;
  }
  const amount = lerp(0.3, 1, clamp(well.portions / (well.portionsMax || 1)));
  if (well.state === 'stale') {
    const c = stalePicture(well.batchId, s * 0.78, amount), k = c.logical;
    ctx.drawImage(c, x - k / 2, y - k / 2, k, k);
  } else drawSprite(ctx, well.batchId, x, y, s * 0.78, { amount });
}

// ---------- ingredient tray ----------
export function drawTray(ctx, ingredientId, x, y, s, { empty = false } = {}) {
  drawSprite(ctx, 'tray_steel', x, y, s);
  if (!empty) drawSprite(ctx, ingredientId, x, y, s * 0.84);
}

// ---------- menu picture ----------
// What is on the vessel when the order is done with no special requests.
function finishedItems(dish) {
  if (!dish.stages) return Object.keys(dish.plating);
  let out = [], prev = null, prevPan = false;
  for (const st of dish.stages) {
    if (st.type === 'add' && st.target === 'vessel') out.push(...st.items);
    // A cook after a pan add lands on the plate beside what is there; otherwise the plate's food went into the pan.
    else if (st.type === 'cook') { if (prevPan) out.push(st.result); else out = [st.result]; }
    else if (st.type === 'taps' && st.result) {
      if ((prev === 'cook' || prev === 'taps') && out.length) out.pop();
      out.push(st.result);
    }
    prev = st.type;
    prevPan = st.type === 'add' && st.target === 'pan';
  }
  return out;
}

const icons = new Map();
// Cached square canvas, side s * dpr. Set its CSS size to canvas.logical.
export function dishIcon(dish, s) {
  const dpr = Math.min(2, globalThis.devicePixelRatio || 1), key = `${dish.id}|${s}|${dpr}`;
  let c = icons.get(key);
  if (!c) {
    c = makeCanvas(s * dpr, s * dpr);
    c.logical = s;
    const g = c.getContext('2d');
    g.scale(dpr, dpr);
    // The mug's handle sticks out to the right, so shift it left to stay in the frame
    drawVessel(g, dish, s * (dish.vessel === 'vessel_glass_mug' ? 0.42 : 0.48), s * 0.47, s * 0.9, { items: finishedItems(dish).map((art) => ({ art, d: 1 })), level: 0.9, foam: +!!dish.drink?.foam });
    icons.set(key, c);
  }
  return c;
}
