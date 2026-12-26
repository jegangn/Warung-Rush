// One service (a day at the stall) as a deterministic simulation.
// The UI reads `state` every frame, calls the action methods, and drains events for sound and effects.
import { makeRng } from './rng.js';
import { resolveStages, modPrice, modItems } from './recipe.js';
import { orderGrade, payFor, tipFor, dayRating, medalFor, sen } from './grading.js';
import { serveMood } from './mood.js';
import { FAV_CHANCE, HEART_TIP, STAR_PAY } from './loyalty.js';

const STEP = 0.05;
const MAX_DT = 1;
const EPS = 1e-6;

const FIRST_TICKET = 2;
const PLATE_RETURN = 12;
const GAS_BURN = 1 / 150;
const FILL_LIMIT = 1.08;
const FINE = 10;
const FINE_EVERY = 10;
const ENDLESS_LIVES = 3;
const QUEUE_MAX = 4;
const QUEUE_STEP = 1.2;
const RUSH_SPEED = 1 / 0.55; // how much faster orders come in a rush
const RUSH_WARN = 8;
const RUSH_PAY = 1.5;
const RUSH_MIN_SERVED = 1;
const ENDLESS_RUSH = { first: 60, every: 90, len: 25 };

const DEFAULT_DAY = { twist: null, duration: 180, spawn: [8, 11], maxTickets: 4, rushes: [], modChance: 0.15 };
const DEFAULT_KITCHEN = { bays: [], wells: 0, freshMul: 1, portionsBonus: 0, cookMul: 1, patienceMul: 1, plates: 8, gasMul: 1, tipMul: 1, helper: 0, hearts: {}, stars: {} };

export function createService({ day, venue, menu, kitchen, mode = 'normal', seed = 1, hintsOff = false, data }) {
  day = { ...DEFAULT_DAY, ...day };
  kitchen = { ...DEFAULT_KITCHEN, ...kitchen };
  const { APPLIANCES, INGREDIENTS, BATCHES, DISHES, CUSTOMERS } = data;
  const rng = makeRng(seed);
  const practice = mode === 'practice';
  const endless = mode === 'endless';
  const timed = !practice && !endless;
  const twist = practice ? null : day.twist ?? null;
  const dishes = menu.map(id => DISHES[id]).filter(Boolean);

  const emptyWell = batchId => ({ batchId, state: 'empty', t: 0, time: 0, portions: 0, portionsMax: 0, fresh: 0, freshMax: 0 });

  const state = {
    phase: 'prep', t: 0, duration: timed ? day.duration : null, rush: false, rushLeft: 0, rushIn: null, twist, mode,
    tickets: [], selected: null, queue: 0,
    bays: kitchen.bays.map(type => ({ type, item: null })),
    wells: Array.from({ length: kitchen.wells }, () => emptyWell(null)),
    chores: {
      plates: { clean: kitchen.plates, dirty: 0, max: kitchen.plates },
      gas: { level: 1 },
      bin: { level: 0, max: 6 },
      active: null,
    },
    stats: { served: 0, sempurna: 0, sedap: 0, bolehlah: 0, gagal: 0, expired: 0, earnings: 0, tips: 0, fines: 0, streak: 0, bestStreak: 0,
      happy: 0, sad: 0, angry: 0, rushes: 0, rushesClean: 0, rushBonus: 0, criticsWon: 0, friends: {}, perfects: {} },
    result: null,
  };
  const { chores, stats, tickets, bays, wells } = state;

  let events = [];
  const emit = (type, payload) => { events.push({ type, ...payload }); };

  let ticketNo = 0;
  let spawnTimer = FIRST_TICKET;
  let kenduriDone = 0;
  let criticDone = false;
  let queueT = 0;
  let rushNo = 0, rushEnd = 0, rushWarned = false, rushServed = 0, rushClean = true; // rushNo: the next one
  let choreTime = 0, choreT = 0;
  let gasLowSent = false;
  let fineT = 0;
  const helperT = { wash: 0, gas: 0, bin: 0 };
  const returning = []; // seconds until each served plate comes back dirty

  const live = () => state.phase === 'open' || state.phase === 'closing';
  const ticketById = id => tickets.find(t => t.id === id);
  const selectedTicket = () => live() ? ticketById(state.selected) : undefined;
  const stageOf = tk => tk.stages[tk.stageIndex];
  const artOf = id => INGREDIENTS[id]?.art ?? id;

  // ---------- bin and plates ----------

  function binHasRoom() {
    if (chores.bin.level < chores.bin.max) return true;
    emit('bin_full');
    return false;
  }
  function addToBin() {
    if (!practice) chores.bin.level = Math.min(chores.bin.max, chores.bin.level + 1);
    emit('binned');
  }
  function takePlate(tk) {
    if (!tk.hasPlate) {
      if (!practice) {
        if (chores.plates.clean <= 0) { emit('plates_out'); return false; }
        chores.plates.clean--;
      }
      tk.hasPlate = true;
    }
    return true;
  }
  function dropPlate(tk) {
    if (tk.hasPlate && !practice) chores.plates.dirty++;
    tk.hasPlate = false;
  }

  // ---------- tickets ----------

  const cookable = id => {
    const at = BATCHES[id]?.cookAt;
    return !at || at === 'well' || kitchen.bays.includes(at);
  };

  function rollMods(dish) {
    const r = rng.next();
    let n = r < day.modChance ** 2 ? 2 : r < day.modChance ? 1 : 0;
    let pool = dish.mods.filter(m => modItems(m).every(cookable));
    const picked = [];
    while (n-- > 0 && pool.length) {
      const m = rng.pick(pool);
      picked.push(m.id);
      const touched = [m.item, m.with].filter(Boolean);
      pool = pool.filter(o => o !== m && !touched.includes(o.item) && !touched.includes(o.with));
    }
    return picked;
  }

  function spawn({ vip = false, customer = rng.pick(CUSTOMERS), table = 1 + rng.int(12) } = {}) {
    const favourite = !vip && dishes.find(d => d.id === data.REGULARS?.[customer]?.fav);
    const fav = !!favourite && rng.next() < FAV_CHANCE;
    const dish = fav ? favourite : rng.weighted(dishes.map(d => ({
      d, w: (venue?.crowd?.[d.category] ?? 1) * (twist === 'rain' && (d.hot || d.category === 'soup') ? 3 : 1),
    }))).d;
    const mods = rollMods(dish);
    const patience = dish.patience * kitchen.patienceMul * (vip ? 0.8 : 1);
    const no = ++ticketNo;
    const tk = {
      id: no, no, dishId: dish.id, mods, customer, table, vip, fav,
      patience, patienceMax: patience, stages: resolveStages(dish, mods), stageIndex: 0,
      status: 'new', need: [], added: [], bay: null, vessel: [],
      fill: null, taps: 0, timing: null,
      mistakes: 0, grades: [], raw: false, hasPlate: false, burns: 0,
    };
    beginStage(tk);
    tickets.push(tk);
    emit('ticket_new', { id: no, dishId: dish.id, mods, vip, fav, customer });
  }

  function beginStage(tk) {
    const s = stageOf(tk);
    Object.assign(tk, { need: [], added: [], taps: 0, timing: null, status: tk.hasPlate ? 'working' : 'new' });
    if (!s) { tk.status = 'ready'; return; }
    if (s.type === 'add') {
      if (!s.items.length) { tk.stageIndex++; beginStage(tk); return; } // a request removed everything
      tk.need = [...s.items];
    } else if (s.type === 'fill') tk.fill = { level: 0, filling: false };
    else if (s.type === 'timing') tk.timing = { pos: 0, hits: 0, phase: 0 };
    else if (s.type === 'cook') {
      if (tk.bay === null) tk.status = 'needs_bay';
      else startCook(tk, bays[tk.bay].item.contents);
    }
  }

  /** `grade` is what the stage reports; `record` is false when its grades are already on the ticket. */
  function finishStage(tk, grade, record = true) {
    if (record) tk.grades.push(grade);
    emit('stage_done', { id: tk.id, grade });
    tk.stageIndex++;
    beginStage(tk);
  }

  function restart(tk) {
    Object.assign(tk, { stageIndex: 0, vessel: [], bay: null, fill: null, grades: Array(tk.burns).fill('bad') });
    beginStage(tk);
  }

  function removeTicket(tk) {
    tickets.splice(tickets.indexOf(tk), 1);
    if (state.selected === tk.id) state.selected = null;
  }

  function expire(tk) {
    if (tk.bay !== null) { bays[tk.bay].item = null; addToBin(); }
    dropPlate(tk);
    removeTicket(tk);
    stats.expired++;
    stats.angry++;
    stats.streak = 0;
    rushClean = false;
    emit('ticket_expired', { id: tk.id, dishId: tk.dishId, customer: tk.customer, mood: 'angry' });
  }

  // ---------- bays ----------

  const freeBay = type => bays.findIndex(b => b.type === type && !b.item);
  const newItem = o => ({ ticketId: null, wellIndex: null, contents: [], result: null, t: 0, time: 0, d: 0, state: 'loading', zone: 'raw', actions: [], cue: null, ...o });

  function light(i, { time, actions = [], ...rest }) {
    bays[i].item = newItem({ ...rest, time: time * kitchen.cookMul, state: 'cooking', actions: actions.map(a => ({ ...a, status: 'pending' })) });
    emit('cook_start', { bay: i });
  }
  function startCook(tk, contents) {
    const { time, actions, result } = stageOf(tk);
    light(tk.bay, { ticketId: tk.id, contents, result, time, actions });
    tk.status = 'cooking';
  }
  function gradeCook(item, grade) { ticketById(item.ticketId)?.grades.push(grade); }

  function stepBay(bay, i, dt) {
    const item = bay.item;
    if (item?.state !== 'cooking') return;
    const a = APPLIANCES[bay.type];
    if (a.gas && !practice) {
      if (chores.gas.level <= 0) return; // flame is out
      chores.gas.level -= dt * GAS_BURN / kitchen.gasMul * (twist === 'gas' ? 2 : 1);
    }
    const windows = a.perfectWindow + a.okWindow;
    const T = item.time;
    item.t = Math.min(item.t + dt, T + windows + EPS * 2);
    const burnt = item.t > T + windows + EPS;
    item.zone = item.t < 0.8 * T - EPS ? 'raw' : item.t < T - EPS ? 'under'
      : item.t <= T + a.perfectWindow + EPS ? 'perfect' : burnt ? 'burnt' : 'over';
    item.d = item.t < T ? item.t / T : Math.min(2, 1 + (item.t - T) / windows);

    item.cue = null;
    for (const act of item.actions) {
      const age = item.t - act.at * T;
      if (act.status === 'pending' && age >= -EPS) { act.status = 'active'; emit('cue', { bay: i, kind: act.kind }); }
      if (act.status !== 'active') continue;
      if (age >= a.cueWindow - EPS || burnt) {
        act.status = 'missed';
        gradeCook(item, 'bad');
        emit('cue_missed', { bay: i });
      } else item.cue ??= { kind: act.kind, left: a.cueWindow - age, total: a.cueWindow };
    }
    if (item.wellIndex !== null) wells[item.wellIndex].t = item.t;
    if (burnt) { item.state = 'burnt'; emit('burnt', { bay: i }); }
  }

  function hitCue(item, i) {
    const act = item.actions.find(x => x.status === 'active');
    const grade = item.cue.left >= item.cue.total * 0.4 - EPS ? 'perfect' : 'ok';
    act.status = grade;
    item.cue = null; // an overlapping cue shows again on the next step
    gradeCook(item, grade);
    emit('cue_hit', { bay: i, grade });
    return { ok: true, what: 'cue', grade };
  }

  function pull(bay, i) {
    const { item } = bay;
    const grade = item.zone === 'perfect' ? 'perfect' : 'ok';
    bay.item = null;
    emit('pulled', { bay: i, zone: item.zone });
    if (item.wellIndex !== null) fillWell(item.wellIndex);
    else {
      const tk = ticketById(item.ticketId);
      tk.vessel.push({ art: item.result, d: item.d });
      tk.bay = null;
      finishStage(tk, grade);
    }
    return { ok: true, what: 'pull', grade };
  }

  function binBurnt(bay) {
    if (!binHasRoom()) return { ok: false, what: 'bin' };
    const { item } = bay;
    bay.item = null;
    addToBin();
    if (item.wellIndex !== null) wells[item.wellIndex] = emptyWell(wells[item.wellIndex].batchId);
    else {
      const tk = ticketById(item.ticketId);
      tk.burns++;
      restart(tk);
    }
    return { ok: true, what: 'bin' };
  }

  // ---------- wells ----------

  function stockWell(i, batchId) {
    const portions = BATCHES[batchId].portions + kitchen.portionsBonus;
    const fresh = BATCHES[batchId].freshFor * kitchen.freshMul;
    wells[i] = { batchId, state: 'ready', t: 0, time: 0, portions, portionsMax: portions, fresh, freshMax: fresh };
  }
  function fillWell(i) {
    stockWell(i, wells[i].batchId);
    emit('batch_ready', { well: i });
  }
  function stepWell(w, i, dt) {
    if (w.state === 'cooking' && BATCHES[w.batchId].cookAt === 'well') {
      w.t += dt;
      if (w.t >= w.time - EPS) fillWell(i);
    } else if (w.state === 'ready' && !practice) {
      w.fresh = Math.max(0, w.fresh - dt);
      if (w.fresh <= EPS) { w.state = 'stale'; emit('batch_stale', { well: i }); }
    }
  }
  const oldestWellOf = batchId => wells
    .filter(w => w.batchId === batchId && w.state === 'ready' && w.portions > 0)
    .sort((a, b) => a.fresh - b.fresh)[0];

  function binWell(i) {
    const w = live() ? wells[i] : null;
    if ((w?.state !== 'ready' && w?.state !== 'stale') || !binHasRoom()) return { ok: false };
    wells[i] = emptyWell(w.batchId);
    addToBin();
    return { ok: true };
  }

  // ---------- chores ----------

  function doChore(kind, helper = false) {
    if (kind === 'plates') { chores.plates.clean += chores.plates.dirty; chores.plates.dirty = 0; }
    if (kind === 'gas') { chores.gas.level = 1; gasLowSent = false; }
    if (kind === 'bin') chores.bin.level = 0;
    emit('chore_done', { kind, helper });
  }

  function stepChores(dt) {
    if (chores.active) {
      choreT += dt;
      chores.active.progress = Math.min(1, choreT / choreTime);
      if (choreT >= choreTime - EPS) { doChore(chores.active.kind); chores.active = null; }
    }
    for (let i = returning.length - 1; i >= 0; i--) {
      if ((returning[i] -= dt) <= EPS) { returning.splice(i, 1); chores.plates.dirty++; }
    }
    // Counts seconds while `on` holds, fires once per `every`.
    const helperTick = (key, on, every, fn) => {
      helperT[key] = on ? helperT[key] + dt : 0;
      if (helperT[key] >= every - EPS) { helperT[key] = 0; fn(); }
    };
    helperTick('wash', kitchen.helper >= 1 && chores.plates.dirty > 0, 4, () => {
      chores.plates.dirty--;
      chores.plates.clean++;
      emit('chore_done', { kind: 'plates', helper: true });
    });
    helperTick('gas', kitchen.helper >= 2 && chores.gas.level <= 0, 3, () => doChore('gas', true));
    helperTick('bin', kitchen.helper >= 2 && chores.bin.level >= chores.bin.max, 3, () => doChore('bin', true));
  }

  function stepGas() {
    const { gas } = chores;
    if (gas.level <= 0.15 && !gasLowSent) { gasLowSent = true; emit('gas_low'); }
    if (gas.level < 0) { gas.level = 0; emit('gas_out'); }
  }

  function stepInspector(dt) {
    const { plates, bin } = chores;
    const dirtyKitchen = bin.level >= bin.max || (plates.clean === 0 && plates.dirty > 0);
    fineT = dirtyKitchen ? fineT + dt : 0;
    if (fineT >= FINE_EVERY - EPS) { fineT = 0; stats.fines += FINE; emit('fine', { amount: FINE }); }
  }

  // ---------- clock ----------

  function stepTickets(dt) {
    for (const tk of [...tickets]) {
      if (tk.fill?.filling) {
        tk.fill.level += stageOf(tk).rate * dt;
        if (tk.fill.level >= FILL_LIMIT) { tk.fill.filling = false; finishStage(tk, 'bad'); }
      }
      if (tk.timing) {
        tk.timing.phase = (tk.timing.phase + stageOf(tk).speed * dt) % 2;
        tk.timing.pos = 1 - Math.abs(1 - tk.timing.phase);
      }
      if (mode === 'santai' || practice) continue;
      tk.patience = Math.max(0, tk.patience - dt);
      if (tk.patience <= EPS) expire(tk);
    }
  }

  function nextGap() {
    const [lo, hi] = day.spawn;
    return (lo + rng.next() * (hi - lo))
      * (twist === 'festival' ? 0.85 : 1)
      * (endless ? Math.max(0.45, 0.97 ** stats.served) : 1);
  }

  // ---------- rush hour ----------

  function rushAt(n) {
    if (endless) return { start: ENDLESS_RUSH.first + n * ENDLESS_RUSH.every, len: ENDLESS_RUSH.len };
    const r = timed && day.rushes[n];
    return r ? { start: r.at * day.duration, len: r.len } : null;
  }

  function stepRush() {
    if (state.rush) {
      state.rushLeft = Math.max(0, rushEnd - state.t);
      if (state.rushLeft <= EPS) endRush();
    }
    const next = rushAt(rushNo);
    state.rushIn = next && Math.max(0, next.start - state.t);
    if (!next) return;
    if (!rushWarned && state.rushIn <= RUSH_WARN + EPS) { rushWarned = true; emit('rush_soon', { in: state.rushIn }); }
    if (state.rush || state.rushIn > EPS) return;
    rushNo++;
    rushEnd = next.start + next.len;
    rushWarned = false;
    rushServed = 0;
    rushClean = true;
    Object.assign(state, { rush: true, rushLeft: next.len });
    emit('rush_start', { len: next.len });
    const after = rushAt(rushNo);
    state.rushIn = after && after.start - state.t;
  }

  function endRush() {
    const clean = rushClean && rushServed >= RUSH_MIN_SERVED;
    const bonus = clean ? sen(RUSH_PAY * rushServed) : 0;
    Object.assign(state, { rush: false, rushLeft: 0 });
    stats.rushes++;
    if (clean) stats.rushesClean++;
    stats.rushBonus = sen(stats.rushBonus + bonus);
    stats.tips = sen(stats.tips + bonus);
    emit('rush_end', { clean, bonus, served: rushServed });
  }

  // ---------- arrivals ----------

  const railHasRoom = () => tickets.length < day.maxTickets;

  function stepQueue(dt) {
    queueT = state.queue && railHasRoom() ? queueT + dt : 0;
    if (queueT < QUEUE_STEP - EPS) return;
    queueT = 0;
    state.queue--;
    emit('queue_step');
    spawn();
  }

  /** Nobody comes in after this: the rush is over and the queue goes home. Safe to call twice. */
  function closeDoors() {
    if (state.rush) endRush();
    state.rushIn = null;
    if (state.queue) emit('queue_left', { n: state.queue });
    state.queue = 0;
  }

  function stepSpawns(dt) {
    if (!dishes.length) return;
    if (practice) {
      if (!tickets.length && (spawnTimer -= dt) <= EPS) { spawn(); spawnTimer = 1; }
      return;
    }
    stepRush();
    if (timed) {
      if (twist === 'kenduri' && kenduriDone < 2 && state.t >= [0.35, 0.7][kenduriDone] * day.duration) {
        kenduriDone++;
        const party = { customer: rng.pick(CUSTOMERS), table: 1 + rng.int(12) };
        for (let i = 0; i < 3; i++) spawn(party);
      }
      // The critic does not queue: the first free slot after half time is theirs.
      if (twist === 'critic' && !criticDone && state.t >= day.duration / 2 && railHasRoom()) { criticDone = true; spawn({ vip: true }); }
    }
    stepQueue(dt);
    spawnTimer -= dt * (state.rush ? RUSH_SPEED : 1);
    if (spawnTimer > EPS) return;
    if (!state.queue && railHasRoom()) spawn();
    else if (state.queue < QUEUE_MAX) { state.queue++; emit('queue_join'); }
    else return; // no room to stand either: they come as soon as there is
    spawnTimer = nextGap();
  }

  function endDay() {
    closeDoors();
    state.phase = 'done';
    state.selected = null;
    tickets.length = 0;
    chores.active = null;
    const rating = dayRating(stats);
    state.result = {
      rating, medal: medalFor(rating),
      earnings: stats.earnings, tips: stats.tips, fines: stats.fines,
      total: Math.max(0, sen(stats.earnings + stats.tips - stats.fines)),
      stats: { ...stats },
    };
    emit('day_end', { result: state.result });
  }

  function step(dt) {
    state.t += dt;
    stepChores(dt);
    wells.forEach((w, i) => stepWell(w, i, dt));
    bays.forEach((b, i) => stepBay(b, i, dt));
    stepGas();
    stepTickets(dt);
    if (twist === 'inspector') stepInspector(dt);
    if (state.phase === 'open') stepSpawns(dt);

    if (timed && state.phase === 'open' && state.t >= day.duration - EPS) {
      state.phase = 'closing';
      closeDoors();
      emit('closing');
    }
    if (state.phase === 'closing' && !tickets.length) endDay();
    if (endless && stats.gagal + stats.expired >= ENDLESS_LIVES) endDay();
  }

  // ---------- public ----------

  return {
    state,
    /** What this service was created with (menu, kitchen, data...), for the bot and debugging. */
    config: { day, venue, menu, kitchen, mode, data },

    update(dt) {
      let left = Math.min(MAX_DT, dt > 0 ? dt : 0);
      while (left > EPS && live()) {
        step(Math.min(STEP, left));
        left -= STEP;
      }
    },

    drainEvents() {
      const out = events;
      events = [];
      return out;
    },

    setWellBatch(i, batchId) {
      if (state.phase !== 'prep' || !wells[i] || (batchId && !BATCHES[batchId])) return { ok: false };
      if (batchId) stockWell(i, batchId);
      else wells[i] = emptyWell(null);
      return { ok: true };
    },

    open() {
      if (state.phase !== 'prep') return { ok: false };
      state.phase = 'open';
      stepRush(); // a rush in the first seconds is announced at once
      return { ok: true };
    },

    selectTicket(id) {
      if (id !== null && !ticketById(id)) return { ok: false };
      state.selected = id;
      return { ok: true };
    },

    addItem(ingredientId) {
      const fail = reason => ({ ok: false, reason });
      const tk = selectedTicket();
      if (!tk) return fail('no_ticket');
      const s = stageOf(tk);
      if (s?.type !== 'add') return fail('not_add');
      const k = tk.need.indexOf(ingredientId);
      if (k < 0) {
        tk.mistakes++;
        emit('wrong_item', { id: tk.id, item: ingredientId });
        return fail('wrong');
      }
      const isBatch = INGREDIENTS[ingredientId]?.source === 'batch';
      const well = isBatch ? oldestWellOf(ingredientId) : null;
      if (isBatch && !well) return fail('no_portion');
      const bay = s.target === 'pan' ? tk.bay ?? freeBay(s.appliance) : null;
      if (bay === -1) return fail('no_bay');
      if (!takePlate(tk)) return fail('no_plate');

      if (well && --well.portions === 0) {
        well.state = 'empty';
        emit('well_empty', { well: wells.indexOf(well) });
      }
      tk.need.splice(k, 1);
      tk.added.push(ingredientId);
      tk.status = 'working';
      if (bay !== null) {
        tk.bay = bay;
        bays[bay].item ??= newItem({ ticketId: tk.id });
        bays[bay].item.contents.push(artOf(ingredientId));
      } else tk.vessel.push({ art: artOf(ingredientId), d: 1 });
      emit('item_added', { id: tk.id, item: ingredientId, bay });
      if (!tk.need.length) finishStage(tk, 'perfect');
      return { ok: true };
    },

    tapBay(i) {
      const none = { ok: false, what: 'none' };
      const bay = live() ? bays[i] : null;
      if (!bay) return none;
      if (!bay.item) {
        const tk = selectedTicket();
        if (tk?.status !== 'needs_bay' || stageOf(tk).appliance !== bay.type) return none;
        if (!takePlate(tk)) return { ...none, reason: 'no_plate' };
        const contents = tk.vessel.map(v => v.art);
        tk.vessel = [];
        tk.bay = i;
        startCook(tk, contents);
        return { ok: true, what: 'start' };
      }
      const { item } = bay;
      if (item.state === 'loading') return none;
      if (item.state === 'burnt') return binBurnt(bay);
      if (item.cue) return hitCue(item, i);
      if (item.zone === 'raw') return { ok: false, what: 'too_early' };
      return pull(bay, i);
    },

    fillStart() {
      const tk = selectedTicket();
      if (!tk || stageOf(tk)?.type !== 'fill' || tickets.some(t => t.fill?.filling) || !takePlate(tk)) return { ok: false };
      tk.fill.filling = true;
      tk.status = 'working';
      return { ok: true };
    },

    // Acts on the ticket being poured, which need not be the selected one any more.
    fillStop() {
      const tk = tickets.find(t => t.fill?.filling);
      if (!tk) return { ok: false };
      const { target, tol } = stageOf(tk);
      const off = Math.abs(tk.fill.level - target) - EPS;
      const grade = off <= tol ? 'perfect' : off <= 2 * tol ? 'ok' : 'bad';
      tk.fill.filling = false;
      finishStage(tk, grade);
      return { ok: true, grade };
    },

    tap() {
      const tk = selectedTicket();
      const s = tk && stageOf(tk);
      if (s?.type !== 'taps' || !takePlate(tk)) return { ok: false, done: false };
      tk.status = 'working';
      if (++tk.taps < s.count) return { ok: true, done: false };
      if (s.result) {
        const reshapes = ['cook', 'taps'].includes(tk.stages[tk.stageIndex - 1]?.type) && tk.vessel.length;
        tk.vessel.push({ art: s.result, d: reshapes ? tk.vessel.pop().d : 1 });
      }
      finishStage(tk, 'perfect');
      return { ok: true, done: true };
    },

    hit() {
      const tk = selectedTicket();
      const s = tk && stageOf(tk);
      if (s?.type !== 'timing' || !takePlate(tk)) return { ok: false, done: false };
      const off = Math.abs(tk.timing.pos - 0.5) - EPS;
      const grade = off <= s.zone ? 'perfect' : off <= 2 * s.zone ? 'ok' : 'bad';
      tk.status = 'working';
      tk.grades.push(grade);
      const done = ++tk.timing.hits >= s.hits;
      if (done) {
        const hits = tk.grades.slice(-s.hits);
        finishStage(tk, ['bad', 'ok', 'perfect'].find(g => hits.includes(g)), false);
      }
      return { ok: true, grade, done };
    },

    serve(id = state.selected) {
      const tk = live() ? ticketById(id) : null;
      if (tk?.status !== 'ready') return { ok: false };
      const grade = orderGrade(tk);
      const price = DISHES[tk.dishId].price + modPrice(DISHES[tk.dishId], tk.mods);
      const pay = payFor(price * (1 + STAR_PAY * (kitchen.stars[tk.dishId] ?? 0)), grade, tk.vip);
      const tipMul = kitchen.tipMul * (1 + HEART_TIP * (tk.vip ? 0 : kitchen.hearts[tk.customer] ?? 0)); // the critic is nobody's regular
      const tip = tipFor(pay, grade, tk.patience / tk.patienceMax, stats.streak, tipMul, hintsOff);
      const counted = tk.vip && grade !== 'sempurna' ? 'gagal' : grade; // the critic accepts nothing less than perfect
      const mood = serveMood(counted);
      stats.served++;
      const felt = mood === 'delighted' ? 'happy' : mood;
      stats[felt]++;
      if (felt === 'happy' && !tk.vip) stats.friends[tk.customer] = (stats.friends[tk.customer] ?? 0) + 1;
      rushServed++;
      if (counted === 'gagal') rushClean = false;
      stats[counted]++;
      if (counted === 'sempurna') stats.perfects[tk.dishId] = (stats.perfects[tk.dishId] ?? 0) + 1;
      if (tk.vip && counted === 'sempurna') stats.criticsWon++;
      stats.earnings = sen(stats.earnings + pay);
      stats.tips = sen(stats.tips + tip);
      stats.streak = grade === 'sempurna' ? stats.streak + 1 : 0;
      stats.bestStreak = Math.max(stats.bestStreak, stats.streak);
      if (tk.hasPlate && !practice) returning.push(PLATE_RETURN);
      removeTicket(tk);
      emit('served', { id: tk.id, dishId: tk.dishId, grade, pay, tip, mood, customer: tk.customer });
      return { ok: true, grade, pay, tip };
    },

    binWork(id = state.selected) {
      const tk = live() ? ticketById(id) : null;
      if (!tk?.hasPlate || !binHasRoom()) return { ok: false };
      if (tk.bay !== null) {
        if (bays[tk.bay].item.state === 'burnt') tk.burns++;
        bays[tk.bay].item = null;
      }
      addToBin();
      dropPlate(tk);
      restart(tk);
      return { ok: true };
    },

    startBatch(i, batchId) {
      const w = live() ? wells[i] : null;
      const batch = BATCHES[batchId];
      if (!w || !batch) return { ok: false };
      if (w.state !== 'empty' && w.state !== 'stale') return { ok: false, reason: 'busy' };
      const bay = batch.cookAt === 'well' ? null : freeBay(batch.cookAt);
      if (bay === -1) return { ok: false, reason: 'no_bay' };
      if (w.state === 'stale' && !binWell(i).ok) return { ok: false, reason: 'busy' };
      wells[i] = { ...emptyWell(batchId), state: 'cooking', time: batch.cookTime * kitchen.cookMul };
      if (bay !== null) {
        const art = artOf(batchId);
        light(bay, { wellIndex: i, contents: [art], result: art, time: batch.cookTime, actions: batch.actions });
      }
      return { ok: true };
    },

    binWell,

    choreStart(kind) {
      const { plates, gas, bin } = chores;
      const time = {
        plates: plates.dirty > 0 && Math.max(1, 0.4 * plates.dirty),
        gas: gas.level < 1 && 2,
        bin: bin.level > 0 && 1.5,
      }[kind];
      if (!live() || !time || chores.active) return { ok: false };
      choreTime = time;
      choreT = 0;
      chores.active = { kind, progress: 0 };
      return { ok: true };
    },

    choreStop() {
      if (!chores.active) return { ok: false };
      chores.active = null;
      return { ok: true };
    },

    finish() {
      if (state.phase === 'done' || timed) return { ok: false };
      endDay();
      return { ok: true };
    },
  };
}
