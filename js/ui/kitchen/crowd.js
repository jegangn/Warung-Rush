// The people at the serving hatch: one per order in front, the queue and the rush crowd behind.
// Core drops a ticket the moment it is served or lost; its customer stays here until they have walked out of sight.
import { drawSprite, forgetSprites, sprite } from '../../art/registry.js';
import { clamp } from '../../art/paint.js';
import { waitMood } from '../../core/mood.js';
import { CUSTOMERS, LOOKS } from '../../data/customers.js';

/** The opening in the wall, in stage pixels. People stand behind its lower edge. */
export const HATCH = { l: 12, r: 1388, t: 8, b: 194 };
export const PERSON = 184, FAR = 150, BUBBLE = 68;
/** person_far seeds, picked by eye so that neighbours differ. */
export const QUEUE_LOOKS = [1, 16, 3, 6, 4, 20, 2, 9], CROWD_LOOKS = [24, 13, 23, 30, 38, 33];

const FOOT = 199; // where the cut-off shoulders end, just below the edge
const SLOT = 229, ROW = 9; // widest slot; beyond ROW people the served ones make way at once
const GATHER = 8; // seconds before a rush in which the crowd builds up
const NEXT = { happy: 'calm', calm: 'restless', restless: 'angry' };
const STAY = { delighted: 0.95, happy: 0.9, sad: 0.95, angry: 0.8 };

const towards = (v, to, step) => (v < to ? Math.min(to, v + step) : Math.max(to, v - step));
const nearSide = (x) => (x < (HATCH.l + HATCH.r) / 2 ? HATCH.l - 100 : HATCH.r + 100);

export function createCrowd(state, { night }) {
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let row = [];     // at the counter, left to right: waiting, or showing what they think of the food
  let leaving = [];
  let queue = [], extras = [], gone = []; // far figures: { seed, x, to }
  let time = 0, painted = false, dim = 0, stepUp = null, seeds = 0;

  // ---------- faces ----------

  // A face takes long enough to paint to drop a frame, so at most one new one per frame; until then the old one stays.
  function ready(g, mood) {
    if (g.faces.has(mood)) return true;
    if (painted) return false;
    painted = true;
    sprite('person', PERSON, { who: g.who, mood }, 1);
    g.faces.add(mood);
    return true;
  }
  function warmNext() {
    for (const g of row) {
      if (painted) return;
      if (g.done) continue;
      if (NEXT[g.mood]) ready(g, NEXT[g.mood]);
      if (g.plated) ready(g, 'delighted');
    }
  }

  // ---------- coming and going ----------

  /** The customer's own look. When that face is here already: the free one nearest in sex, skin, age and headwear, so it still suits the name. */
  function lookOf(name) {
    const taken = new Set([...row, ...leaving].map((g) => g.who));
    if (!taken.has(name)) return name;
    const own = LOOKS[name], tint = (n) => LOOKS[n].skin.reduce((sum, v, i) => sum + Math.abs(v - own.skin[i]), 0) / 150;
    const far = (n) => (LOOKS[n].sex === own.sex ? 0 : 9) + (LOOKS[n].hat === own.hat ? 0 : 0.4) + Math.abs(LOOKS[n].age - own.age) + tint(n);
    return CUSTOMERS.filter((n) => !taken.has(n)).sort((a, b) => far(a) - far(b))[0] ?? name;
  }
  function arrive({ id, vip, customer }) {
    const g = { id, who: vip ? 'critic' : lookOf(customer), mood: 'happy', shown: null, faces: new Set(), x: null, from: stepUp, near: 0, size: stepUp === null ? 1 : 0.84, age: 0, done: 0 };
    stepUp = null;
    row.push(g);
  }
  function answer(id, mood, stay) {
    const g = row.find((r) => r.id === id);
    if (g) Object.assign(g, { mood, stay, done: 1e-6 });
  }
  // Six faces per person add up over a day; nobody else wears this look while they are here (lookOf).
  const forget = (g) => forgetSprites('person', JSON.stringify(g.who));
  function walkOut(g) {
    row.splice(row.indexOf(g), 1);
    if (still.matches) return forget(g);
    leaving.push(Object.assign(g, { to: nearSide(g.x), speed: g.mood === 'angry' ? 1300 : 760 }));
  }

  const pitch = () => Math.min(SLOT, (HATCH.r - HATCH.l) / Math.max(1, row.length));

  /** Places behind the front row: first the free end of the counter, then the gaps between people. */
  function queueSpots() {
    const p = pitch(), end = HATCH.l + row.length * p, spots = [];
    for (let x = end + 62; x < HATCH.r - 50; x += 104) spots.push(x);
    for (let i = row.length - 1; i > 0; i--) spots.push(HATCH.l + i * p);
    return spots;
  }
  const walkIn = (seed, to) => ({ seed, to, x: still.matches ? to : nearSide(to) });

  function moveFar(dt) {
    while (queue.length < state.queue) queue.push({ ...walkIn(QUEUE_LOOKS[seeds++ % QUEUE_LOOKS.length], HATCH.r), x: HATCH.r + 100 });
    while (queue.length > state.queue) gone.push(queue.pop());
    const spots = queueSpots();
    queue.forEach((f, i) => { f.to = spots[i] ?? HATCH.r - 60; });

    // The rush crowd gathers one by one before it starts, and drifts off after it.
    const want = state.rush ? CROWD_LOOKS.length : state.rushIn !== null && state.rushIn < GATHER ? Math.ceil((1 - state.rushIn / GATHER) * (CROWD_LOOKS.length - 1)) : 0;
    while (extras.length < want) {
      const i = extras.length;
      extras.push(walkIn(CROWD_LOOKS[i], HATCH.l + [0.9, 0.08, 0.66, 0.34, 0.79, 0.49][i] * (HATCH.r - HATCH.l)));
    }
    while (extras.length > want) gone.push(Object.assign(extras.pop(), { far: true }));

    for (const f of gone) f.to = nearSide(f.x);
    for (const [list, speed] of [[queue, 420], [extras, 240], [gone, 260]]) for (const f of list) f.x = still.matches ? f.to : towards(f.x, f.to, speed * dt);
    gone = gone.filter((f) => f.x !== f.to);
  }

  // ---------- drawing ----------

  // Blurred, and stretched down to the ledge so that nobody floats.
  function drawFar(ctx, f, s, top, moving) {
    const c = sprite('person_far', FAR, { seed: f.seed, night }, 1), cut = c.height * 0.94;
    const y = top - (moving && !still.matches ? Math.abs(Math.sin(time * 7 + f.seed)) * 3 : 0), h = s * 0.94;
    ctx.drawImage(c, 0, 0, c.width, cut, f.x - s / 2, y, s, h);
    ctx.drawImage(c, 0, cut - 2, c.width, 1, f.x - s / 2, y + h - 1, s, HATCH.b - y - h + 2);
  }

  function drawGuest(ctx, g) {
    if (ready(g, g.mood)) g.shown = g.mood;
    if (!g.shown || g.x === null) return;
    let up = 0, dx = 0, turn = 0;
    if (!still.matches) {
      const t = g.done;
      if (g.walking) up = Math.abs(Math.sin(g.age * 13)) * 7;
      else if (t) {
        if (g.mood === 'delighted') up = Math.abs(Math.sin(t * 9)) * 13 * clamp(1.15 - t);
        if (g.mood === 'happy') up = t < 0.35 ? Math.sin((t / 0.35) * Math.PI) * 9 : 0;
        if (g.mood === 'sad') { up = -11 * clamp(t / 0.3); turn = 0.03 * clamp(t / 0.3); }
        if (g.mood === 'angry') dx = Math.sin(t * 52) * 5 * clamp(1.1 - t);
      } else if (g.mood === 'restless') { turn = Math.sin(time * 2.6 + g.id) * 0.032; dx = Math.sin(time * 1.3 + g.id) * 4; }
      else if (g.mood === 'angry') dx = Math.sin(time * 46) * 1.7 * clamp(Math.sin(time * 3 + g.id) + 0.5);
    }
    const k = g.size * (1 + 0.05 * g.near);
    ctx.save();
    ctx.translate(g.x + dx, FOOT);
    ctx.rotate(turn);
    ctx.scale(k, k * (1 + up / PERSON)); // grows from the ledge, so the cut edge never shows
    drawSprite(ctx, 'person', 0, -PERSON / 2, PERSON, { who: g.who, mood: g.shown }, 1);
    ctx.restore();
  }

  function drawBubble(ctx, g) {
    if (g.shown !== g.mood) return;
    const pop = still.matches ? 1 : Math.min(1, g.done / 0.16), k = pop + Math.sin(pop * Math.PI) * 0.22;
    ctx.save();
    ctx.translate(g.x + 38, 66);
    ctx.scale(k, k);
    drawSprite(ctx, 'mood_bubble', 24, -26, BUBBLE, { mood: g.mood });
    ctx.restore();
  }

  function inHatch(ctx, draw) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(HATCH.l, HATCH.t, HATCH.r - HATCH.l, HATCH.b - HATCH.t);
    ctx.clip();
    draw();
    ctx.restore();
  }

  return {
    /** Everything core reports; the crowd picks out what it needs. */
    on(e) {
      if (e.type === 'queue_step') { // the first in line steps up to the counter, from where they stood
        const first = queue.shift();
        stepUp = first && first.x < HATCH.r ? first.x : null;
      }
      if (e.type === 'ticket_new') arrive(e);
      if (e.type === 'served') answer(e.id, e.mood, STAY[e.mood]);
      if (e.type === 'ticket_expired') answer(e.id, e.mood, 0.4);
    },

    /** Call once a frame, before the picture and the slips are drawn. */
    update(dt) {
      time += dt;
      painted = false;
      for (const g of [...row]) {
        const tk = state.tickets.find((t) => t.id === g.id);
        g.age += dt;
        if (g.done) g.done += dt;
        else if (tk) { g.mood = waitMood(tk.patience / tk.patienceMax); g.plated = tk.status === 'ready'; }
        if (g.done ? g.done > g.stay : !tk) walkOut(g);
      }
      // Too many at the counter: whoever has been served makes way.
      for (let g; row.length > ROW && (g = row.find((r) => r.done));) walkOut(g);

      const p = pitch(), chosen = row.find((g) => g.id === state.selected);
      row.forEach((g, i) => {
        g.to = HATCH.l + (i + 0.5) * p;
        g.near = towards(g.near, g === chosen || g.done ? 1 : 0, dt * 7);
        g.size = towards(g.size, 1, dt * 0.5);
        if (g.x === null) {
          if (!ready(g, g.mood)) return; // steps out from behind the wall once there is a face to show
          g.x = still.matches ? g.to : g.from ?? nearSide(g.to);
          g.speed = Math.max(480, Math.abs(g.to - g.x) / 0.5);
          g.coming = true;
        }
        g.x = still.matches ? g.to : towards(g.x, g.to, (g.coming ? g.speed : 900) * dt);
        g.walking = g.x !== g.to;
        if (!g.walking) g.coming = false;
      });
      for (const g of leaving) {
        g.age += dt;
        g.done += dt;
        g.walking = true;
        g.x = towards(g.x, g.to, g.speed * dt);
      }
      for (const g of leaving) if (g.x === g.to) forget(g);
      leaving = leaving.filter((g) => g.x !== g.to);
      moveFar(dt);
      dim = towards(dim, chosen ? 1 : 0, dt * 5);
      if (dt < 0.03) warmNext();
    },

    /** Where the slip of a ticket stands: { x: centre, w }. */
    spot(id) {
      const p = pitch(), i = row.findIndex((g) => g.id === id);
      return { x: HATCH.l + (i + 0.5) * p, w: p - 7 };
    },
    xOf: (id) => row.find((g) => g.id === id)?.x ?? null,

    drawBack(ctx) {
      inHatch(ctx, () => {
        for (const f of [...gone.filter((g) => g.far), ...extras]) drawFar(ctx, f, 122, 44, f.x !== f.to);
        for (const f of [...gone.filter((g) => !g.far), ...queue]) drawFar(ctx, f, FAR, 32, f.x !== f.to);
      });
    },
    drawFront(ctx) {
      const front = row.filter((g) => g.done || g.id === state.selected), behind = row.filter((g) => !front.includes(g));
      inHatch(ctx, () => {
        for (const g of leaving) { drawGuest(ctx, g); drawBubble(ctx, g); }
        for (const g of [...behind.filter((b) => b.walking), ...behind.filter((b) => !b.walking)]) drawGuest(ctx, g);
        if (dim) {
          ctx.fillStyle = `rgba(22,13,7,${0.15 * dim})`;
          ctx.fillRect(HATCH.l, HATCH.t, HATCH.r - HATCH.l, HATCH.b - HATCH.t);
        }
        for (const g of front) drawGuest(ctx, g);
      });
      for (const g of row) if (g.done) drawBubble(ctx, g);
    },
  };
}
