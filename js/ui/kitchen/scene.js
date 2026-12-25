// Everything in the kitchen that is a picture: counter, cook line, wells, trays, the plate on the board.
// Three stacked canvases: `back` holds everything that stands still and is repainted only when one of those things changes,
// `main` is drawn every frame, `top` (over the DOM) only while something flies.
import { paint, drawSprite } from '../../art/registry.js';
import { TAU, clamp, lerp, hash, mix, roundRect, ellipse, shade, lin, bevel } from '../../art/paint.js';
import { drawVessel, drawBay, drawWell, PAN } from '../../art/compose.js';
import { createFx, drawPour, drawShade, drawSteam, setFxQuality } from '../../art/fx.js';
import { stageScale, setBackdrop } from '../../app/stage.js';
import { APPLIANCES, BATCHES, DISHES, INGREDIENTS } from '../../data/index.js';
import { canvasEl } from '../widgets.js';
import { KETTLE_TIP } from './tools.js';
import { HATCH } from './crowd.js';

const FONT = "'Barlow Condensed', sans-serif";
const GREEN = '#5fd46a', TURMERIC = '#f0b22c', RED = '#e2323f', IVORY = '#f6eedb';
export const CUE_WORDS = { toss: 'TOSS', flip: 'FLIP', turn: 'TURN', stir: 'STIR', baste: 'BASTE' };
const GROWS = ['tebar', 'kisar', 'tumbuk'];
export const TOOLS = { potong: 'k_knife', kacau: 'k_spoon', tumbuk: 'k_pestle' };
const SILLS = { 1: 'wood', 2: 'steel', 3: 'marble', 4: 'steel', 5: 'wood' };
const WALL = 216; // the wall and the ledge of the hatch end here, the counter begins
const POUR_COLORS = { ais_kisar: [240, 246, 250], air_sejuk: [196, 220, 232] };

/** Lettering grows on small screens, where the stage is scaled far down. 1 on an iPad, about 1.45 on a phone. */
export const typeScale = () => clamp(0.64 / stageScale(), 1, 1.45);
let T = 1; // the current typeScale(), set whenever the canvases are made

// ---------- where things are (stage pixels) ----------

export function makeLayout(bayCount, wellCount, lefty) {
  const wx = lefty ? 1192 : 0, bx = lefty ? 604 : 408, tx = lefty ? 0 : 1000;
  const pitch = Math.min(310, 1420 / bayCount), bs = Math.min(218, pitch * 0.84);
  const x0 = 880 - (pitch * bayCount) / 2;
  const small = wellCount > 4, cols = small ? 4 : 2, cw = 392 / cols;
  return {
    cook: { x: x0 - 6, y: 220, w: pitch * bayCount + 12, h: 296 },
    bays: Array.from({ length: bayCount }, (_, i) => ({ x: x0 + pitch * (i + 0.5), y: 350, s: bs, w: pitch, top: 218, h: 300 })),
    plates: { x: 84, y: 344, s: 140 },
    wellSlab: { x: wx + 8, y: 526, w: 392, h: 250 },
    small,
    wells: Array.from({ length: wellCount }, (_, i) => {
      const left = wx + 8 + (i % cols) * cw, top = 526 + Math.floor(i / cols) * 125;
      return { left, top, w: cw, h: 125, x: left + (small ? cw / 2 : 62), y: top + (small ? 52 : 62), s: small ? 92 : 108 };
    }),
    chores: Object.fromEntries(['plates', 'gas', 'bin'].map((k, i) => [k, { x: wx + 72 + i * 132, y: 836, s: 112 }])),
    board: { x: bx + 292, y: 712, w: 574, h: 364, left: bx + 5 },
    vessel: { x: bx + 178, y: 714, s: 300 },
    slip: { x: bx + 344 },
    bell: { x: bx + 516, y: 832, s: 112 },
    trays: Array.from({ length: 12 }, (_, i) => ({ x: tx + 76 + (i % 4) * 149, y: 588 + Math.floor(i / 4) * 124, w: 143, h: 118 })),
    traySlab: { x: tx + 1, y: 524, w: 598, h: 374 },
  };
}

// ---------- small drawing helpers ----------

/** fillText squeezed to `max` by hand: WebKit can drop text that is given a max width. */
function fitText(ctx, text, x, y, max) {
  const w = ctx.measureText(text).width;
  if (w <= max) return ctx.fillText(text, x, y);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(max / w, 1);
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

// A steel fixture let into the counter.
function slab(ctx, { x, y, w, h }, dark, r = 10) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.6)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetX = 3;
  ctx.shadowOffsetY = 6;
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = '#777d82';
  ctx.fill();
  ctx.restore();
  ctx.save();
  roundRect(ctx, x, y, w, h, r);
  ctx.clip();
  paint(ctx, 'counter_steel', x + w / 2, y + h / 2, h, { w, h });
  ctx.fillStyle = `rgba(16,18,21,${dark})`;
  ctx.fillRect(x, y, w, h);
  ctx.translate(x + w / 2, y + h / 2);
  roundRect(ctx, -w / 2, -h / 2, w, h, r);
  bevel(ctx, 6, h / 2, 0.55, 0.6);
  ctx.restore();
}

// Engraved or enamelled name plate, centred on (x,y).
export function plate(ctx, text, x, y, { size = 22, bg = '#23262a', fg = IVORY, alpha = 1, pad = 10, max = 400 } = {}) {
  size *= T;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.font = `700 ${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const w = Math.min(max, ctx.measureText(text).width + pad * 2), h = size * 1.24;
  ctx.fillStyle = 'rgba(0,0,0,.4)';
  roundRect(ctx, x - w / 2 + 1.5, y - h / 2 + 3, w, h, 4);
  ctx.fill();
  roundRect(ctx, x - w / 2, y - h / 2, w, h, 4);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.28)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = fg;
  fitText(ctx, text, x, y + size * 0.05, w - pad * 1.2);
  ctx.restore();
}

// Outline round a pan, starting at the top centre and running clockwise. Returns its length.
function panPath(ctx, type, x, y, r) {
  ctx.beginPath();
  if (type !== 'fryer' && type !== 'grill') {
    ctx.arc(x, y, r, -Math.PI / 2, Math.PI * 1.5);
    return TAU * r;
  }
  const w = r * 0.94, h = r * (type === 'grill' ? 0.76 : 0.94), c = 18;
  ctx.moveTo(x, y - h);
  ctx.lineTo(x + w - c, y - h);
  ctx.arcTo(x + w, y - h, x + w, y - h + c, c);
  ctx.lineTo(x + w, y + h - c);
  ctx.arcTo(x + w, y + h, x + w - c, y + h, c);
  ctx.lineTo(x - w + c, y + h);
  ctx.arcTo(x - w, y + h, x - w, y + h - c, c);
  ctx.lineTo(x - w, y - h + c);
  ctx.arcTo(x - w, y - h, x - w + c, y - h, c);
  ctx.closePath();
  return 4 * (w + h) - 8 * c + TAU * c;
}

export function panRing(ctx, type, x, y, r, share, color, width) {
  const len = panPath(ctx, type, x, y, r);
  ctx.save();
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  if (share < 1) ctx.setLineDash([len * clamp(share), len]);
  ctx.stroke();
  ctx.restore();
}

const easeOut = (t) => 1 - (1 - t) ** 3;
export const choreNeeds = ({ plates, gas, bin }) => ({
  plates: plates.clean <= 1 && plates.dirty > 0, gas: gas.level < 0.2, bin: bin.level >= bin.max - 1,
});

// ---------- the scene ----------

export function createScene({ root, service, crowd, layout: L, venue, save }) {
  const { state } = service;
  const fx = createFx();
  const layers = {};
  const counter = save.cosmetics.counter === 'venue' ? venue.counter : save.cosmetics.counter;
  setBackdrop({ base: counter, wall: { id: 'tile_wall', h: WALL } });
  const plateSet = save.cosmetics.plates.replace('plates_', '');

  let time = 0;
  let flights = [], ghosts = [];
  let topDirty = false, stillKey = '', capped = false;
  let tags = []; // words over the pans, drawn after the steam so they stay readable
  let shown = null, shownAt = 0, tapShown = 0;
  let tapAt = -9, hitAt = -9, bellAt = -9;
  const dipAt = Array(12).fill(-9), wrongAt = Array(12).fill(-9);
  const bayAnim = L.bays.map(() => ({ at: -9, kind: '' }));

  function makeLayer(name) {
    const made = canvasEl(1600, 900);
    if (capped && name !== 'back') {
      made.canvas.width = 1600; // also resets the transform, so one canvas pixel is one stage pixel
      made.canvas.height = 900;
    }
    made.canvas.className = `k-canvas k-${name}`;
    if (layers[name]) {
      layers[name].canvas.replaceWith(made.canvas);
      layers[name].canvas.width = 0; // frees its memory now
    } else root.append(made.canvas);
    layers[name] = made;
  }
  function free() { if (layers.base) layers.base.canvas.width = 0; }
  function makeLayers() {
    T = typeScale();
    free();
    layers.base = canvasEl(1600, 900); // never shown: the bare kitchen that `back` starts from
    for (const name of ['back', 'main', 'top']) makeLayer(name);
    topDirty = false;
    stillKey = '';
  }
  function resize() {
    makeLayers();
    for (const step of baseSteps) step(layers.base.ctx);
  }

  // The bare kitchen, in steps so that the loading screen can spread them over frames.
  const baseSteps = [(ctx) => paint(ctx, counter, 800, 530, 760, { w: 1600, h: 760 }), (ctx) => {
    // Wall, with the shadow it throws on the counter
    paint(ctx, 'tile_wall', 800, WALL / 2, WALL, { w: 1600, h: WALL });
    ctx.fillStyle = lin(ctx, 0, 0, 0, WALL, [0, 'rgba(24,16,8,.5)'], [0.35, 'rgba(24,16,8,.12)'], [1, 'rgba(24,16,8,.3)']);
    ctx.fillRect(0, 0, 1600, WALL);
    ctx.fillStyle = lin(ctx, 0, WALL - 2, 0, WALL + 32, [0, 'rgba(0,0,0,.62)'], [1, 'rgba(0,0,0,0)']);
    ctx.fillRect(0, WALL - 2, 1600, 34);
  }, (ctx) => {
    // The serving hatch cut into it: the view, a frame that shades it, and the ledge
    const { l, r, t, b } = HATCH, w = r - l, h = b - t, material = SILLS[venue.id];
    paint(ctx, `hatch_${venue.ambience}`, l + w / 2, t + h / 2, h, { w, h });
    ctx.fillStyle = lin(ctx, 0, t, 0, t + 26, [0, 'rgba(0,0,0,.55)'], [1, 'rgba(0,0,0,0)']);
    ctx.fillRect(l, t, w, 26);
    for (const [x, d] of [[l, 1], [r, -1]]) {
      ctx.fillStyle = lin(ctx, x, 0, x + d * 16, 0, [0, 'rgba(0,0,0,.5)'], [1, 'rgba(0,0,0,0)']);
      ctx.fillRect(Math.min(x, x + d * 16), t, 16, h);
      ctx.save();
      ctx.translate(x - d * 4, t + h / 2);
      ctx.rotate(Math.PI / 2);
      paint(ctx, 'hatch_sill', 0, 0, 8, { w: h, h: 8, material });
      ctx.restore();
    }
    paint(ctx, 'hatch_sill', (r + 8) / 2, t / 2, t, { w: r + 8, h: t, material });
    paint(ctx, 'hatch_sill', 800, (b + WALL) / 2, WALL - b, { w: 1600, h: WALL - b, material });
  }, (ctx) => {
    slab(ctx, L.cook, 0.62, 14);
    for (const [i, b] of L.bays.entries()) {
      const type = state.bays[i].type;
      // Recess the pan sits in
      if (type !== 'fryer') {
        ellipse(ctx, b.x, b.y, b.s * 0.56, b.s * 0.56);
        ctx.fillStyle = lin(ctx, 0, b.y - b.s / 2, 0, b.y + b.s / 2, [0, '#08090a'], [1, '#26292c']);
        if (type !== 'grill') ctx.fill();
      }
      shade(ctx, b.x + 6, b.y + 12, b.s * 0.62, b.s * 0.62, 0.7);
      if (i) {
        ctx.fillStyle = 'rgba(0,0,0,.55)';
        ctx.fillRect(b.x - b.w / 2 - 1, L.cook.y + 12, 2, L.cook.h - 24);
        ctx.fillStyle = 'rgba(255,255,255,.16)';
        ctx.fillRect(b.x - b.w / 2 + 1, L.cook.y + 12, 1.5, L.cook.h - 24);
      }
    }
  }, (ctx) => {
    const gapL = L.cook.x - 168, right = L.cook.x + L.cook.w, gapR = 1600 - right;
    if (gapL > 170) paint(ctx, 'k_cloth', 168 + gapL / 2, 366, Math.min(250, gapL * 0.86));
    if (gapR > 330) {
      paint(ctx, 'k_ladle', right + gapR * 0.3, 366, 250);
      paint(ctx, 'k_bottles', right + gapR * 0.76, 356, 184);
    } else if (gapR > 170) paint(ctx, 'k_ladle', right + gapR / 2, 366, 240);

  }, (ctx) => slab(ctx, L.wellSlab, 0.66), (ctx) => slab(ctx, L.traySlab, 0.72),
  (ctx) => paint(ctx, 'board_wood', L.board.x, L.board.y, L.board.h, { w: L.board.w, h: L.board.h })];

  // ---------- things that stand still ----------

  // An empty bay is a picture; charcoal always glows, and a tapped pan rocks.
  const bayStill = (i) => !state.bays[i].item && state.bays[i].type !== 'grill' && time - bayAnim[i].at >= 0.42;
  const bellStill = (ready) => !ready && time - bellAt >= 0.3;
  const trayDip = (i) => clamp(1 - (time - dipAt[i]) / 0.15);
  const trayBad = (i) => clamp(1 - (time - wrongAt[i]) / 0.42);
  const trayStill = (i) => !trayDip(i) && !trayBad(i);
  const trayAmount = (id, portionsOf) => {
    if (INGREDIENTS[id].source !== 'batch') return 1;
    const left = portionsOf(id);
    return left ? clamp(left / 6, 0.4, 1) : 0;
  };
  const choreProps = ({ plates, gas, bin }) => ({
    plates: ['prop_sink', { amount: clamp(plates.dirty / 6) }], gas: ['prop_gas', { level: gas.level }], bin: ['prop_bin', { level: bin.level / bin.max }],
  });

  function drawStill(sel, portionsOf) {
    const { chores } = state, trays = sel ? DISHES[sel.dishId].trays : [];
    const wells = state.wells.map((w, i) => (pending(`w${i}`) ? { ...w, state: 'cooking' } : w));
    const amounts = trays.map((id) => trayAmount(id, portionsOf)), bell = state.phase !== 'prep' && bellStill(sel?.status === 'ready');
    const props = choreProps(chores), six = (v) => Math.round(v * 6), ten = (v) => Math.round(v * 10);
    // Same steps as the sprite cache, so the key changes exactly when a picture does.
    const key = [
      sel?.dishId, bell, chores.active?.kind, six(chores.plates.clean / chores.plates.max), six(props.plates[1].amount), ten(chores.gas.level), ten(props.bin[1].level),
      state.bays.map((_, i) => +bayStill(i)).join(''), L.trays.map((_, i) => +trayStill(i)).join(''), amounts.map(six).join(''),
      wells.map((w) => `${w.batchId}/${w.state}/${six(0.3 + 0.7 * (w.portions / (w.portionsMax || 1)))}`).join(),
    ].join('|');
    if (key === stillKey) return;
    stillKey = key;
    const { ctx } = layers.back;
    ctx.drawImage(layers.base.canvas, 0, 0, 1600, 900);
    for (const [i, b] of L.bays.entries()) if (bayStill(i)) drawBay(ctx, state.bays[i], APPLIANCES[state.bays[i].type], b.x, b.y, b.s, 0);
    for (const [i, c] of L.wells.entries()) drawWell(ctx, wells[i], c.x, c.y, c.s);
    drawSprite(ctx, 'prop_plates', L.plates.x, L.plates.y, L.plates.s, { amount: chores.plates.clean / chores.plates.max });
    for (const [kind, [art, o]] of Object.entries(props)) if (chores.active?.kind !== kind) drawSprite(ctx, art, L.chores[kind].x, L.chores[kind].y, L.chores[kind].s, o);
    for (const i of L.trays.keys()) if (trayStill(i)) drawTray(ctx, i, trays[i], amounts[i]);
    if (bell) drawSprite(ctx, 'prop_bell', L.bell.x, L.bell.y, L.bell.s * 0.94);
  }

  // ---------- flying food ----------

  const pending = (key) => flights.reduce((n, f) => n + (f.key === key ? 1 : 0), 0);
  function fly(f) {
    flights.push({ d: 1, amount: 1, dur: 0.16, spin: (Math.random() - 0.5) * 0.7, t: 0, ...f });
  }
  function slotOf(dish, art) {
    const [x, y, size] = dish.plating[art] ?? [0, 0, 0.3], V = L.vessel;
    return [V.x + x * V.s, V.y + y * V.s, size * V.s];
  }
  const baySpot = (i, size = 0.34) => [L.bays[i].x, L.bays[i].y, L.bays[i].s * size];

  function drawTop(dt) {
    if (!flights.length && !ghosts.length && !topDirty) return;
    const { ctx } = layers.top;
    ctx.clearRect(0, 0, 1600, 900);
    flights = flights.filter((f) => {
      f.t += dt;
      if (f.t >= f.dur) { f.land?.(); return false; }
      return true;
    });
    for (const f of flights) {
      const t = f.t / f.dur, k = easeOut(t), up = Math.sin(t * Math.PI);
      const x = lerp(f.from[0], f.to[0], k), y = lerp(f.from[1], f.to[1], k) - up * 46;
      const s = lerp(f.from[2], f.to[2], k) * (1 + up * 0.14);
      // Drawn from two fixed sprite sizes so the cache stays small
      const base = f.art && Math.round(Math.max(f.from[2], f.to[2]));
      ctx.save();
      drawShade(ctx, x + 10 + up * 14, y + 14 + up * 34, s * 0.42, s * 0.34, 0.3);
      ctx.translate(x, y);
      ctx.rotate(f.spin * up);
      ctx.scale(s / base, s / base);
      drawSprite(ctx, f.art, 0, 0, base, { d: f.d });
      ctx.restore();
    }
    ghosts = ghosts.filter((g) => (g.t += dt) < 0.5);
    for (const g of ghosts) {
      const t = g.t / 0.5, k = t * t;
      ctx.save();
      ctx.globalAlpha = 1 - clamp((t - 0.55) / 0.45);
      ctx.translate(lerp(L.vessel.x, g.x, k), lerp(L.vessel.y, 200, k));
      ctx.scale(1 - k * 0.5, 1 - k * 0.5);
      drawShade(ctx, 18, 30, 170, 150, 0.35);
      drawVessel(ctx, g.dish, 0, 0, L.vessel.s, g.o);
      ctx.restore();
    }
    topDirty = flights.length + ghosts.length > 0;
  }

  // ---------- cook line ----------

  function drawBays(ctx, sel) {
    const gasOn = state.chores.gas.level > 0;
    for (const [i, bay] of state.bays.entries()) {
      const b = L.bays[i], a = APPLIANCES[bay.type], { item } = bay, lit = !a.gas || gasOn;
      const anim = bayAnim[i], age = time - anim.at;
      const incoming = pending(`b${i}`);
      // Food still in the air is not in the pan yet
      const view = incoming && item ? { ...bay, item: { ...item, state: 'loading', contents: item.contents.slice(0, -incoming) } } : bay;

      if (!bayStill(i)) {
        ctx.save();
        if (age < 0.42) {
          const q = 1 - age / 0.42, w = Math.sin(age * 46) * q;
          ctx.translate(b.x, b.y);
          if (anim.kind === 'toss') { ctx.translate(w * 9, -Math.sin((1 - q) * Math.PI) * 20); ctx.rotate(w * 0.09); }
          else if (anim.kind === 'flip' || anim.kind === 'turn') ctx.scale(1 + 0.05 * Math.sin((1 - q) * Math.PI), 1 - 0.16 * Math.sin((1 - q) * Math.PI));
          else ctx.rotate(w * 0.07);
          ctx.translate(-b.x, -b.y);
        }
        drawBay(ctx, view, a, b.x, b.y, b.s, time + i * 3.7, { lit });
        ctx.restore();
      }

      const mine = sel && item?.ticketId === sel.id;
      if (item && item.state !== 'loading' && view === bay) drawDial(ctx, bay, a, b, lit);
      // Whose food it is: a docket number in the corner, or the batch name under the pan.
      // On a phone the lettering is bigger: the number gives way to the TAKE OFF plate.
      const pull = item && !item.cue && (item.zone === 'perfect' || item.zone === 'over');
      if (item?.ticketId && !(pull && T > 1.15)) plate(ctx, `#${item.ticketId}`, b.x - b.w / 2 + 34, 498, { size: 24, bg: mine ? TURMERIC : '#efe8d8', fg: '#22201c' });
      else if (item && item.state === 'cooking' && lit && item.zone !== 'perfect' && item.zone !== 'over') plate(ctx, BATCHES[state.wells[item.wellIndex].batchId].name.toUpperCase(), b.x, 498, { size: 22, bg: '#efe8d8', fg: '#22201c' });
      const stage = sel?.stages[sel.stageIndex];
      if (!item && sel?.status === 'needs_bay' && stage.appliance === bay.type) {
        const p = 0.5 + 0.5 * Math.sin(time * 6);
        panRing(ctx, bay.type, b.x, b.y, b.s * 0.57, 1, `rgba(240,178,44,${0.45 + p * 0.5})`, 7);
        plate(ctx, 'COOK HERE', b.x, b.y, { size: 34, bg: TURMERIC, fg: '#22201c' });
      }
      if (!item || (item.state === 'loading' && T < 1.15)) plate(ctx, a.name.toUpperCase(), b.x, 498, { size: 20, bg: '#1c1f22', fg: '#d8d2c2' });
    }
  }

  function drawDial(ctx, bay, a, b, lit) {
    const { item } = bay, { type } = bay, r = b.s * 0.575;
    if (item.state === 'burnt') {
      panRing(ctx, type, b.x, b.y, r, 1, 'rgba(60,20,16,.85)', 9);
      tags.push(['BIN IT', b.x, b.y + 4, { size: 42, bg: '#a51226', alpha: 0.9 + 0.1 * Math.sin(time * 7) }]);
      return;
    }
    panRing(ctx, type, b.x, b.y, r, 1, 'rgba(10,11,12,.72)', 11);
    if (!lit) {
      plate(ctx, 'NO GAS', b.x, 498, { size: 24, bg: '#a51226' });
      return;
    }
    if (item.zone === 'perfect') {
      panRing(ctx, type, b.x, b.y, r, 1, `rgba(95,212,106,${0.3 + 0.14 * Math.sin(time * 12)})`, 17);
      panRing(ctx, type, b.x, b.y, r, 1 - (item.t - item.time) / a.perfectWindow, GREEN, 9);
    } else if (item.zone === 'over') {
      panRing(ctx, type, b.x, b.y, r, 1 - (item.t - item.time - a.perfectWindow) / a.okWindow, TURMERIC, 9);
    } else panRing(ctx, type, b.x, b.y, r, item.t / item.time, item.zone === 'under' ? '#cfe3a8' : '#ece4d2', 8);

    if (item.cue) {
      const k = item.cue.left / item.cue.total, good = k > 0.4;
      panRing(ctx, type, b.x, b.y, r * (0.52 + 0.55 * k), 1, good ? '#ffffff' : TURMERIC, 10);
      const pop = 1 + 0.12 * clamp(1 - (item.cue.total - item.cue.left) / 0.14);
      tags.push([CUE_WORDS[item.cue.kind], b.x, b.y, { size: 48 * pop, bg: good ? '#c8102e' : '#9a6a08', fg: '#fff', pad: 16 }]);
    } else if (item.zone === 'perfect' || item.zone === 'over') {
      plate(ctx, a.pullVerb.toUpperCase(), b.x, 498, { size: 28, bg: item.zone === 'perfect' ? '#2f7d3b' : '#a8740c', fg: '#fff' });
    }
  }

  // ---------- wells, plates, chores ----------

  function drawWells(ctx, hints) {
    for (const [i, w] of state.wells.entries()) {
      const c = L.wells[i];
      if (hints.has(i)) {
        roundRect(ctx, c.x - c.s / 2, c.y - c.s / 2, c.s, c.s, 8);
        ctx.lineWidth = 5;
        ctx.strokeStyle = `rgba(240,178,44,${0.55 + 0.4 * Math.sin(time * 5)})`;
        ctx.stroke();
      }
      const name = w.batchId ? BATCHES[w.batchId].name : '';
      const share = w.state === 'ready' ? w.fresh / w.freshMax : w.state === 'cooking' ? clamp(w.t / w.time) : 0;
      const note = w.state === 'stale' ? 'STALE' : w.state === 'cooking' ? 'COOKING' : w.state === 'empty' ? (name ? 'OUT' : 'EMPTY') : null;
      const barColor = w.state === 'cooking' ? '#d9d2c0' : share > 0.5 ? GREEN : share > 0.2 ? TURMERIC : RED;
      ctx.save();
      ctx.textBaseline = 'middle';
      if (L.small) {
        const left = c.left + 6, wid = c.w - 12, y = c.top + 111 - (T - 1) * 12;
        ctx.textAlign = 'center';
        ctx.font = `600 ${19 * T}px ${FONT}`;
        ctx.fillStyle = IVORY;
        fitText(ctx, name, c.x, y - 2, wid);
        bar(ctx, left, c.top + 119, wid, 5, share, barColor);
        if (note) plate(ctx, note, c.x, c.y, { size: 21, bg: w.state === 'stale' ? '#a51226' : '#23262a', alpha: 0.92 });
        else plate(ctx, String(w.portions), c.x + c.s * 0.36, c.y - c.s * 0.34, { size: 24, pad: 7 });
      } else {
        const left = c.left + 122, wid = c.w - 128;
        ctx.textAlign = 'left';
        ctx.fillStyle = IVORY;
        ctx.font = `600 ${21 * T}px ${FONT}`;
        const [one, ...rest] = name.split(' ');
        fitText(ctx, one, left, c.top + 24 - (T - 1) * 10, wid);
        if (rest.length) fitText(ctx, rest.join(' '), left, c.top + 45, wid);
        ctx.font = `700 ${(note ? 21 : 34) * T}px ${FONT}`;
        ctx.fillStyle = w.state === 'stale' ? '#ff8d8d' : note ? '#b9b3a5' : w.portions <= 2 ? TURMERIC : '#fff';
        fitText(ctx, note ?? String(w.portions), left, c.top + 74 + (T - 1) * 18, wid);
        if (!note && T < 1.15) pips(ctx, left + 34, c.top + 66, w, wid - 34);
        if (w.state !== 'empty') bar(ctx, left, c.top + 98 + (T - 1) * 32, wid, 8, share, barColor);
      }
      ctx.restore();
    }
  }
  function bar(ctx, x, y, w, h, share, color) {
    ctx.fillStyle = 'rgba(0,0,0,.6)';
    roundRect(ctx, x, y, w, h, 2);
    ctx.fill();
    if (share <= 0.01) return;
    ctx.fillStyle = color;
    ctx.fillRect(x + 1, y + 1, (w - 2) * share, h - 2);
  }
  function pips(ctx, x, y, w, wid) {
    const per = Math.ceil(w.portionsMax / 3), step = Math.min(8, wid / per);
    for (let i = 0; i < w.portionsMax; i++) {
      ellipse(ctx, x + (i % per) * step + 2, y + Math.floor(i / per) * 8, 2.8, 2.8);
      ctx.fillStyle = i < w.portions ? IVORY : 'rgba(255,255,255,.16)';
      ctx.fill();
    }
  }

  function drawChores(ctx) {
    const { chores } = state, C = L.chores, needs = choreNeeds(chores);
    plate(ctx, `${chores.plates.clean} PLATES`, L.plates.x, L.plates.y + 84, { size: 22, bg: chores.plates.clean ? '#23262a' : '#a51226' });
    const labels = {
      plates: chores.plates.dirty ? `WASH ${chores.plates.dirty}` : 'SINK',
      gas: chores.gas.level > 0 ? 'GAS' : 'NO GAS',
      bin: chores.bin.level >= chores.bin.max ? 'FULL' : 'BIN',
    };
    for (const [kind, [art, o]] of Object.entries(choreProps(chores))) {
      const c = C[kind], active = chores.active?.kind === kind;
      if (needs[kind] && !active) {
        ellipse(ctx, c.x, c.y, c.s * 0.55, c.s * 0.55);
        ctx.lineWidth = 7;
        ctx.strokeStyle = `rgba(226,50,63,${0.5 + 0.45 * Math.sin(time * 6)})`;
        ctx.stroke();
      }
      if (active) drawSprite(ctx, art, c.x + Math.sin(time * 30) * 1.6, c.y, c.s, o);
      for (const [share, color] of active ? [[1, 'rgba(0,0,0,.6)'], [chores.active.progress, TURMERIC]] : []) {
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.s * 0.49, -Math.PI / 2, -Math.PI / 2 + TAU * share);
        ctx.lineWidth = 11;
        ctx.strokeStyle = color;
        ctx.stroke();
      }
      plate(ctx, labels[kind], c.x, c.y + 48, { size: 21, max: 130, bg: needs[kind] ? '#a51226' : '#23262a' });
    }
  }

  // ---------- trays ----------

  function drawTray(ctx, i, id, amount) {
    const t = L.trays[i], dip = trayDip(i), bad = trayBad(i), k = 1 - dip * 0.05;
    ctx.save();
    ctx.translate(t.x + Math.sin(time * 60) * bad * 7, t.y + dip * 4);
    ctx.scale(k, k);
    ctx.save();
    ctx.scale(t.w / t.h, 1);
    drawSprite(ctx, 'tray_steel', 0, 0, t.h);
    ctx.restore();
    if (id && amount) drawSprite(ctx, INGREDIENTS[id].art, 0, -6, 96, { amount });
    if (bad > 0) {
      roundRect(ctx, -t.w / 2 + 4, -t.h / 2 + 4, t.w - 8, t.h - 8, 12);
      ctx.fillStyle = `rgba(200,16,46,${bad * 0.55})`;
      ctx.fill();
    }
    ctx.restore();
  }

  // ---------- the plate on the board ----------

  /** What drawVessel needs for a ticket, minus food still in the air. */
  function vesselOf(tk) {
    const dish = DISHES[tk.dishId], stage = tk.stages[tk.stageIndex];
    const pulled = tk.stages.findIndex((s) => s.type === 'timing');
    const foam = !dish.drink?.foam || pulled < 0 || tk.stageIndex < pulled ? 0
      : tk.stageIndex > pulled ? 1 : tk.timing.hits / stage.hits;
    return { items: tk.vessel.slice(0, tk.vessel.length - pending(`v${tk.id}`)), level: tk.fill?.level ?? 0, foam, plates: plateSet };
  }

  function cutsOf(tk) {
    let cuts = 0;
    for (const [i, s] of tk.stages.entries()) {
      if (i > tk.stageIndex) break;
      if (s.type === 'cook') cuts = 0;
      if (s.action === 'potong') cuts = i === tk.stageIndex ? tk.taps : s.result ? 0 : s.count;
    }
    return cuts;
  }

  function drawCuts(ctx, dish, tk) {
    const n = cutsOf(tk);
    if (!n || !tk.vessel.length || pending(`v${tk.id}`)) return;
    const cookedArts = tk.stages.filter((s) => s.type === 'cook').map((s) => s.result);
    const target = tk.vessel.find((v) => cookedArts.includes(v.art)) ?? tk.vessel.find((v) => v.art.startsWith('ayam')) ?? tk.vessel[0];
    const [x, y, size] = slotOf(dish, target.art);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.22);
    ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const cx = ((i + 1) / (n + 1) - 0.5) * size * 0.8, h = size * 0.34 * Math.sqrt(1 - (cx / (size * 0.52)) ** 2);
      for (const [dx, w, c] of [[0, 5, 'rgba(28,12,4,.72)'], [3, 1.6, 'rgba(255,240,214,.5)']]) {
        ctx.beginPath();
        ctx.moveTo(cx + dx, -h);
        ctx.lineTo(cx + dx + 2, h);
        ctx.lineWidth = w;
        ctx.strokeStyle = c;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawBoard(ctx, tk) {
    const V = L.vessel;
    if (!tk) { shown = null; return; }
    if (shown !== tk.id) { shown = tk.id; shownAt = time; tapShown = tk.taps; }
    const dish = DISHES[tk.dishId], stage = tk.stages[tk.stageIndex], o = vesselOf(tk);
    const arrive = easeOut(clamp((time - shownAt) / 0.18)), pulse = clamp(1 - (time - tapAt) / 0.16);
    tapShown = stage?.type === 'taps' ? lerp(tapShown, tk.taps, 0.3) : 0;
    const noPlate = !tk.hasPlate && state.chores.plates.clean === 0;

    ctx.save();
    ctx.globalAlpha = arrive * (noPlate ? 0.4 : 1);
    ctx.translate(V.x, V.y + (1 - arrive) * 26);
    const squash = stage?.type === 'taps' && !TOOLS[stage.action] ? 0.06 : 0.025;
    ctx.scale(1 + pulse * squash, 1 - pulse * squash);
    ctx.translate(-V.x, -V.y);
    drawVessel(ctx, dish, V.x, V.y, V.s, o);
    if (stage?.type === 'taps' && stage.result && GROWS.includes(stage.action)) {
      const [x, y, size] = slotOf(dish, stage.result), k = lerp(0.34, 1, clamp(tapShown / stage.count));
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(tapShown * 0.5);
      ctx.scale(k, k);
      drawSprite(ctx, stage.result, 0, 0, size, {});
      ctx.restore();
    }
    drawCuts(ctx, dish, tk);
    ctx.restore();

    const hotFood = tk.vessel.some((v) => tk.stages.some((s) => s.type === 'cook' && s.result === v.art));
    if (arrive === 1 && (hotFood || (dish.hot && o.level > 0.2))) drawSteam(ctx, V.x, V.y - 20, V.s * 0.3, time, 0.55);
    if (stage?.type === 'fill') drawPourStage(ctx, dish, tk, stage);
    if (stage?.type === 'timing') drawPull(ctx, dish, tk, stage);
    if (stage?.type === 'taps') drawTool(ctx, tk, stage, pulse);
  }

  function drawPourStage(ctx, dish, tk, stage) {
    const V = L.vessel, on = tk.fill.filling, s = 216;
    const color = POUR_COLORS[stage.liquid] ?? [214, 226, 230];
    const wob = on ? Math.sin(time * 22) * 0.8 : 0;
    const x = V.x - (on ? 104 : 118), y = V.y - (on ? 114 : 130);
    const tip = [x + KETTLE_TIP[0] * s, y + KETTLE_TIP[1] * s];
    if (stage.liquid === 'ais_kisar') {
      if (on) drawPour(ctx, V.x - 30, V.y - 190, V.x, V.y, color, time);
      return;
    }
    if (on) {
      drawPour(ctx, tip[0], tip[1], V.x + 34, V.y + 44, mix(color, dish.drink.liquid, 0.25), time);
    }
    drawSprite(ctx, 'k_kettle', x + wob, y, s);
    if (on && Math.random() < 0.12) fx.steam(V.x, V.y - 10, 0.3);
  }

  function drawPull(ctx, dish, tk, stage) {
    if (stage.action !== 'tarik') return;
    const V = L.vessel, age = time - hitAt, flow = age < 0.75, up = flow ? Math.sin((age / 0.75) * Math.PI) : 0;
    const swing = (tk.timing.pos - 0.5) * 34;
    const x = V.x - 60 - up * 56 + swing, y = V.y - 104 - up * 46;
    if (flow) drawPour(ctx, x + 26, y + 26, V.x, V.y + 6, dish.drink.liquid, time);
    drawSprite(ctx, 'k_mug', x, y, 118);
  }

  function drawTool(ctx, tk, stage, pulse) {
    const V = L.vessel, art = TOOLS[stage.action];
    if (!art) return;
    if (stage.action === 'kacau') {
      const a = tapShown * 2.3 + time * 0.25;
      ctx.save();
      ctx.translate(V.x + Math.cos(a) * 34, V.y + Math.sin(a) * 26);
      ctx.rotate(-2.5 + Math.sin(a) * 0.25); // bowl in the drink, handle toward the top left
      drawSprite(ctx, art, 0, 60, 220);
      ctx.restore();
    } else if (stage.action === 'potong') {
      ctx.save();
      ctx.translate(V.x + lerp(118, 30, pulse), V.y - lerp(56, 6, pulse));
      ctx.rotate(0.2);
      drawSprite(ctx, art, 0, 0, 230);
      ctx.restore();
    } else drawSprite(ctx, art, V.x + 34 + Math.sin(tapShown * 3) * 20, V.y - lerp(60, 0, pulse), 150);
  }

  function drawBell(ctx, ready) {
    const B = L.bell, age = time - bellAt, w = age < 0.3 ? Math.sin(age * 70) * (1 - age / 0.3) : 0;
    if (ready) {
      const p = 0.5 + 0.5 * Math.sin(time * 6);
      for (const [r, a] of [[0.72, 0.16], [0.63, 0.3], [0.56, 0.7]]) {
        ellipse(ctx, B.x, B.y, B.s * (r + p * 0.03), B.s * (r + p * 0.03));
        ctx.fillStyle = `rgba(95,212,106,${a * (0.5 + p * 0.5)})`;
        ctx.fill();
      }
    }
    if (!bellStill(ready)) drawSprite(ctx, 'prop_bell', B.x + w * 2, B.y, B.s * 0.94);
    plate(ctx, 'SERVE', B.x, B.y + 47, { size: 24, bg: ready ? '#2f7d3b' : '#23262a', fg: ready ? '#fff' : '#a9a395' });
  }

  function drawRain(ctx) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(HATCH.l, HATCH.t, HATCH.r - HATCH.l, HATCH.b - HATCH.t);
    ctx.clip();
    ctx.strokeStyle = 'rgba(214,228,240,.34)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 70; i++) {
      const seed = hash(`r${i}`) % 1000 / 1000, y = ((time * (1.6 + seed) + seed * 7) % 1) * 216 - 30, x = (i * 23.3 + seed * 40) % 1600;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6, y + 26 + seed * 16);
    }
    ctx.stroke();
    ctx.restore();
  }

  makeLayers();
  setFxQuality(1);

  return {
    fx, resize,
    /** The layer that is not on the page, so the router cannot free it. */
    free,
    /** Work to spread over the loading screen before the first draw(). */
    baseJobs: baseSteps.map((step) => () => step(layers.base.ctx)),
    /** Slow device: step 1 draws at stage resolution, step 2 also halves steam, bubbles and particles. */
    cheaper(step) {
      if (step === 2) return setFxQuality(0.5);
      capped = true;
      makeLayer('main');
      makeLayer('top');
      topDirty = false;
    },
    /** ui: { selected ticket, portionsOf(id), wellHints:Set } */
    draw(dt, { selected, portionsOf, wellHints }) {
      time += dt;
      const { ctx } = layers.main;
      ctx.clearRect(0, 0, 1600, 900);
      drawStill(selected, portionsOf);
      crowd.drawBack(ctx);
      if (state.twist === 'rain') drawRain(ctx); // people at the counter stand under the roof
      crowd.drawFront(ctx);
      if (state.queue) plate(ctx, `${state.queue} WAITING`, 1492, 196, { size: 22, bg: '#a51226', fg: '#fff' });
      drawBays(ctx, selected);
      drawWells(ctx, wellHints);
      drawChores(ctx);
      const trays = selected ? DISHES[selected.dishId].trays : [];
      for (const i of L.trays.keys()) if (!trayStill(i)) drawTray(ctx, i, trays[i], trays[i] && trayAmount(trays[i], portionsOf));
      drawBoard(ctx, selected);
      if (state.phase !== 'prep') drawBell(ctx, selected?.status === 'ready');
      fx.update(dt);
      fx.draw(ctx);
      for (const t of tags) plate(ctx, ...t);
      tags = [];
      drawTop(dt);
    },
    dipTray(i) { dipAt[i] = time; },
    shakeTray(i) { wrongAt[i] = time; },
    animateBay(i, kind) { bayAnim[i] = { at: time, kind }; },
    tapped() { tapAt = time; },
    pulled() { hitAt = time; },
    rang() { bellAt = time; },
    /** Add an ingredient that core has already accepted: from its tray or well to the pan or the plate. */
    flyItem({ x, y }, tk, itemId, bay) {
      const art = INGREDIENTS[itemId].art, from = [x, y - 6, 96];
      if (bay != null) {
        fly({ art, d: 0, key: `b${bay}`, from, to: baySpot(bay, PAN[state.bays[bay].type].raw), dur: 0.18,
          land: () => { const [bx, by] = baySpot(bay); fx.splash(bx, by, [206, 160, 84]); fx.steam(bx, by, 0.25); } });
      } else fly({ art, key: `v${tk.id}`, from, to: slotOf(DISHES[tk.dishId], art) });
    },
    flyPulled(bay, item) {
      const from = baySpot(bay, 0.7), base = { art: item.result, d: item.d, from, dur: 0.22 };
      if (item.wellIndex !== null) {
        const w = L.wells[item.wellIndex];
        fly({ ...base, key: `w${item.wellIndex}`, to: [w.x, w.y, w.s * 0.78] });
      } else {
        const tk = state.tickets.find((x) => x.id === item.ticketId);
        if (tk) fly({ ...base, key: `v${tk.id}`, to: slotOf(DISHES[tk.dishId], item.result) });
      }
    },
    /** Slide a finished plate to its customer. Core has already dropped the ticket, so the caller keeps it. */
    sendOff(tk) { ghosts.push({ t: 0, x: crowd.xOf(tk.id) ?? L.vessel.x, dish: DISHES[tk.dishId], o: vesselOf(tk) }); },
  };
}
