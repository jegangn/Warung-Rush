// The loading step: draws every picture a day can need once, off screen, so the sprite cache is full before the doors open.
// It calls the same drawing functions as the kitchen, so sizes and options always match.
import { APPLIANCES, BATCHES, DISHES, INGREDIENTS } from '../../data/index.js';
import { drawSprite } from '../../art/registry.js';
import { dishIcon, drawBay, drawVessel, drawWell, PAN } from '../../art/compose.js';
import { makeCanvas } from '../../art/paint.js';
import { el } from '../widgets.js';
import { needSize } from './board.js';
import { BUBBLE, CROWD_LOOKS, FAR, QUEUE_LOOKS } from './crowd.js';
import { TOOLS } from './scene.js';
import { menuBatches, PREP_BATCH, PREP_ICON } from './wells.js';

const FRAME_MS = 16; // work per frame

/** { must, rest }: lists of small jobs. `rest` can wait until the player is busy on the prep clipboard. */
export function warmJobs({ config, state }, L, plates, night) {
  const ctx = makeCanvas(1, 1).getContext('2d'), must = [], rest = [];
  const dishes = config.menu.map((id) => DISHES[id]), batches = menuBatches(config), V = L.vessel, bay = L.bays[0];
  const art = (list, id, s, o = {}, pad) => list.push(() => drawSprite(ctx, id, 0, 0, s, o, pad));

  for (const d of dishes) must.push(() => dishIcon(d, PREP_ICON));
  for (const id of batches) art(must, id, PREP_BATCH);
  for (const type of new Set(state.bays.map((b) => b.type))) must.push(() => drawBay(ctx, { type, item: null }, APPLIANCES[type], 0, 0, bay.s, 0));
  art(must, 'tray_steel', L.trays[0].h);
  art(must, 'prop_bell', L.bell.s * 0.94);
  for (let k = 6; k >= 0; k--) {
    art(k === 6 ? must : rest, 'prop_plates', L.plates.s, { amount: k / 6 });
    art(k ? rest : must, 'prop_sink', L.chores.plates.s, { amount: k / 6 });
    art(k ? rest : must, 'prop_bin', L.chores.bin.s, { level: k / 6 });
  }
  for (let k = 10; k >= 0; k--) art(k === 10 ? must : rest, 'prop_gas', L.chores.gas.s, { level: k / 10 });

  for (const mood of ['delighted', 'happy', 'sad', 'angry']) art(must, 'mood_bubble', BUBBLE, { mood });
  for (const seed of [...QUEUE_LOOKS, ...CROWD_LOOKS]) art(must, 'person_far', FAR, { seed, night }, 1);

  const well = L.wells[0];
  if (well) {
    must.push(() => drawWell(ctx, null, 0, 0, well.s));
    for (const batchId of batches) {
      must.push(() => drawWell(ctx, { batchId, state: 'cooking' }, 0, 0, well.s));
      for (let k = 6; k >= 2; k--) (k === 6 ? must : rest).push(() => drawWell(ctx, { batchId, state: 'ready', portions: (k / 6 - 0.3) / 0.7, portionsMax: 1 }, 0, 0, well.s));
      rest.push(() => drawWell(ctx, { batchId, state: 'stale', portions: 1, portionsMax: 2 }, 0, 0, well.s));
    }
  }

  /** Food in a pan, from raw to burnt: the steps seen in a good cook first. */
  const cooking = (result, type) => {
    const s = PAN[type].food * bay.s;
    for (const d of [0, 0.25, 0.5, 0.75, 1]) art(must, result, s, { d });
    for (const d of [0.125, 0.375, 0.625, 0.875, 1.125, 1.25, 1.5, 1.75, 2]) art(rest, result, s, { d });
    art(rest, result, bay.s * 0.7);
  };
  for (const id of batches) if (BATCHES[id].cookAt !== 'well') cooking(id, BATCHES[id].cookAt);

  for (const dish of dishes) {
    const slot = (id) => (dish.plating[id]?.[2] ?? 0.28) * V.s, drink = dish.drink;
    if (drink) {
      const pour = dish.stages.find((s) => s.type === 'fill'), top = Math.ceil((pour?.target ?? 0.8) * 10) + 1;
      for (let level = 0; level <= Math.min(10, top); level++) must.push(() => drawVessel(ctx, dish, 0, 0, V.s, { level: level / 10 }));
      if (drink.foam) for (const foam of [0.4, 0.6, 1]) rest.push(() => drawVessel(ctx, dish, 0, 0, V.s, { level: pour.target, foam }));
      if (pour) art(must, 'k_kettle', 216);
    } else must.push(() => drawVessel(ctx, dish, 0, 0, V.s, { plates }));
    for (const id of Object.keys(dish.plating)) art(must, id, slot(id));
    for (const id of dish.trays) {
      if (INGREDIENTS[id].source !== 'batch') { art(must, id, 96); continue; }
      for (const amount of [1, 0.83, 0.67, 0.5, 0.4]) art(amount === 1 ? must : rest, id, 96, { amount });
    }
    for (const s of dish.stages) {
      if (s.type === 'add') {
        for (const id of s.items) art(rest, id, needSize(s.items.length) * 0.92);
        if (s.target === 'pan') for (const id of s.items) { art(must, id, PAN[s.appliance].raw * bay.s, { d: 0 }); art(rest, id, 96, { d: 0 }); }
      }
      if (s.type === 'cook') cooking(s.result, s.appliance);
      if (s.type === 'taps' && s.result) art(must, s.result, slot(s.result));
      if (TOOLS[s.action]) art(must, TOOLS[s.action], { potong: 230, kacau: 220, tumbuk: 150 }[s.action]);
      if (s.action === 'tarik') art(must, 'k_mug', 118);
    }
  }
  return { must, rest };
}

/** Paper note with a bar over the empty kitchen while the jobs run. Returns a function that cancels it. */
export function showLoading(root, jobs, done) {
  const bar = el('i'), veil = el('div', { class: 'k-loading' }, el('div', { class: 'loading-note', role: 'status' }, el('b', null, 'Setting up the kitchen...'), el('span', null, bar)));
  root.append(veil);
  let next = 0, frame = requestAnimationFrame(function work() {
    const end = performance.now() + FRAME_MS;
    while (next < jobs.length && performance.now() < end) {
      try { jobs[next++](); } catch (e) { console.error(e); } // one broken picture must not keep the doors shut
    }
    bar.style.transform = `scaleX(${next / jobs.length})`;
    if (next < jobs.length) { frame = requestAnimationFrame(work); return; }
    veil.remove();
    done();
  });
  return () => cancelAnimationFrame(frame);
}
