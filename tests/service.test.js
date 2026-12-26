import { test, expect, describe } from 'bun:test';
import { createService } from '../js/core/service.js';
import { kitchenConfig } from '../js/core/progress.js';
import { data, DAYS, VENUES, newSave } from './fixtures.js';

const DAY = { ...DAYS[0], duration: 100, spawn: [1000, 1000], maxTickets: 3, modChance: 0 };

function make(menu, { day = {}, kitchen = {}, venue = VENUES[0], batches = [], ...rest } = {}) {
  const sv = createService({ day: { ...DAY, ...day }, venue, menu: [].concat(menu), seed: 1, data,
    kitchen: { ...kitchenConfig(newSave(), venue), ...kitchen }, ...rest });
  batches.forEach((b, i) => sv.setWellBatch(i, b));
  return sv;
}
function run(sv, secs, dt = 0.05) { for (let i = Math.round(secs / dt); i > 0; i--) sv.update(dt); }
/** Opened, with the first ticket on the rail and selected. */
function start(menu, opts) {
  const sv = make(menu, opts);
  sv.open();
  run(sv, 2.05);
  sv.selectTicket(sv.state.tickets[0].id);
  sv.drainEvents();
  return sv;
}
const tk = sv => sv.state.tickets[0];
const addAll = sv => { for (const i of [...tk(sv).need]) expect(sv.addItem(i)).toEqual({ ok: true }); };
const types = sv => sv.drainEvents().map(e => e.type);
const count = (list, x) => list.filter(y => y === x).length;
/** Mee goreng in the wok, cooking just started (T = 10). */
const cooking = opts => { const sv = start('mee_goreng', { day: { duration: 500 }, ...opts }); addAll(sv); return sv; };
/** Quick nasi lemak without waiting: used where only the serve matters. */
const NL = { batches: ['sambal'] };

describe('phases', () => {
  test('prep → open → closing → done', () => {
    const sv = make('nasi_lemak', { ...NL, day: { duration: 10 } });
    run(sv, 5);
    expect(sv.state).toMatchObject({ phase: 'prep', t: 0, duration: 10 });
    expect(sv.state.wells[0]).toMatchObject({ batchId: 'sambal', state: 'ready', portions: 8, portionsMax: 8, fresh: 100, freshMax: 100 });
    expect(sv.open()).toEqual({ ok: true });
    expect(sv.open().ok).toBe(false);
    expect(sv.setWellBatch(1, 'sambal').ok).toBe(false);
    run(sv, 10.1);
    expect(sv.state.phase).toBe('closing');
    sv.selectTicket(tk(sv).id);
    addAll(sv);
    expect(sv.serve().ok).toBe(true);
    run(sv, 0.1);
    expect(sv.state.phase).toBe('done');
    expect(sv.state.result).toMatchObject({ rating: 1, medal: 3, earnings: 5, fines: 0 });
    expect(sv.state.result.total).toBeCloseTo(5 + sv.state.stats.tips);
    const ev = sv.drainEvents();
    expect(ev.at(-1)).toEqual({ type: 'day_end', result: sv.state.result });
    expect(ev.some(e => e.type === 'closing')).toBe(true);
    expect(sv.drainEvents()).toEqual([]);
  });

  test('a prep well can be cleared again', () => {
    const sv = make('nasi_lemak', NL);
    sv.setWellBatch(0, null);
    expect(sv.state.wells[0]).toMatchObject({ batchId: null, state: 'empty', portions: 0 });
    expect(sv.setWellBatch(9, 'sambal').ok).toBe(false);
    expect(sv.setWellBatch(0, 'nope').ok).toBe(false);
  });

  test('every method is safe in every phase and with nonsense arguments', () => {
    const poke = sv => {
      for (const f of ['selectTicket', 'addItem', 'tapBay', 'fillStart', 'fillStop', 'tap', 'hit', 'serve', 'binWork', 'startBatch', 'binWell', 'choreStart', 'choreStop'])
        for (const a of [undefined, null, -1, 99, 'x']) expect(sv[f](a, a).ok).toBe(f === 'selectTicket' && a === null);
      for (const dt of [undefined, NaN, -5, 0]) sv.update(dt);
    };
    const sv = make('nasi_lemak', { day: { duration: 3 } });
    poke(sv);
    sv.open();
    poke(sv);
    run(sv, 70);
    expect(sv.state.phase).toBe('done');
    poke(sv);
    expect(sv.finish().ok).toBe(false);
  });

  test('state stays plain JSON and is never replaced', () => {
    const sv = make('mee_goreng');
    const s = sv.state;
    sv.open(); run(sv, 2.05); sv.selectTicket(1); addAll(sv); run(sv, 4);
    expect(sv.state).toBe(s);
    expect(JSON.parse(JSON.stringify(s))).toEqual(s);
  });

  test('a huge dt is clamped', () => {
    const sv = make('nasi_lemak'); sv.open(); sv.update(9999);
    expect(sv.state.t).toBeLessThanOrEqual(1);
  });

  test('dt 0.05 and 0.016 agree', () => {
    const play = dt => {
      const sv = cooking();
      run(sv, 3.5, dt); sv.tapBay(0);
      run(sv, 5.5, dt);
      return sv.state;
    };
    const a = play(0.05), b = play(0.016);
    expect(a.bays[0].item.t).toBeCloseTo(b.bays[0].item.t, 1);
    expect(a.bays[0].item.zone).toBe(b.bays[0].item.zone);
    expect(a.tickets[0].patience).toBeCloseTo(b.tickets[0].patience, 0);
    expect(a.chores.gas.level).toBeCloseTo(b.chores.gas.level, 2);
  });
});

describe('spawning', () => {
  test('first ticket at 2 s, never more than maxTickets', () => {
    const sv = make('nasi_lemak', { day: { spawn: [1, 1], maxTickets: 3 }, mode: 'santai' });
    sv.open();
    run(sv, 1.9);
    expect(sv.state.tickets.length).toBe(0);
    run(sv, 0.15);
    expect(sv.state.tickets.length).toBe(1);
    expect(tk(sv)).toMatchObject({ id: 1, no: 1, dishId: 'nasi_lemak', mods: [], vip: false, status: 'new', patience: 50, need: ['nasi', 'sambal', 'timun', 'kacang_bilis'], bay: null, hasPlate: false });
    run(sv, 20);
    expect(sv.state.tickets.length).toBe(3);
  });

  test('same seed gives the same tickets, another seed does not', () => {
    const seq = seed => {
      const sv = make(['teh_tarik', 'nasi_lemak', 'mee_goreng'], { seed, day: { spawn: [2, 4], modChance: 0.5, duration: 60 } });
      sv.open(); run(sv, 180);
      return sv.drainEvents().filter(e => e.type === 'ticket_new').map(e => JSON.stringify(e)).join();
    };
    expect(seq(5)).toBe(seq(5));
    expect(seq(5)).not.toBe(seq(6));
  });

  test('special requests: chance 1 gives two that never share an item', () => {
    const sv = make('nasi_lemak', { mode: 'santai', day: { spawn: [0.1, 0.1], maxTickets: 40, modChance: 1 } });
    sv.open(); run(sv, 10);
    expect(sv.state.tickets.length).toBe(40);
    for (const t of sv.state.tickets) expect(new Set(t.mods).size).toBe(2);
  });

  test('never asks for an extra this kitchen cannot cook', () => {
    const sv = make('nasi_lemak', { mode: 'santai', kitchen: { bays: ['wok'] }, day: { spawn: [0.1, 0.1], maxTickets: 40, modChance: 1 } });
    sv.open(); run(sv, 10);
    expect(sv.state.tickets.some(t => t.mods.includes('tambah_ayam'))).toBe(false);
  });

  test('rush packs tickets closer together', () => {
    const n = rushes => {
      const sv = make('nasi_lemak', { mode: 'santai', day: { spawn: [2, 2], maxTickets: 99, rushes } });
      sv.open(); run(sv, 50);
      return [sv.state.tickets.length, types(sv)];
    };
    const [calm] = n([]), [busy, ev] = n([{ at: 0.1, len: 30 }]);
    expect(calm).toBe(25);
    expect(busy).toBeGreaterThan(35);
    expect(count(ev, 'rush_start')).toBe(1);
    expect(count(ev, 'rush_end')).toBe(1);
  });
});

describe('patience', () => {
  test('expiry removes the ticket, frees and bins its bay, returns the plate, breaks the streak', () => {
    const sv = start('mee_goreng');
    sv.state.stats.streak = 3;
    sv.addItem('telur');
    expect(sv.state.bays[0].item).toMatchObject({ ticketId: 1, state: 'loading', contents: ['telur'] });
    run(sv, 56);
    expect(sv.state.tickets).toEqual([]);
    expect(sv.state.selected).toBe(null);
    expect(sv.state.bays[0].item).toBe(null);
    expect(sv.state.stats).toMatchObject({ expired: 1, streak: 0, served: 0 });
    expect(sv.state.chores.bin.level).toBe(1);
    expect(sv.state.chores.plates).toEqual({ clean: 7, dirty: 1, max: 8 });
    expect(types(sv)).toContain('ticket_expired');
  });
  test('fans stretch patience', () => expect(tk(start('nasi_lemak', { kitchen: { patienceMul: 1.2 } })).patienceMax).toBeCloseTo(60));
  test('santai never expires', () => {
    const sv = start('nasi_lemak', { mode: 'santai' });
    run(sv, 300);
    expect(tk(sv).patience).toBe(tk(sv).patienceMax);
    expect(sv.state.phase).toBe('closing');
  });
});

describe('add stage', () => {
  test('right items move from need to added and land on the vessel', () => {
    const sv = start('nasi_lemak', NL);
    expect(sv.addItem('nasi')).toEqual({ ok: true });
    expect(tk(sv)).toMatchObject({ need: ['sambal', 'timun', 'kacang_bilis'], added: ['nasi'], vessel: [{ art: 'nasi', d: 1 }], status: 'working', hasPlate: true });
    expect(sv.state.chores.plates.clean).toBe(7);
    addAll(sv);
    expect(tk(sv)).toMatchObject({ status: 'ready', grades: ['perfect'], need: [], stageIndex: 1 });
    expect(sv.state.wells[0].portions).toBe(7);
  });
  test('a wrong item counts a mistake and nothing else', () => {
    const sv = start('nasi_lemak', NL);
    expect(sv.addItem('mee_kuning')).toEqual({ ok: false, reason: 'wrong' });
    expect(tk(sv)).toMatchObject({ mistakes: 1, added: [], vessel: [], hasPlate: false });
    expect(types(sv)).toEqual(['wrong_item']);
  });
  test('no ticket selected, or not an add stage', () => {
    const sv = start('teh_tarik');
    addAll(sv);
    expect(sv.addItem('halia')).toEqual({ ok: false, reason: 'not_add' });
    expect(tk(sv).mistakes).toBe(0);
    sv.selectTicket(null);
    expect(sv.addItem('halia')).toEqual({ ok: false, reason: 'no_ticket' });
  });
  test('pan add reserves a bay; no_bay when none is free', () => {
    const sv = start('mee_goreng', { day: { spawn: [1, 1] } });
    run(sv, 1);
    expect(sv.addItem('telur')).toEqual({ ok: true });
    expect(tk(sv)).toMatchObject({ bay: 0, vessel: [] });
    sv.selectTicket(2);
    expect(sv.addItem('telur')).toEqual({ ok: false, reason: 'no_bay' });
    expect(sv.state.tickets[1]).toMatchObject({ mistakes: 0, hasPlate: false });
  });
  test('the last pan item starts the cook', () => {
    const sv = cooking();
    expect(tk(sv)).toMatchObject({ status: 'cooking', stageIndex: 1 });
    expect(sv.state.bays[0].item).toMatchObject({ state: 'cooking', result: 'mee_goreng', time: 10, contents: ['mee_kuning', 'taugeh', 'telur'], zone: 'raw' });
    expect(sv.drainEvents().map(e => e.type)).toEqual(['item_added', 'item_added', 'item_added', 'stage_done', 'cook_start']);
  });
});

describe('cook stage', () => {
  const at = (t, opts) => { const sv = cooking(opts); run(sv, t); return sv; };

  test('zones along the timeline', () => {
    for (const [t, zone, d] of [[5, 'raw', 0.5], [9, 'under', 0.9], [11, 'perfect', 1.2], [13.5, 'over', 1.7], [15.2, 'burnt', 2]]) {
      const it = at(t).state.bays[0].item;
      expect([t, it.zone]).toEqual([t, zone]);
      expect(it.d).toBeCloseTo(d, 1);
    }
  });
  test('too_early changes nothing', () => {
    const sv = at(1);
    const before = JSON.stringify(sv.state);
    expect(sv.tapBay(0)).toEqual({ ok: false, what: 'too_early' });
    expect(JSON.stringify(sv.state)).toBe(before);
  });
  test('pull grades by zone and puts the food on the plate', () => {
    for (const [t, grade] of [[9, 'ok'], [11, 'perfect'], [13.5, 'ok']]) {
      const sv = at(t);
      expect(sv.tapBay(0)).toEqual({ ok: true, what: 'pull', grade });
      expect(sv.state.bays[0].item).toBe(null);
      expect(tk(sv)).toMatchObject({ bay: null, status: 'working', need: ['limau'] });
      expect(tk(sv).vessel.map(v => v.art)).toEqual(['mee_goreng']);
      expect(tk(sv).grades).toEqual(['perfect', 'bad', 'bad', grade]); // both tosses missed
    }
  });
  test('cue: early tap perfect, late tap ok, no tap missed', () => {
    const sv = at(3.5);
    expect(sv.state.bays[0].item.cue).toMatchObject({ kind: 'toss', total: 1.8 });
    expect(sv.state.bays[0].item.cue.left).toBeCloseTo(1.3);
    expect(sv.tapBay(0)).toEqual({ ok: true, what: 'cue', grade: 'perfect' });
    expect(sv.state.bays[0].item.cue).toBe(null);
    run(sv, 3.4); // 6.9 = 1.4 s into the second cue
    expect(sv.tapBay(0)).toEqual({ ok: true, what: 'cue', grade: 'ok' });
    expect(sv.state.bays[0].item.actions.map(a => a.status)).toEqual(['perfect', 'ok']);

    const lazy = at(5);
    expect(lazy.state.bays[0].item.actions[0].status).toBe('missed');
    expect(tk(lazy).grades).toEqual(['perfect', 'bad']);
    expect(types(lazy)).toContain('cue_missed');
  });
  test('burnt food is binned and the ticket starts over', () => {
    const sv = at(16);
    expect(types(sv)).toContain('burnt');
    tk(sv).mistakes = 1;
    expect(sv.tapBay(0)).toEqual({ ok: true, what: 'bin' });
    expect(sv.state.bays[0].item).toBe(null);
    expect(sv.state.chores.bin.level).toBe(1);
    expect(tk(sv)).toMatchObject({ stageIndex: 0, vessel: [], bay: null, mistakes: 1, grades: ['bad'], hasPlate: true });
    expect(tk(sv).need.length).toBe(3);
  });
  test('burnt food stays in the pan while the bin is full', () => {
    const sv = at(16);
    sv.state.chores.bin.level = 6;
    expect(sv.tapBay(0)).toEqual({ ok: false, what: 'bin' });
    expect(types(sv)).toContain('bin_full');
    expect(sv.state.bays[0].item.state).toBe('burnt');
  });
  test('burner upgrade shortens the cook, not the windows', () => {
    const it = at(9, { kitchen: { cookMul: 0.75 } }).state.bays[0].item;
    expect(it.time).toBe(7.5);
    expect(it.zone).toBe('perfect');
  });
  test('needs_bay: tapping a free bay of the right type moves the vessel into it', () => {
    const sv = start('roti_canai', { venue: VENUES[1] });
    for (let i = 0; i < 4; i++) sv.tap();
    expect(tk(sv)).toMatchObject({ status: 'needs_bay', vessel: [{ art: 'roti_doh', d: 1 }] });
    expect(sv.tapBay(0)).toEqual({ ok: false, what: 'none' }); // wok
    expect(sv.tapBay(1)).toEqual({ ok: true, what: 'start' });
    expect(tk(sv)).toMatchObject({ status: 'cooking', bay: 1, vessel: [] });
    expect(sv.state.bays[1].item.contents).toEqual(['roti_doh']);
  });
});

describe('fill, taps, timing', () => {
  const filling = () => { const sv = start('teh_tarik', { day: { duration: 500 } }); addAll(sv); return sv; };
  test('fill grades by distance from the line', () => {
    for (const [t, grade] of [[1.8, 'perfect'], [1.6, 'ok'], [1, 'bad']]) {
      const sv = filling();
      expect(sv.fillStart()).toEqual({ ok: true });
      expect(sv.fillStart().ok).toBe(false);
      run(sv, t);
      expect(sv.fillStop()).toEqual({ ok: true, grade });
      expect(tk(sv).fill.level).toBeCloseTo(t * 0.45);
      expect(sv.fillStop()).toEqual({ ok: false });
      expect(tk(sv).stageIndex).toBe(2);
    }
  });
  test('overflow stops by itself and is bad', () => {
    const sv = filling();
    sv.fillStart(); run(sv, 5);
    expect(tk(sv)).toMatchObject({ grades: ['perfect', 'bad'], stageIndex: 2 });
    expect(sv.fillStop()).toEqual({ ok: false });
  });
  test('fillStop without start', () => expect(filling().fillStop()).toEqual({ ok: false }));
  test('a pour survives tapping a tray or another docket', () => {
    const sv = start('teh_tarik', { day: { spawn: [1, 1] } });
    addAll(sv); sv.fillStart(); run(sv, 1);
    sv.addItem('halia'); sv.selectTicket(2); sv.addItem('teh_pekat');
    run(sv, 0.8);
    expect(sv.fillStop()).toEqual({ ok: true, grade: 'perfect' });
  });
  test('taps: result replaces the cooked item it follows, or lands on an empty vessel', () => {
    const sv = start('roti_canai', { venue: VENUES[1] });
    expect(sv.tap()).toEqual({ ok: true, done: false });
    expect(tk(sv)).toMatchObject({ taps: 1, hasPlate: true });
    sv.tap(); sv.tap();
    expect(sv.tap()).toEqual({ ok: true, done: true });
    expect(tk(sv).grades).toEqual(['perfect']);
    expect(sv.tap()).toEqual({ ok: false, done: false });

    const chop = structuredClone(data);
    chop.DISHES.mee_goreng.stages[2] = { type: 'taps', action: 'potong', label: '', count: 1, result: 'potong_mee' };
    const sv2 = cooking({ data: chop });
    run(sv2, 11); sv2.tapBay(0); sv2.tap();
    expect(tk(sv2).vessel.map(v => v.art)).toEqual(['potong_mee']);
    expect(tk(sv2).vessel[0].d).toBeCloseTo(1.2);
  });
  test('timing: marker sweeps, each hit is graded', () => {
    const sv = filling();
    sv.fillStart(); run(sv, 1.8); sv.fillStop();
    expect(tk(sv).timing).toMatchObject({ pos: 0, hits: 0 });
    run(sv, 0.45);
    expect(sv.hit()).toEqual({ ok: true, grade: 'perfect', done: false });
    sv.selectTicket(null);
    run(sv, 0.45);
    expect(tk(sv).timing.pos).toBeCloseTo(0.99);
    run(sv, 0.2); // back at 0.79
    sv.selectTicket(1);
    expect(sv.hit()).toEqual({ ok: true, grade: 'ok', done: true });
    expect(tk(sv)).toMatchObject({ status: 'ready', grades: ['perfect', 'perfect', 'perfect', 'ok'], timing: null });
    expect(sv.hit()).toEqual({ ok: false, done: false });
  });
});

describe('serve', () => {
  test('pays, tips, counts, removes; a second serve does nothing', () => {
    const sv = start('nasi_lemak', NL);
    expect(sv.serve()).toEqual({ ok: false });
    addAll(sv);
    const r = sv.serve();
    expect(r).toEqual({ ok: true, grade: 'sempurna', pay: 5, tip: 1.2 });
    expect(sv.serve(1)).toEqual({ ok: false });
    expect(sv.state.stats).toMatchObject({ served: 1, sempurna: 1, earnings: 5, tips: 1.2, streak: 1, bestStreak: 1 });
    expect(sv.state).toMatchObject({ tickets: [], selected: null });
    expect(sv.drainEvents().at(-1)).toEqual({ type: 'served', id: 1, dishId: 'nasi_lemak', grade: 'sempurna', pay: 5, tip: 1.2, mood: 'delighted', customer: expect.any(String) });
  });
  test('the plate comes back dirty after 12 s', () => {
    const sv = start('nasi_lemak', NL); addAll(sv); sv.serve();
    run(sv, 11.9); expect(sv.state.chores.plates.dirty).toBe(0);
    run(sv, 0.2); expect(sv.state.chores.plates).toEqual({ clean: 7, dirty: 1, max: 8 });
  });
  test('special requests are paid for', () => {
    const paid = structuredClone(data);
    paid.DISHES.nasi_lemak.mods = [paid.DISHES.nasi_lemak.mods[1]];
    const sv = start('nasi_lemak', { ...NL, day: { modChance: 1 }, data: paid });
    addAll(sv);
    expect(sv.serve().pay).toBe(6);
  });
  test('sloppy work breaks the streak', () => {
    const sv = start('nasi_lemak', NL);
    sv.state.stats.streak = 4; sv.addItem('telur'); addAll(sv);
    expect(sv.serve()).toMatchObject({ grade: 'sedap', pay: 4 });
    expect(sv.state.stats.streak).toBe(0);
  });
});

describe('bin', () => {
  test('binWork restarts the ticket and keeps mistakes', () => {
    const sv = start('mee_goreng');
    expect(sv.binWork()).toEqual({ ok: false }); // nothing made yet
    sv.addItem('limau'); sv.addItem('telur');
    expect(sv.binWork()).toEqual({ ok: true });
    expect(tk(sv)).toMatchObject({ mistakes: 1, stageIndex: 0, vessel: [], added: [], bay: null, hasPlate: false, status: 'new', grades: [] });
    expect(sv.state.bays[0].item).toBe(null);
    expect(sv.state.chores).toMatchObject({ bin: { level: 1 }, plates: { clean: 7, dirty: 1 } });
  });
  test('binWork cannot wipe out a burn', () => {
    const sv = cooking(); run(sv, 16);
    expect(sv.binWork()).toEqual({ ok: true });
    expect(tk(sv).grades).toEqual(['bad']);
  });
  test('full bin refuses until emptied', () => {
    const sv = start('mee_goreng');
    sv.addItem('telur');
    sv.state.chores.bin.level = 6;
    expect(sv.binWork()).toEqual({ ok: false });
    expect(types(sv)).toContain('bin_full');
    expect(sv.choreStart('bin')).toEqual({ ok: true });
    run(sv, 1.4); expect(sv.state.chores.active.progress).toBeCloseTo(0.93, 1);
    run(sv, 0.2);
    expect(sv.state.chores).toMatchObject({ active: null, bin: { level: 0 } });
    expect(sv.binWork().ok).toBe(true);
  });
  test('letting go of a chore cancels it; nothing to do refuses', () => {
    const sv = start('mee_goreng');
    expect(sv.choreStart('bin').ok).toBe(false);
    expect(sv.choreStart('plates').ok).toBe(false);
    sv.state.chores.bin.level = 2;
    sv.choreStart('bin'); run(sv, 1);
    expect(sv.choreStop()).toEqual({ ok: true });
    expect(sv.choreStop()).toEqual({ ok: false });
    run(sv, 2);
    expect(sv.state.chores.bin.level).toBe(2);
  });
});

describe('wells', () => {
  const day = { duration: 500 };
  test('well batch cooks, holds, goes stale, is binned', () => {
    const sv = make('nasi_lemak', { mode: 'santai', day, kitchen: { portionsBonus: 2, freshMul: 1.5, cookMul: 0.9 } });
    sv.open();
    expect(sv.startBatch(0, 'sambal')).toEqual({ ok: true });
    expect(sv.state.wells[0]).toMatchObject({ batchId: 'sambal', state: 'cooking', time: 9 });
    expect(sv.startBatch(0, 'sambal')).toEqual({ ok: false, reason: 'busy' });
    run(sv, 9.1);
    expect(sv.state.wells[0]).toMatchObject({ state: 'ready', portions: 10, portionsMax: 10, freshMax: 150 });
    run(sv, 150.1);
    expect(sv.state.wells[0].state).toBe('stale');
    sv.selectTicket(1);
    expect(sv.addItem('sambal')).toEqual({ ok: false, reason: 'no_portion' });
    expect(tk(sv).mistakes).toBe(0);
    expect(sv.binWell(0)).toEqual({ ok: true });
    expect(sv.state.wells[0]).toMatchObject({ state: 'empty', portions: 0 });
    expect(sv.state.chores.bin.level).toBe(1);
    const ev = types(sv);
    expect(ev).toContain('batch_ready'); expect(ev).toContain('batch_stale');
  });
  test('cooking over a stale well bins the old food first', () => {
    const sv = make('nasi_lemak', { ...NL, mode: 'santai', day });
    sv.open(); run(sv, 100.1);
    expect(sv.startBatch(0, 'sambal')).toEqual({ ok: true });
    expect(sv.state.chores.bin.level).toBe(1);
    expect(sv.state.wells[0].state).toBe('cooking');
  });
  test('last portion empties the well', () => {
    const sv = start('nasi_lemak', NL);
    sv.state.wells[0].portions = 1;
    addAll(sv);
    expect(sv.state.wells[0]).toMatchObject({ state: 'empty', portions: 0 });
    expect(types(sv)).toContain('well_empty');
  });
  test('portions come from the oldest well first', () => {
    const sv = start('nasi_lemak', { batches: ['sambal', 'sambal'] });
    sv.state.wells[1].fresh = 5;
    addAll(sv);
    expect(sv.state.wells.map(w => w.portions)).toEqual([8, 7]);
  });
  test('fryer batch needs a bay, cues, a pull', () => {
    const sv = make('sup_ayam', { mode: 'santai', day });
    sv.open();
    expect(sv.startBatch(0, 'ayam_goreng')).toEqual({ ok: true });
    expect(sv.startBatch(1, 'ayam_goreng')).toEqual({ ok: false, reason: 'no_bay' });
    expect(sv.state.bays[1].item).toMatchObject({ ticketId: null, wellIndex: 0, result: 'ayam_goreng', state: 'cooking' });
    run(sv, 4.5);
    expect(sv.tapBay(1)).toMatchObject({ ok: true, what: 'cue' });
    run(sv, 6.5);
    expect(sv.state.wells[0]).toMatchObject({ state: 'cooking', time: 10 });
    expect(sv.state.wells[0].t).toBeCloseTo(11);
    expect(sv.tapBay(1)).toEqual({ ok: true, what: 'pull', grade: 'perfect' });
    expect(sv.state.wells[0]).toMatchObject({ state: 'ready', portions: 6 });
    expect(sv.state.bays[1].item).toBe(null);
  });
  test('burnt fryer batch leaves the well empty', () => {
    const sv = make('sup_ayam', { mode: 'santai', day });
    sv.open(); sv.startBatch(0, 'ayam_goreng'); run(sv, 17);
    expect(sv.tapBay(1)).toEqual({ ok: true, what: 'bin' });
    expect(sv.state.wells[0].state).toBe('empty');
    expect(sv.state.chores.bin.level).toBe(1);
  });
});

describe('plates', () => {
  test('running out blocks new work until washed', () => {
    const sv = start('nasi_lemak', NL);
    Object.assign(sv.state.chores.plates, { clean: 0, dirty: 5 });
    expect(sv.addItem('nasi')).toEqual({ ok: false, reason: 'no_plate' });
    expect(types(sv)).toContain('plates_out');
    sv.choreStart('plates');
    run(sv, 1.9); expect(sv.state.chores.plates.clean).toBe(0);
    run(sv, 0.2); expect(sv.state.chores.plates).toMatchObject({ clean: 5, dirty: 0 });
    expect(sv.addItem('nasi').ok).toBe(true);
  });
  test('no plate also blocks tap', () => {
    const sv = start('roti_canai', { venue: VENUES[1] });
    sv.state.chores.plates.clean = 0;
    expect(sv.tap().ok).toBe(false);
    expect(tk(sv).taps).toBe(0);
  });
});

describe('gas', () => {
  test('drains per lit bay; out freezes the pan; a swap resumes', () => {
    const sv = cooking(); run(sv, 3);
    expect(sv.state.chores.gas.level).toBeCloseTo(1 - 3 / 150, 3);
    sv.state.chores.gas.level = 0.151; run(sv, 1);
    expect(types(sv)).toContain('gas_low');
    sv.state.chores.gas.level = 0.0001; run(sv, 0.1);
    expect(types(sv)).toContain('gas_out');
    const t = sv.state.bays[0].item.t;
    run(sv, 5);
    expect(sv.state.bays[0].item.t).toBe(t);
    sv.choreStart('gas'); run(sv, 2.1);
    expect(sv.state.chores.gas.level).toBeGreaterThan(0.99);
    run(sv, 1);
    expect(sv.state.bays[0].item.t).toBeGreaterThan(t + 0.9);
  });
  test('bigger cylinder lasts longer, gas shortage drains twice as fast', () => {
    const left = opts => { const sv = cooking(opts); run(sv, 3); return 1 - sv.state.chores.gas.level; };
    expect(left({ kitchen: { gasMul: 2 } })).toBeCloseTo(1.5 / 150, 3);
    expect(left({ day: { duration: 500, twist: 'gas' } })).toBeCloseTo(6 / 150, 3);
  });
});

describe('helper', () => {
  test('level 1 washes a plate every 4 s', () => {
    const sv = start('nasi_lemak', { kitchen: { helper: 1 } });
    Object.assign(sv.state.chores.plates, { clean: 4, dirty: 4 });
    run(sv, 8.1);
    expect(sv.state.chores.plates).toMatchObject({ clean: 6, dirty: 2 });
  });
  test('only level 2 swaps gas and empties the bin after 3 s', () => {
    for (const helper of [1, 2]) {
      const sv = start('nasi_lemak', { kitchen: { helper } });
      sv.state.chores.gas.level = 0; sv.state.chores.bin.level = 6;
      run(sv, 2.8);
      expect(sv.state.chores).toMatchObject({ gas: { level: 0 }, bin: { level: 6 } });
      run(sv, 0.4);
      expect(sv.state.chores).toMatchObject({ gas: { level: helper - 1 }, bin: { level: helper === 2 ? 0 : 6 } });
    }
  });
});

describe('twists', () => {
  const crowd = (twist, menu, n = 60) => {
    const sv = make(menu, { mode: 'santai', day: { twist, spawn: [1, 1], maxTickets: 999, duration: n } });
    sv.open(); run(sv, n); return sv;
  };
  test('rain sells hot drinks', () => {
    const teh = twist => crowd(twist, ['teh_tarik', 'nasi_lemak'], 400).state.tickets.filter(t => t.dishId === 'teh_tarik').length / 400;
    expect(teh(null)).toBeCloseTo(0.6, 1);
    expect(teh('rain')).toBeCloseTo(9 / 11, 1);
  });
  test('festival shrinks the gaps', () => {
    expect(crowd('festival', 'nasi_lemak').state.tickets.length).toBeGreaterThan(crowd(null, 'nasi_lemak').state.tickets.length + 5);
  });
  test('kenduri drops three tickets at 35% and 70%, over the cap', () => {
    const sv = make('nasi_lemak', { mode: 'santai', day: { twist: 'kenduri', maxTickets: 3 } });
    sv.open(); run(sv, 34.5); expect(sv.state.tickets.length).toBe(1);
    run(sv, 1); expect(sv.state.tickets.length).toBe(4);
    run(sv, 35); expect(sv.state.tickets.length).toBe(7);
  });
  test('critic: one VIP at half time, pays triple, only sempurna counts', () => {
    const sv = make('nasi_lemak', { ...NL, day: { twist: 'critic' }, mode: 'santai' });
    sv.open(); run(sv, 90);
    const vips = sv.state.tickets.filter(t => t.vip);
    expect(vips.length).toBe(1);
    expect(vips[0].patienceMax).toBeCloseTo(40);
    sv.selectTicket(vips[0].id);
    sv.addItem('telur');
    for (const i of [...vips[0].need]) sv.addItem(i);
    expect(sv.serve()).toMatchObject({ grade: 'sedap', pay: 12 });
    expect(sv.state.stats).toMatchObject({ served: 1, sedap: 0, gagal: 1, happy: 0, angry: 1 }); // the critic leaves angry
  });
  test('criticsWon rises only on a perfect critic order', () => {
    const serveOne = (vip, spoil) => {
      const sv = make('nasi_lemak', { ...NL, day: { twist: 'critic' }, mode: 'santai' });
      sv.open(); run(sv, 90);
      const t = sv.state.tickets.find(x => x.vip === vip);
      sv.selectTicket(t.id);
      if (spoil) sv.addItem('telur');
      for (const i of [...t.need]) sv.addItem(i);
      return [sv.serve().grade, sv.state.stats.criticsWon];
    };
    expect(serveOne(true, false)).toEqual(['sempurna', 1]);
    expect(serveOne(true, true)).toEqual(['sedap', 0]);
    expect(serveOne(false, false)).toEqual(['sempurna', 0]);
  });
  test('inspector fines a full bin every 10 s', () => {
    const sv = start('nasi_lemak', { mode: 'santai', day: { twist: 'inspector' } });
    sv.state.chores.bin.level = 6;
    run(sv, 9.8); expect(sv.state.stats.fines).toBe(0);
    run(sv, 0.4); expect(sv.state.stats.fines).toBe(10);
    run(sv, 10); expect(sv.state.stats.fines).toBe(20);
    sv.state.chores.bin.level = 0; run(sv, 15);
    Object.assign(sv.state.chores.plates, { clean: 0, dirty: 2 });
    run(sv, 9.8); expect(sv.state.stats.fines).toBe(20);
    run(sv, 0.4); expect(sv.state.stats.fines).toBe(30);
    expect(count(types(sv), 'fine')).toBe(3);
  });
});

/** Serves the oldest ticket (nasi lemak only), without mistakes unless `slips` says so. */
function serveOne(sv, slips = 0) {
  sv.selectTicket(tk(sv).id);
  while (slips-- > 0) sv.addItem('telur');
  addAll(sv);
  return sv.serve();
}

describe('customers', () => {
  test('events name the customer, and an expired ticket leaves angry', () => {
    const sv = make('nasi_lemak');
    sv.open(); run(sv, 2.05);
    const { customer } = tk(sv);
    expect(sv.drainEvents().find(e => e.type === 'ticket_new')).toMatchObject({ id: 1, customer });
    run(sv, 50.1);
    expect(sv.drainEvents().find(e => e.type === 'ticket_expired')).toEqual({ type: 'ticket_expired', id: 1, dishId: 'nasi_lemak', customer, mood: 'angry' });
    expect(sv.state.stats).toMatchObject({ happy: 0, sad: 0, angry: 1 });
  });
  test('each grade gives a mood and is counted', () => {
    for (const [slips, mood, stat] of [[0, 'delighted', 'happy'], [1, 'happy', 'happy'], [2, 'sad', 'sad'], [3, 'angry', 'angry']]) {
      const sv = start('nasi_lemak', NL);
      serveOne(sv, slips);
      expect(sv.drainEvents().at(-1)).toMatchObject({ type: 'served', mood });
      expect(sv.state.stats).toMatchObject({ happy: 0, sad: 0, angry: 0, [stat]: 1 });
    }
  });
});

describe('regulars and mastery', () => {
  const FAVS = Object.fromEntries(data.CUSTOMERS.map(name => [name, { fav: 'mee_goreng' }]));
  const orders = (REGULARS, menu, day) => {
    const sv = make(menu, { mode: 'santai', data: { ...data, REGULARS }, day: { spawn: [1, 1], maxTickets: 999, duration: 201, modChance: 0.3, ...day } });
    sv.open(); run(sv, 201);
    return { tickets: sv.state.tickets, news: sv.drainEvents().filter(e => e.type === 'ticket_new') };
  };
  const MENU = ['teh_tarik', 'nasi_lemak', 'mee_goreng'];

  test('a regular orders the favourite about half the time when it is on the menu', () => {
    const { tickets, news } = orders(FAVS, MENU);
    const share = list => list.filter(t => t.dishId === 'mee_goreng').length / list.length;
    expect(tickets.length).toBeGreaterThanOrEqual(199);
    expect(share(tickets)).toBeGreaterThan(share(orders({}, MENU).tickets) + 0.15);
    const favs = tickets.filter(t => t.fav);
    expect(favs.length / tickets.length).toBeCloseTo(0.5, 0.9);
    expect(favs.every(t => t.dishId === 'mee_goreng')).toBe(true);
    expect(news.filter(e => e.fav).map(e => e.id)).toEqual(favs.map(t => t.id));
  });
  test('no favourite roll when the favourite is off the menu', () => {
    const menu = ['teh_tarik', 'nasi_lemak'];
    expect(orders(FAVS, menu)).toEqual(orders({}, menu));
    expect(orders(FAVS, menu)).toEqual(orders(undefined, menu));
  });
  test('the critic does not order a favourite', () => {
    const vips = Array.from({ length: 20 }, (_, seed) => {
      const sv = make(MENU, { seed, mode: 'santai', data: { ...data, REGULARS: FAVS }, day: { twist: 'critic' } });
      sv.open(); run(sv, 60);
      return sv.state.tickets.find(t => t.vip);
    });
    expect(vips.every(t => t && !t.fav)).toBe(true);
  });
  test('a star raises the pay by 5%', () => {
    const pay = n => { const sv = start('nasi_lemak', { ...NL, kitchen: { stars: { nasi_lemak: n, teh_tarik: 3 } } }); return serveOne(sv).pay; };
    expect([0, 1, 2, 3].map(pay)).toEqual([5, 5.25, 5.5, 5.75]);
  });
  test('a heart raises the tip by 10%', () => {
    const tip = n => {
      const sv = start('nasi_lemak', { ...NL, kitchen: { tipMul: 10, hearts: Object.fromEntries(data.CUSTOMERS.map(name => [name, n])) } });
      tk(sv).patience = tk(sv).patienceMax;
      return serveOne(sv).tip;
    };
    expect([0, 1, 2, 3].map(tip)).toEqual([12.5, 13.8, 15, 16.3]);
  });
  test('the critic earns no heart', () => {
    const sv = make('nasi_lemak', { ...NL, day: { twist: 'critic' }, mode: 'santai' });
    sv.open(); run(sv, 90);
    const vip = sv.state.tickets.find(t => t.vip);
    sv.selectTicket(vip.id);
    for (const i of [...vip.need]) sv.addItem(i);
    expect(sv.serve().grade).toBe('sempurna');
    expect(sv.state.stats).toMatchObject({ happy: 1, friends: {}, perfects: { nasi_lemak: 1 } });
    expect(sv.state.stats.friends).toEqual({});
  });
  test('friends and perfects are counted', () => {
    const after = slips => { const sv = start('nasi_lemak', NL), { customer } = tk(sv); serveOne(sv, slips); return [customer, sv.state.stats]; };
    for (const [slips, friend, perfect] of [[0, 1, 1], [1, 1, 0], [2, 0, 0], [3, 0, 0]]) {
      const [customer, { friends, perfects }] = after(slips);
      expect(friends).toEqual(friend ? { [customer]: 1 } : {});
      expect(perfects).toEqual(perfect ? { nasi_lemak: 1 } : {});
    }
  });
});

describe('queue', () => {
  const full = (day, opts) => { const sv = make('nasi_lemak', { ...NL, mode: 'santai', day: { spawn: [2, 2], maxTickets: 1, ...day }, ...opts }); sv.open(); return sv; };

  test('arrivals at a full rail queue up, never past the cap', () => {
    const sv = full();
    run(sv, 4.1);
    expect(sv.state).toMatchObject({ queue: 1, tickets: [{ id: 1 }] });
    run(sv, 2);
    expect(sv.state.queue).toBe(2);
    for (let i = 0; i < 60; i++) { run(sv, 1); expect(sv.state.queue).toBeLessThanOrEqual(4); }
    expect(sv.state.queue).toBe(4);
    expect(sv.state.tickets.length).toBe(1);
    expect(count(types(sv), 'queue_join')).toBe(4);
  });
  test('one person steps up 1.2 s after a slot frees, with full patience', () => {
    const sv = full({}, { mode: 'normal' });
    run(sv, 6.5);
    expect(sv.state.queue).toBe(2);
    serveOne(sv); sv.drainEvents();
    run(sv, 1.1);
    expect(sv.state).toMatchObject({ queue: 2, tickets: [] });
    run(sv, 0.15);
    expect(sv.state).toMatchObject({ queue: 1, tickets: [{ id: 2 }] });
    expect(tk(sv).patience).toBeGreaterThan(tk(sv).patienceMax - 0.1);
    expect(types(sv)).toEqual(['queue_step', 'ticket_new']);
  });
  test('a new arrival does not jump the queue', () => {
    const sv = full();
    run(sv, 7.5);
    serveOne(sv);
    run(sv, 0.6); // the arrival at 8 s, while the slot is still free
    expect(sv.state).toMatchObject({ queue: 3, tickets: [] });
  });
  test('closing time sends the queue home, and nobody comes after that', () => {
    const sv = full({ duration: 20 });
    run(sv, 19.9);
    expect(sv.state.queue).toBe(4);
    sv.drainEvents();
    run(sv, 0.2);
    expect(sv.state).toMatchObject({ phase: 'closing', queue: 0 });
    expect(sv.drainEvents().filter(e => e.type === 'queue_left')).toEqual([{ type: 'queue_left', n: 4 }]);
    run(sv, 20);
    expect(sv.state).toMatchObject({ queue: 0, tickets: [{ id: 1 }] });
    serveOne(sv); run(sv, 5);
    expect(sv.state.phase).toBe('done');
    expect(sv.state.stats).toMatchObject({ served: 1, expired: 0, angry: 0 });
    expect(types(sv).some(t => t === 'ticket_new' || t.startsWith('queue_'))).toBe(false);
  });
  test('the critic takes the first free slot, ahead of the queue', () => {
    const sv = full({ twist: 'critic' });
    run(sv, 51);
    expect(sv.state).toMatchObject({ queue: 4, tickets: [{ vip: false }] });
    serveOne(sv); run(sv, 0.1);
    expect(sv.state).toMatchObject({ queue: 4, tickets: [{ vip: true }] });
    serveOne(sv); run(sv, 1.3);
    expect(sv.state.tickets).toMatchObject([{ vip: false }]);
  });
  test('the kenduri party walks past the queue, which waits until the rail is below its limit', () => {
    const sv = full({ twist: 'kenduri' });
    run(sv, 35.1);
    expect(sv.state.tickets.length).toBe(4);
    for (let i = 0; i < 3; i++) serveOne(sv);
    run(sv, 2);
    expect(sv.state).toMatchObject({ queue: 4, tickets: [{ id: 4 }] });
  });
  test('practice has no queue', () => {
    const sv = make('nasi_lemak', { mode: 'practice' });
    sv.open(); run(sv, 60);
    expect(sv.state).toMatchObject({ queue: 0, rushIn: null, rush: false });
  });
});

describe('rush', () => {
  const rushDay = (rushes, day, opts) => { const sv = make('nasi_lemak', { ...NL, day: { spawn: [3, 3], rushes, ...day }, ...opts }); sv.open(); return sv; };
  const rushEvents = sv => sv.drainEvents().filter(e => e.type.startsWith('rush_'));

  test('is announced 8 s ahead, counts down, ends', () => {
    const sv = rushDay([{ at: 0.2, len: 10 }, { at: 0.5, len: 10 }], { spawn: [1000, 1000] }, { mode: 'santai' });
    run(sv, 11.9);
    expect(rushEvents(sv)).toEqual([]);
    expect(sv.state.rushIn).toBeCloseTo(8.1);
    run(sv, 0.2);
    expect(rushEvents(sv)).toEqual([{ type: 'rush_soon', in: expect.closeTo(8) }]);
    run(sv, 8);
    expect(rushEvents(sv)).toEqual([{ type: 'rush_start', len: 10 }]);
    expect(sv.state).toMatchObject({ rush: true, rushLeft: expect.closeTo(9.9), rushIn: expect.closeTo(29.9) });
    run(sv, 10);
    expect(rushEvents(sv)).toEqual([{ type: 'rush_end', clean: false, bonus: 0, served: 0 }]);
    expect(sv.state).toMatchObject({ rush: false, rushLeft: 0, rushIn: expect.closeTo(19.9) });
    run(sv, 40);
    expect(sv.state).toMatchObject({ rush: false, rushLeft: 0, rushIn: null });
    expect(sv.state.stats).toMatchObject({ rushes: 2, rushesClean: 0, rushBonus: 0 });
  });
  test('an early rush is announced at open', () => {
    expect(rushEvents(rushDay([{ at: 0.05, len: 10 }]))).toEqual([{ type: 'rush_soon', in: 5 }]);
  });
  test('a clean rush pays 1.50 per order served in it, through the tips', () => {
    const sv = rushDay([{ at: 0.1, len: 10 }]);
    run(sv, 9); serveOne(sv); // before the rush: not counted
    run(sv, 2); serveOne(sv); serveOne(sv);
    const { tips } = sv.state.stats;
    run(sv, 6); serveOne(sv);
    const before = sv.state.stats.tips;
    expect(before).toBeGreaterThan(tips);
    run(sv, 4);
    expect(rushEvents(sv).at(-1)).toEqual({ type: 'rush_end', clean: true, bonus: 4.5, served: 3 });
    expect(sv.state.stats).toMatchObject({ rushes: 1, rushesClean: 1, rushBonus: 4.5 });
    expect(sv.state.stats.tips).toBeCloseTo(before + 4.5);
  });
  test('a failed order or a lost customer spoils the rush; one good order is enough', () => {
    const end = play => {
      const sv = rushDay([{ at: 0.1, len: 10 }]);
      run(sv, 11); play(sv); run(sv, 10);
      return rushEvents(sv).at(-1);
    };
    expect(end(sv => serveOne(sv))).toEqual({ type: 'rush_end', clean: true, bonus: 1.5, served: 1 });
    expect(end(sv => { serveOne(sv); serveOne(sv); serveOne(sv, 3); })).toEqual({ type: 'rush_end', clean: false, bonus: 0, served: 3 });
    expect(end(sv => { serveOne(sv); serveOne(sv); tk(sv).patience = 0.1; })).toEqual({ type: 'rush_end', clean: false, bonus: 0, served: 2 });
  });
  test('closing time ends the rush once and pays one bonus', () => {
    const sv = rushDay([{ at: 0.9, len: 30 }], { duration: 20, spawn: [2, 2], maxTickets: 5 });
    run(sv, 18.5); serveOne(sv); serveOne(sv);
    run(sv, 1.6);
    expect(sv.state).toMatchObject({ phase: 'closing', rush: false, rushLeft: 0, rushIn: null });
    while (sv.state.tickets.length) serveOne(sv);
    run(sv, 20);
    expect(sv.state.phase).toBe('done');
    expect(rushEvents(sv).filter(e => e.type === 'rush_end')).toEqual([{ type: 'rush_end', clean: true, bonus: 3, served: 2 }]);
    const { result } = sv.state;
    expect(result.stats).toMatchObject({ rushes: 1, rushesClean: 1, rushBonus: 3 });
    expect(result.total).toBeCloseTo(result.earnings + result.tips);
  });
  test('endless: first at 60 s, then every 90 s, 25 s long', () => {
    const sv = make('nasi_lemak', { mode: 'endless' });
    sv.open();
    const starts = [], ends = [];
    for (let i = 0; i < 260 * 20; i++) {
      sv.update(0.05);
      for (const t of sv.state.tickets) t.patience = t.patienceMax;
      for (const e of rushEvents(sv)) if (e.type !== 'rush_soon') (e.type === 'rush_start' ? starts : ends).push(Math.round(sv.state.t));
    }
    expect(starts).toEqual([60, 150, 240]);
    expect(ends).toEqual([85, 175]);
    sv.finish();
    expect(rushEvents(sv).map(e => e.type)).toEqual(['rush_end']);
    expect(sv.state.result.stats.rushes).toBe(3);
  });
});

describe('modes', () => {
  test('practice: one ticket at a time, respawn after serve, no chores, ends on finish', () => {
    const sv = start('nasi_lemak', { ...NL, mode: 'practice', day: null });
    run(sv, 300);
    expect(sv.state).toMatchObject({ phase: 'open', duration: null });
    expect(sv.state.tickets.length).toBe(1);
    expect(tk(sv).patience).toBe(tk(sv).patienceMax);
    addAll(sv); expect(sv.serve().ok).toBe(true);
    run(sv, 0.9); expect(sv.state.tickets.length).toBe(0);
    run(sv, 0.2); expect(sv.state.tickets.length).toBe(1);
    run(sv, 15);
    expect(sv.state.chores).toMatchObject({ plates: { clean: 8, dirty: 0 }, gas: { level: 1 }, bin: { level: 0 } });
    expect(sv.finish()).toEqual({ ok: true });
    expect(sv.state.phase).toBe('done');
    expect(sv.finish()).toEqual({ ok: false });
  });
  test('endless ends when three orders are lost', () => {
    const sv = make('nasi_lemak', { mode: 'endless', day: { spawn: [5, 5] } });
    sv.open(); run(sv, 55);
    expect(sv.state).toMatchObject({ phase: 'open', duration: null });
    expect(sv.state.stats.expired).toBe(1);
    run(sv, 15);
    expect(sv.state.stats.expired).toBe(3);
    expect(sv.state.phase).toBe('done');
    expect(sv.state.tickets).toEqual([]);
  });
  test('endless speeds up 3% per order down to 45%', () => {
    const gap = served => {
      const sv = make('nasi_lemak', { mode: 'endless', day: { spawn: [10, 10], maxTickets: 9 } });
      sv.state.stats.served = served; sv.open(); run(sv, 2.05);
      let t = 0; while (sv.state.tickets.length < 2) { sv.update(0.05); t += 0.05; }
      return t;
    };
    expect(gap(0)).toBeCloseTo(10, 0);
    expect(gap(10)).toBeCloseTo(7.4, 0);
    expect(gap(500)).toBeCloseTo(4.5, 0);
  });
  test('a normal day cannot be finished early', () => expect(start('nasi_lemak').finish().ok).toBe(false));
});

test('hints off pays better tips', () => {
  const tip = hintsOff => { const sv = start('nasi_lemak', { ...NL, hintsOff }); addAll(sv); sv.serve(); return sv.state.stats.tips; };
  expect(tip(true)).toBeGreaterThan(tip(false));
});
