// Technique cards: a paper recipe card the first time the player meets a way of cooking. One at a time, clock stopped.
import { APPLIANCES, INGREDIENTS, TECHNIQUES } from '../../data/index.js';
import { TAU, clamp, lerp } from '../../art/paint.js';
import { drawSprite } from '../../art/registry.js';
import { drawBay, drawVessel, drawWell } from '../../art/compose.js';
import { canvasEl, el, onTap } from '../widgets.js';
import { CUE_WORDS, panRing, plate, TOOLS } from './scene.js';

const W = 380, H = 300, GREEN = '#5fd46a';

// Drawn at the kitchen's own sizes and scaled down, so the pictures come from the sprite cache.
function fit(g, size, draw, x = W / 2, y = H / 2, to = 236) {
  g.save();
  g.translate(x, y);
  g.scale(to / size, to / size);
  draw();
  g.restore();
}
const beat = (t, period) => (t % period) / period;

/** Demos by technique. `about` says what the player just met: { dish, stage, vessel, level } | { type, result } | { batchId } | { dish, labels }. */
function demo(key, g, t, about, L) {
  const { dish, stage } = about, V = L.vessel.s, S = L.bays[0].s;
  const pan = (type, item, over) => fit(g, S, () => { drawBay(g, { type, item }, APPLIANCES[type], 0, 0, S, t); over?.(S * 0.575); });
  if (CUE_WORDS[key]) {
    const { type, result } = about, k = beat(t, 1.7), hit = k > 0.62, r = S * 0.575;
    const rock = hit ? Math.sin((k - 0.62) * 60) * (1 - k) * 0.16 : 0;
    g.save();
    g.translate(W / 2, H / 2);
    g.rotate(rock);
    g.translate(-W / 2, -H / 2);
    pan(type, { state: 'cooking', result, contents: [], t: 1, time: 1, d: 0.5 }, () => {
      if (hit) return;
      panRing(g, type, 0, 0, r * (1.07 - 0.72 * k), 1, '#fff', 11);
      plate(g, CUE_WORDS[key], 0, 0, { size: 46, bg: '#c8102e', fg: '#fff', pad: 16 });
    });
    g.restore();
  } else if (key === 'cook') {
    const k = beat(t, 3.4) * 1.45, done = k >= 1;
    pan(stage.appliance, { state: 'cooking', result: stage.result, contents: [], t: 1, time: 1, d: done ? 1 : 0.5 }, (r) => {
      panRing(g, stage.appliance, 0, 0, r, 1, 'rgba(10,11,12,.72)', 12);
      panRing(g, stage.appliance, 0, 0, r, done ? 1 : k, done ? GREEN : '#ece4d2', done ? 15 : 10);
    });
  } else if (key === 'fill') {
    const k = clamp(beat(t, 3) * 1.3), level = k * stage.target;
    fit(g, V, () => drawVessel(g, dish, 0, 0, V, { level }), W * 0.4);
    g.fillStyle = '#dfe6e6';
    g.fillRect(292, 50, 40, 200);
    g.fillStyle = `rgb(${dish.drink.liquid})`;
    g.fillRect(292, 250 - level * 200, 40, level * 200);
    g.fillStyle = 'rgba(47,141,66,.7)';
    g.fillRect(292, 250 - (stage.target + stage.tol) * 200, 40, stage.tol * 400);
    g.lineWidth = 4;
    g.strokeStyle = '#7d868b';
    g.strokeRect(292, 50, 40, 200);
  } else if (key === 'timing') {
    const k = 1 - Math.abs(1 - beat(t, 2.4) * 2), near = Math.abs(k - 0.5) < stage.zone;
    fit(g, V, () => drawVessel(g, dish, 0, 0, V, { level: 0.8, foam: 0.6 }), W / 2, 122, 210);
    g.fillStyle = '#2a2d30';
    g.fillRect(50, 240, 280, 36);
    g.fillStyle = near ? GREEN : '#37a350';
    g.fillRect(50 + 280 * (0.5 - stage.zone), 240, 560 * stage.zone, 36);
    g.fillStyle = '#fff';
    g.fillRect(46 + 280 * k, 236, 9, 44);
  } else if (key === 'taps') {
    const k = beat(t, 0.8), down = clamp(1 - k / 0.3), art = TOOLS[stage.action];
    fit(g, V, () => {
      drawVessel(g, dish, 0, 0, V * (1 + down * 0.03), { items: about.vessel, level: about.level });
      if (stage.result) drawSprite(g, stage.result, 0, 0, (dish.plating[stage.result]?.[2] ?? 0.3) * V * (1 + down * 0.06));
      if (art) drawSprite(g, art, lerp(96, 40, down), lerp(-50, 0, down), { potong: 230, kacau: 220, tumbuk: 150 }[stage.action]);
    });
  } else if (key === 'add') {
    const items = stage.items.slice(0, 3), n = Math.floor(t / 1.1) % (items.length + 1), k = clamp(beat(t, 1.1) * 2.2), size = 96;
    items.forEach((id, i) => {
      const x = 62, y = 56 + i * 94;
      drawSprite(g, 'tray_steel', x, y, 84);
      drawSprite(g, INGREDIENTS[id].art, x, y, 70);
      if (i > n || (i === n && k <= 0)) return;
      const q = i === n ? 1 - (1 - k) ** 3 : 1, a = i * 2.2;
      items[i] = [INGREDIENTS[id].art, lerp(x, 252 + Math.cos(a) * 34, q), lerp(y, 150 + Math.sin(a) * 30, q)];
    });
    if (stage.target === 'pan') fit(g, S, () => drawBay(g, { type: stage.appliance, item: null }, APPLIANCES[stage.appliance], 0, 0, S, t), 252, 150, 216);
    else fit(g, V, () => drawVessel(g, dish, 0, 0, V), 252, 150, 216);
    for (const it of items) if (Array.isArray(it)) drawSprite(g, it[0], it[1], it[2], size);
  } else if (key === 'batch') {
    const left = 4 - Math.floor(beat(t, 4) * 5), well = L.wells[0].s;
    fit(g, well, () => drawWell(g, { batchId: about.batchId, state: left ? 'ready' : 'empty', portions: left, portionsMax: 5 }, 0, 0, well), W / 2, 138, 200);
    plate(g, left ? String(left) : 'HABIS', W / 2, 264, { size: 30, bg: left ? '#23262a' : '#a51226' });
  } else if (key === 'chores') {
    const k = clamp(beat(t, 2.6) * 1.3), s = L.chores.plates.s;
    fit(g, s, () => {
      drawSprite(g, 'prop_sink', 0, 0, s, { amount: k < 1 ? 0.67 : 0 });
      g.beginPath();
      g.arc(0, 0, s * 0.49, -Math.PI / 2, -Math.PI / 2 + TAU * k);
      g.lineWidth = 10;
      g.strokeStyle = '#f0b22c';
      g.stroke();
    }, W / 2, H / 2, 210);
  }
}

/** The mods card shows the docket itself, with the red words on it. */
const docket = ({ dish, labels }) => el('div', { class: 'card-docket' }, el('b', null, dish.short), labels.map((l) => el('em', null, l)));

export function createCards({ root, layout, app, onOpen }) {
  const queue = []; // [key, about]
  let shown = null, t = 0;
  const seen = (key) => app.save.seen.techniques.includes(key);

  function ok() {
    if (!shown || t < 0.35) return; // a tap meant for the kitchen must not turn the card away unread
    app.audio.play('page');
    shown.veil.remove();
    shown = null;
  }
  function open(key, about) {
    markSeen(app, [key]);
    const { title, text } = TECHNIQUES[key];
    const picture = key === 'mods' ? docket(about) : canvasEl(W, H);
    const button = onTap(el('button', { class: 'card-ok', 'data-action': 'card-ok' }, 'OK'), ok);
    const veil = el('div', { class: 'k-veil dark' }, el('section', { class: 'tech-card', role: 'dialog', 'aria-label': title, 'data-card': key },
      el('div', { class: 'card-picture' }, picture.canvas ?? picture), el('div', { class: 'card-text' }, el('h2', null, title), el('p', null, text), button)));
    root.append(veil);
    shown = { key, about, veil, ctx: picture.ctx };
    t = 0;
    app.audio.play('page');
    onOpen();
  }

  return {
    get open() { return !!shown; },
    ok,
    /** Ask for a card. Cards already seen or waiting are ignored. */
    want(key, about = {}) {
      if (TECHNIQUES[key] && !seen(key) && !queue.some(([k]) => k === key)) queue.push([key, about]);
    },
    /** `may`: this is a good moment to stop the kitchen. */
    update(dt, may) {
      while (may && !shown && queue.length) {
        const [key, about] = queue.shift();
        if (!seen(key)) open(key, about);
      }
      if (!shown) return;
      t += dt;
      if (!shown.ctx) return;
      shown.ctx.clearRect(0, 0, W, H);
      demo(shown.key, shown.ctx, t, shown.about, layout);
    },
  };
}

/** Remember that cards need not be shown again. */
export function markSeen(app, keys, intro = []) {
  const { seen } = app.save, join = (a, b) => [...new Set([...a, ...b])];
  app.commit({ ...app.save, seen: { ...seen, techniques: join(seen.techniques, keys), intro: join(seen.intro, intro) } });
}
