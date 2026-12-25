// The first day's guide. Each step is worked out from the service state, so it can never get ahead of the player or behind.
// While a step waits for its action the clock stands still and only the ringed thing answers.
import { BATCHES, DISHES, INGREDIENTS } from '../../data/index.js';
import { el, onTap } from '../widgets.js';
import { TRAY_KEYS } from './input.js';

const LESSONS = ['nasi_lemak', 'teh_tarik'];
const STOCK = ['nasi', 'sambal'];
/** Technique cards the guide makes unnecessary. */
export const COACHED = ['add', 'fill', 'timing', 'batch'];
export const canCoach = (menu) => LESSONS.every((id) => menu.includes(id));

/** A seed whose first two orders are the two lessons. `make(seed)` returns a fresh service. */
export function lessonSeed(make) {
  for (let seed = 1; seed < 400; seed++) {
    const s = make(seed), { tickets } = s.state;
    s.open();
    for (let t = 0; t < 40 && tickets.length < 2; t++) s.update(1);
    if (LESSONS.every((id, i) => tickets[i]?.dishId === id)) return seed;
  }
  return 1; // the guide still works: it waits for each dish to come up
}

const GRADES = {
  sempurna: 'Sempurna: every step was right, so you get full price and a tip.',
  sedap: 'Sedap: one small slip, so a little less money. No slips earns Sempurna.',
  bolehlah: 'Boleh lah: a few slips, so half the price. No slips earns Sempurna.',
  gagal: 'Gagal: too many slips, so no pay. You will do better on the next one.',
};

// ---------- pencil work ----------

const SVG = 'http://www.w3.org/2000/svg';
const path = (cls, parent) => {
  const p = document.createElementNS(SVG, 'path');
  p.setAttribute('class', cls);
  parent.append(p);
  return p;
};
const draw = (points) => `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`;

/** A loop drawn round a box by hand: a little uneven, and its ends cross. */
function loop({ l, t, r, b }) {
  const cx = (l + r) / 2, cy = (t + b) / 2, pts = [];
  for (let i = 0; i <= 64; i++) {
    const a = -2.1 + (i / 60) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = 1 + (i / 64 - 0.5) * 0.05 + Math.sin(a * 3 + 1) * 0.012;
    pts.push([cx + Math.sign(c) * Math.abs(c) ** 0.55 * ((r - l) / 2) * k, cy + Math.sign(s) * Math.abs(s) ** 0.55 * ((b - t) / 2) * k]);
  }
  return draw(pts);
}

// Where the line from the middle of a box toward (x, y) leaves that box.
function edge({ l, t, r, b }, x, y) {
  const cx = (l + r) / 2, cy = (t + b) / 2, dx = x - cx, dy = y - cy;
  const k = Math.min((r - l) / 2 / (Math.abs(dx) || 1e-6), (b - t) / 2 / (Math.abs(dy) || 1e-6));
  return [cx + dx * k, cy + dy * k];
}

function arrow(from, to) {
  const [x0, y0] = edge(from, (to.l + to.r) / 2, (to.t + to.b) / 2), [ex, ey] = edge(to, x0, y0);
  const len = Math.hypot(ex - x0, ey - y0) || 1, ux = (ex - x0) / len, uy = (ey - y0) / len;
  const x1 = ex - ux * 8, y1 = ey - uy * 8, bow = len * 0.2;
  const mx = (x0 + x1) / 2 - uy * bow, my = (y0 + y1) / 2 + ux * bow, a = Math.atan2(y1 - my, x1 - mx);
  const barb = (d) => `M${x1} ${y1}L${x1 - Math.cos(a + d) * 26} ${y1 - Math.sin(a + d) * 26}`;
  return `M${x0} ${y0}Q${mx} ${my} ${x1} ${y1}${barb(0.5)}${barb(-0.45)}`;
}

const grow = ({ l, t, r, b }, n) => ({ l: l - n, t: t - n, r: r + n, b: b + n });
const hit = (a, b) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
const around = (x, y, w, h) => ({ l: x - w / 2, r: x + w / 2, t: y - h / 2, b: y + h / 2 });

// ---------- the guide ----------

/** onDone() runs once, when the lessons are over or skipped. `paused()` hands input back to the pause menu. */
export function createCoach({ root, service, onDone, paused }) {
  const { state } = service;
  const art = document.createElementNS(SVG, 'svg');
  art.setAttribute('class', 'coach-art');
  art.setAttribute('viewBox', '0 0 1600 900');
  const lines = ['under', 'over'].map((k) => path(k, art)), arrows = ['under', 'over'].map((k) => path(`arrow ${k}`, art));
  const note = el('div', { class: 'coach-note', role: 'status', 'aria-live': 'polite' });
  const skip = onTap(el('button', { class: 'coach-skip', 'data-action': 'skip-tutorial' }, 'Skip tutorial'), () => finish());
  root.append(art, note, skip);

  let lesson = 0, grade = null, bye = 0, drawn = '', said = '', told = false, over = false;
  let step = {};

  // { say, at: selector to ring, hit: selectors that answer (default: at), avoid, keys, hold, runs, free }
  function think() {
    if (state.phase === 'prep') {
      const id = STOCK.find((b) => !state.wells.some((w) => w.batchId === b));
      if (id === STOCK[0]) return { say: 'Selamat pagi! First, fill a well with nasi.', at: `.prep-batch[data-batch="${id}"]` };
      if (id) return { say: `Good. Now the ${BATCHES[id].name.toLowerCase()}.`, at: `.prep-batch[data-batch="${id}"]` };
      return { say: 'That is enough for today. Turn the sign: buka kedai!', at: '.open-sign' };
    }
    if (grade) return { say: `${GRADES[grade.kind]} Tap the note.`, at: '.k-note.stays', done: true };
    if (bye) return { say: "You're on your own. Selamat berniaga!", runs: 1, free: true };
    if (lesson >= LESSONS.length) return { say: 'Your turn. Cook the next docket by yourself.', runs: 1, free: true };

    const dish = DISHES[LESSONS[lesson]], i = state.tickets.findIndex((t) => t.dishId === dish.id), tk = state.tickets[i];
    if (!tk) return lesson ? { say: 'The next docket is on its way...', runs: 3 } : { say: 'Open for business. Here comes the first order...', runs: 1 };
    if (state.selected !== tk.id) return { say: lesson ? `${dish.name}! Tap the docket to start.` : `Your first order: ${dish.name.toLowerCase()}. Tap the docket.`, at: `.docket[data-ticket="${tk.id}"]`, keys: [`${i + 1}`] };
    if (tk.status === 'ready') return { say: lesson ? 'Nice foam. Ring the bell!' : 'Siap! Ring the bell to serve it.', at: '[data-action="serve"]' };

    const stage = tk.stages[tk.stageIndex], where = dish.drink ? 'glass' : 'leaf';
    if (stage.type === 'add') {
      const name = INGREDIENTS[tk.need[0]].name, tray = (id) => `.k-tray[data-tray="${id}"]`;
      return {
        say: !tk.added.length ? `Tap ${name} to put it ${dish.drink ? 'in' : 'on'} the ${where}. Any order works.` : tk.need.length === 1 ? `Last one: ${name}.` : `Now ${name}.`,
        at: tray(tk.need[0]), hit: tk.need.map(tray).join(), keys: tk.need.map((id) => TRAY_KEYS[dish.trays.indexOf(id)]),
      };
    }
    const main = { at: '.work-slip .knob', hit: '.work-slip .knob, [aria-label="Work on this dish"]', avoid: '.work-slip', hold: true };
    if (stage.type === 'fill') return { ...main, say: 'Hold TUANG to pour. Let go when it reaches the green line.', runs: +tk.fill.filling };
    const left = stage.hits - tk.timing.hits;
    return { ...main, say: tk.timing.hits ? `Bagus! ${left} more.` : 'Now tarik! Tap when the white marker is in the green.', runs: 1 };
  }

  const box = (node) => {
    const o = root.getBoundingClientRect(), k = 1600 / o.width, r = node.getBoundingClientRect();
    return { l: (r.left - o.left) * k, r: (r.right - o.left) * k, t: (r.top - o.top) * k, b: (r.bottom - o.top) * k };
  };

  function place(target) {
    const w = note.offsetWidth, h = note.offsetHeight;
    const lines2 = (d) => [...lines, ...arrows].forEach((p, i) => p.setAttribute('d', d[i >> 1]));
    let spot = around(Math.max(14 + w / 2, 365), 370, w, h); // beside the stove, clear of the pans
    if (target) {
      // `keep` is what the note and its arrow stay out of: the ringed thing, or the whole slip when its gauge must be seen
      const ring = grow(target, 10), keep = step.avoid ? box(root.querySelector(step.avoid)) : ring, avoid = [keep, box(skip)];
      const cx = (ring.l + ring.r) / 2, cy = (ring.t + ring.b) / 2, gap = 84;
      const lean = Math.sign(800 - cx) * 150;
      const fit = (x, y) => around(Math.min(1586 - w / 2, Math.max(14 + w / 2, x)), Math.min(886 - h / 2, Math.max(14 + h / 2, y)), w, h);
      const spots = [fit(cx + lean, keep.t - gap - h / 2), fit(cx + lean, keep.b + gap + h / 2), fit(keep.l - gap - w / 2, cy), fit(keep.r + gap + w / 2, cy)];
      spot = spots.find((s) => avoid.every((a) => !hit(grow(s, 12), a))) ?? spots[0];
      lines2([loop(ring), arrow(spot, keep)]);
    } else lines2(['', '']);
    note.style.left = `${spot.l}px`;
    note.style.top = `${spot.t}px`;
  }

  // ---------- only the ringed thing answers ----------

  const always = '.coach-skip, .pause-key, .k-veil';
  const guiding = () => !over && !step.free && !paused();
  const answers = (node) => !!node.closest?.(always) || (!!step.at && !!node.closest?.(step.hit ?? step.at));
  function nudge() {
    art.classList.remove('nudge');
    void art.getBoundingClientRect(); // restart the animation
    art.classList.add('nudge');
  }
  function onPointer(e) {
    if (!guiding()) return;
    const inNote = () => {
      const r = note.getBoundingClientRect(), g = grade?.node.getBoundingClientRect();
      return [r, g].some((q) => q && e.clientX >= q.left - 12 && e.clientX <= q.right + 12 && e.clientY >= q.top - 12 && e.clientY <= q.bottom + 12);
    };
    if (answers(e.target)) return;
    e.stopPropagation();
    e.preventDefault();
    if (e.type !== 'pointerdown') return;
    if (step.done && inNote()) next();
    else nudge();
  }
  function onKey(e) {
    if (!guiding() || e.ctrlKey || e.metaKey || e.altKey) return;
    const key = e.key.toUpperCase(), go = e.code === 'Enter' || e.code === 'Space';
    if (key === 'TAB' || key === 'P' || key === 'ESCAPE' || step.keys?.includes(key)) return;
    if (go && document.activeElement?.closest(always)) return;
    if (e.code === 'Space' && step.hold) return; // hold and beat have their own handlers
    e.stopImmediatePropagation();
    if (!go || e.repeat) return;
    e.preventDefault();
    if (step.done) next();
    else if (step.at && !step.hold) root.querySelector(step.at)?.click();
  }
  root.addEventListener('pointerdown', onPointer, true);
  root.addEventListener('click', onPointer, true);
  window.addEventListener('keydown', onKey, true);

  function next() {
    grade.node.drop();
    grade = null;
    lesson++;
  }
  function leave() {
    if (over) return;
    over = true;
    grade?.node.drop();
    root.removeEventListener('pointerdown', onPointer, true);
    root.removeEventListener('click', onPointer, true);
    window.removeEventListener('keydown', onKey, true);
    for (const n of [art, note, skip]) n.remove();
  }
  function tell() {
    if (!told) onDone();
    told = true;
  }
  function finish() {
    tell();
    leave();
  }

  return {
    leave,
    get over() { return over; },
    /** True while the player is led by the hand (not in the free order). */
    get guiding() { return !over && !step.free; },
    /** How fast the game clock runs now: 0 while the step waits. */
    get speed() { return over || state.phase === 'prep' ? 1 : step.runs ?? 0; },
    /** An order was served; `node` is its grade note, which stays up until the player has read about it. */
    served(kind, node) {
      if (over) return;
      if (lesson < LESSONS.length) grade = { kind, node };
      else { node?.drop(); this.freeDone(); } // no note when the same one is still up
    },
    /** The free order was served or lost. */
    freeDone() {
      if (over || lesson < LESSONS.length || bye) return;
      tell();
      bye = 3.5;
    },
    /** Call after the frame is drawn, so that new controls can be found. */
    update(dt) {
      if (over) return;
      if (state.phase === 'done') return leave();
      if (bye && (bye -= dt) <= 0) return finish();
      step = think();
      // Nobody runs out of patience while they are being taught
      if (!step.free) for (const t of state.tickets) t.patience = t.patienceMax;
      if (step.say !== said) {
        said = step.say;
        note.textContent = said;
        note.classList.remove('fresh');
        void note.offsetWidth;
        note.classList.add('fresh');
      }
      const node = step.at && root.querySelector(step.at), target = node && box(node);
      const key = `${said}|${target ? Object.values(target).map(Math.round) : ''}`;
      if (key !== drawn) { drawn = key; place(target); }
    },
    resize() { drawn = ''; },
  };
}
