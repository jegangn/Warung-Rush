// Headless player: proves days are winnable and drives the live game in browser tests.
// botStep decides one action at a time from the public state, as a person tapping the screen would.
import { makeRng } from './rng.js';
import { batchesOf } from './recipe.js';

const DEFAULTS = { tapDelay: 0.35, reaction: 0.3, mistakeRate: 0 };
const DT = 0.05;

/**
 * Take at most one action. Call it once before every `service.update`, with the same `bot` object ({} to begin with).
 * opts: { tapDelay, reaction, mistakeRate } in simulated seconds.
 */
export function botStep(service, bot, opts) {
  const o = { ...DEFAULTS, ...opts };
  const { state, config } = service;
  if (state.phase === 'done') return;
  if (state.phase === 'prep') {
    prepList(config).forEach((id, i) => service.setWellBatch(i, id));
    service.open();
    return;
  }
  bot.rng ??= makeRng(1);
  bot.next ??= 0;

  // Letting go of a pour is timed by eye, not by the next free tap.
  const pouring = state.tickets.find(t => t.fill?.filling);
  if (pouring && pouring.fill.level + pouring.stages[pouring.stageIndex].rate * DT / 2 >= bot.aim) {
    service.fillStop();
    bot.next = state.t + o.tapDelay;
    return;
  }
  if (state.t < bot.next - 1e-6) return;
  // Hands full with a pour or a chore: only the pans still get attention.
  const acted = tendBays(service, o) || (!pouring && !state.chores.active
    && (serveReady(service) || doChores(service) || tendWells(service) || cookNext(service, bot, o)));
  if (acted) bot.next = state.t + o.tapDelay;
}

/** Plays to the end. Returns the result; practice and endless are finished at `maxSeconds`. */
export function runBot(service, opts = {}) {
  const { state } = service;
  const maxSeconds = opts.maxSeconds ?? (state.duration ?? 600) + 240;
  const bot = {};
  while (state.phase !== 'done' && state.t < maxSeconds) {
    botStep(service, bot, opts);
    service.update(DT);
  }
  service.finish();
  return state.result;
}

// ---------- what batch food is wanted ----------

/** Batches of this menu, most wanted first. */
function menuBatches({ menu, venue, kitchen, data }) {
  const want = new Map();
  for (const id of menu) {
    const dish = data.DISHES[id];
    const base = dish.stages.flatMap(s => s.items ?? []);
    for (const b of batchesOf(dish, data.INGREDIENTS)) {
      const at = data.BATCHES[b].cookAt;
      if (at !== 'well' && !kitchen.bays.includes(at)) continue;
      want.set(b, (want.get(b) ?? 0) + (venue?.crowd?.[dish.category] ?? 1) * (base.includes(b) ? 1 : 0.1));
    }
  }
  return [...want].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}

function prepList(config) {
  const batches = menuBatches(config);
  return batches.length ? Array.from({ length: config.kitchen.wells }, (_, i) => batches[i % batches.length]) : [];
}

const byUrgency = state => [...state.tickets].sort((a, b) => a.patience - b.patience || a.id - b.id);

const batchesLeft = (tk, data) =>
  [...tk.need, ...tk.stages.slice(tk.stageIndex + 1).flatMap(s => s.items ?? [])].filter(i => data.BATCHES[i]);

const portionsOf = (state, id) =>
  state.wells.reduce((n, w) => n + (w.batchId === id && w.state === 'ready' ? w.portions : 0), 0);
const isCooking = (state, id) => state.wells.some(w => w.batchId === id && w.state === 'cooking');

// ---------- actions, most urgent first; each returns true when it acted ----------

function tendBays(service, { reaction }) {
  for (const [i, { item }] of service.state.bays.entries()) {
    if (!item || item.state === 'loading') continue;
    if (item.state === 'burnt') { if (service.tapBay(i).ok) return true; continue; }
    const due = item.cue ? item.cue.total - item.cue.left >= reaction : item.t >= item.time + reaction;
    if (due && service.tapBay(i).ok) return true;
  }
  return false;
}

function serveReady(service) {
  const tk = byUrgency(service.state).find(t => t.status === 'ready');
  return !!tk && service.serve(tk.id).ok;
}

function doChores(service) {
  const { plates, gas, bin } = service.state.chores;
  if (gas.level < 0.12) return service.choreStart('gas').ok;
  if (bin.level >= bin.max - 1) return service.choreStart('bin').ok;
  if (plates.clean <= 1 && plates.dirty > 0) return service.choreStart('plates').ok;
  return false;
}

function tendWells(service) {
  const { state, config } = service;
  const queue = byUrgency(state);
  const wantedBy = queue.map(tk => batchesLeft(tk, config.data));
  const free = state.wells.findIndex(w => w.state === 'empty' || w.state === 'stale');

  // Food that tickets are waiting for.
  for (const [rank, wanted] of wantedBy.entries()) {
    for (const id of wanted) {
      if (portionsOf(state, id) || isCooking(state, id)) continue;
      if (free >= 0) {
        if (service.startBatch(free, id).ok) return true;
        continue; // no bay for it yet
      }
      // Every well is taken: give up the one whose food is wanted latest, never one this ticket or an earlier one needs.
      const lastRank = w => { const r = wantedBy.findIndex(l => l.includes(w.batchId)); return r < 0 ? Infinity : r; };
      const victims = state.wells.map((w, i) => ({ i, w, r: lastRank(w) }))
        .filter(v => v.w.state === 'ready' && v.r > rank)
        .sort((a, b) => (a.r === b.r ? a.w.portions - b.w.portions : b.r > a.r ? 1 : -1));
      if (victims.length && service.binWell(victims[0].i).ok) return true;
    }
  }

  // Stock up ahead of demand.
  if (free >= 0 && state.phase === 'open') {
    const id = menuBatches(config).find(b => portionsOf(state, b) <= 2 && !isCooking(state, b));
    if (id && service.startBatch(free, id).ok) return true;
  }
  return false;
}

/** Advance the most urgent ticket that can move. */
function cookNext(service, bot, o) {
  const { state, config: { data } } = service;
  const freeBay = type => state.bays.some(b => b.type === type && !b.item);

  for (const tk of byUrgency(state)) {
    const s = tk.stages[tk.stageIndex];
    if (!s || tk.status === 'cooking') continue;
    if (!tk.hasPlate && state.chores.plates.clean === 0) continue;

    let item;
    if (s.type === 'add') {
      const missing = tk.need.filter(i => data.BATCHES[i] && !portionsOf(state, i));
      item = tk.need.find(i => !missing.includes(i));
      if (s.target === 'pan') {
        // Never hold a pan while waiting for food that has to be cooked in that same pan.
        if (tk.bay === null && (missing.length || !freeBay(s.appliance))) continue;
        const stuck = !item && missing.some(i => data.BATCHES[i].cookAt === s.appliance && !isCooking(state, i) && !freeBay(s.appliance));
        if (stuck && service.binWork(tk.id).ok) return true;
      }
      if (!item) continue;
    }
    if (s.type === 'cook' && !freeBay(s.appliance)) continue;

    if (state.selected !== tk.id) return service.selectTicket(tk.id).ok;

    const slip = bot.rng.next() < o.mistakeRate;
    switch (s.type) {
      case 'add': {
        const wrong = slip && data.DISHES[tk.dishId].trays.find(i => !tk.need.includes(i));
        service.addItem(wrong || item);
        return true;
      }
      case 'cook':
        return service.tapBay(state.bays.findIndex(b => b.type === s.appliance && !b.item)).ok;
      case 'fill':
        bot.aim = s.target + (slip ? s.tol * (1 + 2 * bot.rng.next()) : 0);
        return service.fillStart().ok;
      case 'taps':
        return service.tap().ok;
      case 'timing':
        // Waits, eyes on the marker, until it is well inside the zone.
        return (slip || Math.abs(tk.timing.pos - 0.5) <= s.zone * 0.7) && service.hit().ok;
    }
  }
  return false;
}
