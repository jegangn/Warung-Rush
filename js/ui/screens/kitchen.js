// The kitchen: runs one service and connects it to the picture, the customers, the order slips, the controls and the sound.
import { createService } from '../../core/service.js';
import { dailyDay, dailySeed } from '../../core/daily.js';
import { applyDayResult, dishAvailable, kitchenConfig } from '../../core/progress.js';
import { awardTrophies } from '../../core/trophies.js';
import { appliancesOf } from '../../core/recipe.js';
import { botStep } from '../../core/bot.js';
import * as data from '../../data/index.js';
import '../../art/painters/index.js';
import { el, rm } from '../widgets.js';
import { stageScale } from '../../app/stage.js';
import { choreNeeds, createScene, makeLayout, typeScale } from '../kitchen/scene.js';
import { createCrowd } from '../kitchen/crowd.js';
import { createTickets } from '../kitchen/tickets.js';
import { createTrays } from '../kitchen/trays.js';
import { createBoard } from '../kitchen/board.js';
import { createHud, createNotes, openPause } from '../kitchen/hud.js';
import { createPrep, menuBatches, openWellMenu } from '../kitchen/wells.js';
import { bindKeys, hold, press } from '../kitchen/input.js';
import { showLoading, warmJobs } from '../kitchen/warm.js';
import { canCoach, COACHED, createCoach, lessonSeed } from '../kitchen/coach.js';
import { createCards, markSeen } from '../kitchen/cards.js';
import { openGuide } from './guide.js';

const { APPLIANCES, BATCHES, DAYS, DISHES, INGREDIENTS, VENUES } = data;
const GRADE_NAMES = { sempurna: 'PERFECT', sedap: 'GOOD', bolehlah: 'OKAY', gagal: 'FAILED' };
const POUR_WORDS = { perfect: ['Spot on!', 'good'], ok: ['Okay', ''], bad: ['Missed the line', 'bad'] };
const HIT_WORDS = { perfect: ['Nice!', 'good'], ok: ['Okay', ''], bad: ['Missed', 'bad'] };

const SLOW_FRAME = 0.024, SLOW_FOR = 2; // seconds

/** Up to six dishes across the categories, at most two drinks, this venue's own dishes first. */
function endlessMenu(open, venue) {
  const own = [...open.filter((d) => d.venue === venue.id), ...open.filter((d) => d.venue !== venue.id)];
  const menu = own.filter((d) => d.category === 'drink').slice(0, 1);
  const count = (c) => menu.filter((d) => d.category === c).length;
  while (menu.length < 6) {
    const left = own.filter((d) => !menu.includes(d) && (d.category !== 'drink' || count('drink') < 2));
    if (!left.length) break;
    menu.push(left.sort((a, b) => count(a.category) - count(b.category))[0]); // a stable sort keeps own dishes first
  }
  return menu.map((d) => d.id);
}

/** What to play, from the router params; null when there is no Daily Special to play. */
function plan({ dayId, menu, practice, endless, daily }, save) {
  if (practice) {
    const dish = DISHES[practice], venue = VENUES.find((v) => v.id === dish.venue);
    const kitchen = kitchenConfig(save, venue), batches = menuBatches({ menu: [practice], kitchen: { bays: Object.keys(APPLIANCES) } });
    // A practised dish always gets every pan and well it needs.
    const needs = new Set([...appliancesOf(dish, BATCHES), ...batches.map((b) => BATCHES[b].cookAt).filter((a) => a !== 'well')]);
    kitchen.bays = [...kitchen.bays, ...[...needs].filter((a) => !kitchen.bays.includes(a))].slice(-6);
    kitchen.wells = Math.max(kitchen.wells, batches.length);
    return { mode: 'practice', venue, kitchen, day: { modChance: 0.25 }, menu: [practice], title: `Practice: ${dish.name}` };
  }
  const day = daily ? dailyDay(save, data) : DAYS.find((d) => d.id === dayId);
  if (daily && !day) return null;
  const venue = VENUES.find((v) => v.id === (endless ? +endless : day.venue)), kitchen = kitchenConfig(save, venue);
  const open = Object.values(DISHES).filter((d) => dishAvailable(save, d, venue, data));
  if (endless) {
    const last = DAYS.filter((d) => d.venue === venue.id).at(-1);
    return {
      mode: 'endless', venue, kitchen, title: `Open Late: ${venue.name}`, resultId: venue.id,
      day: { ...last, twist: null, rushes: [] }, menu: endlessMenu(open, venue),
    };
  }
  return {
    mode: save.settings.santai ? 'santai' : 'normal', day, venue, kitchen, title: daily ? day.title : `Day ${day.n}: ${day.title}`, resultId: day.id,
    seed: daily ? dailySeed(day.date) : null, // every try that date is the same shift
    menu: menu?.length ? menu : [...new Set([...day.required, ...open.map((d) => d.id)])].slice(0, day.slots),
  };
}

export function mount(root, params, app) {
  const { save, audio } = app;
  const planned = plan(params, save);
  if (!planned) return void app.go('map');
  const { mode, day, venue, kitchen, menu, title, resultId, seed } = planned;
  const hints = save.settings.hints;
  const make = (seed) => createService({ day, venue, menu, kitchen, mode, data, hintsOff: !hints, seed });
  const coached = !!day.tutorial && !save.seen.intro.includes('tutorial') && canCoach(menu);
  const service = make(coached ? lessonSeed(make) : params.seed ?? seed ?? (Math.random() * 2 ** 31) | 0);
  const { state } = service;
  const L = makeLayout(state.bays.length, state.wells.length, save.settings.lefty);

  const night = ['night', 'mamak', 'seaside'].includes(venue.ambience);
  const crowd = createCrowd(state, { night });
  const scene = createScene({ root, service, crowd, layout: L, venue, save });
  const light = root.appendChild(el('div', { class: `k-light ${venue.ambience}` }));
  root.classList.toggle('no-keys', !matchMedia('(pointer: fine)').matches);
  function setType() {
    root.style.setProperty('--t', typeScale().toFixed(3));
    root.classList.toggle('small', typeScale() > 1.15);
  }
  setType();

  const known = new Map(); // tickets stay here for one frame after core drops them
  let lastItems = [], cueKinds = [];
  let frame = 0, last = 0, clock = 0, paused = null, shutGuide = null, robot = null, over = false;
  let addFrom = null, closeMenu = null, coach = null, started = false;
  const later = new Set();
  const after = (ms, fn) => { const t = setTimeout(() => { later.delete(t); fn(); }, ms); later.add(t); };

  const selected = () => state.tickets.find((t) => t.id === state.selected);
  const portionsOf = (id) => state.wells.reduce((n, w) => n + (w.batchId === id && w.state === 'ready' ? w.portions : 0), 0);
  const live = () => !paused && !cards.open && (state.phase === 'open' || state.phase === 'closing');
  const wellSpot = (i) => L.wells[i];

  // ---------- actions ----------

  function addItem(id, from) {
    if (!live()) return;
    addFrom = from;
    const r = service.addItem(id);
    if (r.ok) return pump();
    addFrom = null;
    pump(); // shows wrong_item and plates_out at once
    const tk = selected(), y = from.y - 76;
    const say = (text) => { audio.play('wrong'); notes.note(text, from.x, y); };
    if (r.reason === 'no_ticket') say('Pick a docket first');
    if (r.reason === 'not_add') say(tk.status === 'ready' ? 'Done: ring the bell' : 'Not now');
    if (r.reason === 'no_bay') say(`No free ${APPLIANCES[tk.stages[tk.stageIndex].appliance].name.toLowerCase()}`);
    if (r.reason === 'no_portion') {
      const cooking = state.wells.some((w) => w.batchId === id && w.state === 'cooking');
      say(cooking ? `${BATCHES[id].name} still cooking` : `Out of ${BATCHES[id].name.toLowerCase()}: cook more`);
    }
  }

  function tapBay(i) {
    if (!live()) return;
    const { item } = state.bays[i], spot = L.bays[i];
    const r = service.tapBay(i);
    if (r.what === 'pull' && item.ticketId) service.selectTicket(item.ticketId);
    if (r.what === 'too_early') { audio.play('tap'); notes.note('Not cooked yet', spot.x, spot.y - 110); }
    if (r.what === 'none') { audio.play('tap'); scene.animateBay(i, 'nudge'); }
    if (item?.state === 'loading' && item.ticketId) service.selectTicket(item.ticketId);
    pump();
  }

  function tapWell(i) {
    const w = state.wells[i], spot = wellSpot(i);
    if (paused || state.phase === 'done') return;
    audio.play('tap');
    if (state.phase !== 'prep') {
      if (w.state === 'ready' && selected()?.need.includes(w.batchId)) return addItem(w.batchId, spot);
      if (w.state === 'cooking') {
        const at = APPLIANCES[BATCHES[w.batchId].cookAt];
        return notes.note(at ? `Still in the ${at.name.toLowerCase()}` : 'Still cooking', spot.x + 60, spot.top);
      }
    }
    closeMenu?.();
    closeMenu = openWellMenu(root, service, L, i, {
      batches: menuBatches(service.config),
      onPick: (id) => state.phase === 'prep' ? setWell(i, id) : cookBatch(i, id),
      onBin: () => { if (state.phase === 'prep') setWell(i, null); else { service.binWell(i); pump(); } },
    });
  }
  function setWell(i, id) {
    if (service.setWellBatch(i, id).ok) audio.play('add');
  }
  function cookBatch(i, id) {
    const r = service.startBatch(i, id), spot = wellSpot(i);
    pump();
    if (r.ok) { if (BATCHES[id].cookAt === 'well') audio.play('ignite'); return; }
    if (r.reason === 'no_bay') { audio.play('wrong'); notes.note(`No free ${APPLIANCES[BATCHES[id].cookAt].name.toLowerCase()}`, spot.x + 70, spot.top); }
  }

  const act = {
    /** False when no pour was started, so that letting go has nothing to stop. */
    contextDown() {
      if (cards.open) return cards.ok();
      if (!live()) return;
      const tk = selected(), type = tk?.stages[tk.stageIndex]?.type;
      let pouring = false;
      if (type === 'fill') {
        pouring = service.fillStart().ok;
        if (pouring) audio.play('pour', { duration: 1.4 });
      } else if (type === 'taps') {
        const { action } = tk.stages[tk.stageIndex];
        if (service.tap().ok) {
          scene.tapped();
          audio.play({ potong: 'chop', tumbuk: 'chop', kacau: 'pour', kisar: 'pour', tepuk: 'flip' }[action] ?? 'add', action === 'kacau' ? { gain: 0.5 } : undefined);
        }
      } else if (type === 'timing') {
        const { action } = tk.stages[tk.stageIndex], r = service.hit();
        if (r.ok) {
          scene.tapped();
          scene.pulled();
          audio.play(action === 'tarik' ? 'tarik' : 'flip');
          notes.note(HIT_WORDS[r.grade][0], L.vessel.x + 70, L.vessel.y - 170, HIT_WORDS[r.grade][1], 900);
        }
      } else if (type === 'cook' && tk.status === 'needs_bay') {
        // Space or a tap on the food sends it to the first free pan.
        const { appliance } = tk.stages[tk.stageIndex], i = state.bays.findIndex((b) => b.type === appliance && !b.item);
        if (i >= 0) { tapBay(i); return false; }
        audio.play('wrong');
        notes.note(`No free ${APPLIANCES[appliance].name.toLowerCase()}`, L.vessel.x, L.vessel.y - 150);
      }
      pump();
      return pouring;
    },
    contextUp(cancelled) {
      if (cancelled) stopPour();
      else service.fillStop();
      pump();
    },
    serve() {
      if (cards.open) return cards.ok();
      if (!live()) return;
      if (!service.serve().ok) { audio.play('wrong', { gain: 0.6 }); return; }
      scene.rang();
      pump();
    },
    bin() {
      if (!live()) return;
      service.binWork();
      pump();
    },
    pause: () => (shutGuide ? shutGuide() : paused ? resume() : pause()),
    ticket(i) { if (live() && state.tickets[i]) select(state.tickets[i].id); },
    tray(i) { const id = trays.idAt(i); if (id) addItem(id, L.trays[i]); },
  };
  function select(id) {
    if (!live()) return;
    service.selectTicket(id);
    audio.play('page', { gain: 0.6 });
  }
  // Something is always on the board: the most pressing order that hands can work on.
  function autoSelect() {
    if (state.selected !== null || !state.tickets.length || robot || coach?.guiding) return;
    const busy = (t) => (t.status === 'cooking' ? 1 : 0);
    service.selectTicket([...state.tickets].sort((a, b) => busy(a) - busy(b) || a.patience - b.patience)[0].id);
  }

  // ---------- controls ----------

  const area = (x, y, w, h, attrs) => el('button', { class: 'k-hit', style: `left:${x}px;top:${y}px;width:${w}px;height:${h}px`, ...attrs });
  L.bays.forEach((b, i) => root.append(press(area(b.x - b.w / 2, b.top, b.w, b.h, { 'data-bay': i, 'aria-label': `${APPLIANCES[state.bays[i].type].name} ${i + 1}` }), () => tapBay(i))));
  L.wells.forEach((w, i) => root.append(press(area(w.left, w.top, w.w, w.h, { 'data-well': i, 'aria-label': `Holding well ${i + 1}` }), () => tapWell(i))));
  for (const [kind, name, sound] of [['plates', 'Wash plates', 'wash'], ['gas', 'Swap gas', 'gas'], ['bin', 'Empty the bin', 'bin']]) {
    const c = L.chores[kind];
    root.append(hold(area(c.x - 64, c.y - 57, 128, 118, { 'data-chore': kind, 'aria-label': `${name}, hold` }), () => {
      if (!live()) return false;
      if (service.choreStart(kind).ok) return audio.play(sound);
      if (!state.chores.active) { audio.play('tap'); notes.note({ plates: 'No dirty plates', gas: 'Gas is still full', bin: 'Bin is empty' }[kind], c.x, c.y - 74); }
      return false;
    }, () => { if (state.chores.active?.kind === kind) service.choreStop(); }));
  }
  const board = createBoard(root, L, { hints, act });
  const trays = createTrays(root, L, { onTray: (id, i) => addItem(id, L.trays[i]) });
  const tickets = createTickets(root, { hearts: kitchen.hearts, onSelect: select, spot: crowd.spot });
  const notes = createNotes(root, [{ l: 0, r: 1392, t: 8, b: 218 }, ...L.bays.map((b) => ({ l: b.x - b.w / 2 + 6, r: b.x + b.w / 2 - 6, t: 480, b: 516 }))]);
  const cards = createCards({ root, layout: L, app, onOpen: handsOff });
  const hud = createHud(root, service, { onPause: () => pause(), onFinish: () => app.go('recipes') });
  const unbindKeys = bindKeys(act);

  let prep = null;
  function startDay() {
    if (mode === 'practice') {
      menuBatches(service.config).forEach((id, i) => service.setWellBatch(i, id));
      service.open();
    } else {
      root.classList.add('prepping');
      prep = createPrep(root, service, L, {
        title,
        onPick(id) {
          const set = state.wells.findIndex((w) => w.batchId === id);
          if (set >= 0) return setWell(set, null);
          const free = state.wells.findIndex((w) => !w.batchId);
          if (free >= 0) setWell(free, id);
          else notes.note('All wells are full', wellSpot(0).x + 130, wellSpot(0).top);
        },
        onOpen() { service.open(); },
      });
    }
    if (coached) {
      coach = createCoach({
        root, service, paused: () => !!paused || cards.open,
        onDone: () => markSeen(app, COACHED, ['tutorial']),
      });
    }
  }

  // ---------- what the kitchen says back ----------

  function react(e) {
    const spot = e.bay != null ? L.bays[e.bay] : null, well = e.well != null ? wellSpot(e.well) : null;
    const tk = known.get(e.id);
    if (e.type === 'served' && tk) scene.sendOff(tk);
    crowd.on(e);
    switch (e.type) {
      case 'ticket_new':
        audio.play('docket');
        if (e.vip) notes.banner('THE CRITIC IS HERE', 'This one must be perfect');
        if (e.mods.length) cards.want('mods', { dish: DISHES[e.dishId], labels: DISHES[e.dishId].mods.filter((m) => e.mods.includes(m.id)).map((m) => m.label) });
        break;
      case 'ticket_expired':
        audio.play('expire');
        notes.note([`#${e.id} walked out`, 'Too late'], 180, 262, 'bad', 1900);
        coach?.freeDone();
        break;
      case 'served': {
        audio.play(`serve_${e.grade}`);
        if (e.pay) after(260, () => audio.play('coin'));
        const read = coach && !coach.over;
        const paper = notes.note([GRADE_NAMES[e.grade], `+${rm(e.pay)}${e.tip ? `  tip ${rm(e.tip)}` : ''}`], L.vessel.x - 30, 600, `grade ${e.grade}`, read && coach.guiding ? Infinity : 1800);
        if (read) coach.served(e.grade, paper);
        break;
      }
      case 'item_added':
        audio.play('add');
        if (tk) {
          const i = DISHES[tk.dishId].trays.indexOf(e.item);
          if (!addFrom || addFrom === L.trays[i]) scene.dipTray(i);
          scene.flyItem(addFrom ?? L.trays[i], tk, e.item, e.bay);
        }
        break;
      case 'wrong_item':
        audio.play('wrong');
        if (tk) scene.shakeTray(DISHES[tk.dishId].trays.indexOf(e.item));
        break;
      case 'stage_done': {
        const done = tk?.stages[tk.stageIndex - 1];
        if (done?.type === 'fill') notes.note(POUR_WORDS[e.grade][0], L.vessel.x, L.vessel.y - 165, POUR_WORDS[e.grade][1], 1000);
        break;
      }
      case 'cook_start':
        audio.play('sizzle_in');
        if (APPLIANCES[state.bays[e.bay].type].gas) audio.play('ignite', { gain: 0.6 });
        scene.fx.steam(spot.x, spot.y, 0.8);
        break;
      case 'cue':
        cueKinds[e.bay] = e.kind;
        audio.play('tap', { rate: 1.5 });
        if (state.bays[e.bay].item) cards.want(e.kind, { type: state.bays[e.bay].type, result: state.bays[e.bay].item.result });
        break;
      case 'cue_hit': {
        const kind = cueKinds[e.bay];
        audio.play(kind === 'toss' ? 'toss' : 'flip');
        scene.animateBay(e.bay, kind);
        scene.fx.splash(spot.x, spot.y);
        scene.fx.steam(spot.x, spot.y - 10, 0.9);
        if (e.grade === 'perfect') scene.fx.spark(spot.x, spot.y);
        break;
      }
      case 'cue_missed': notes.note('Missed it!', spot.x, spot.y - 110, 'bad', 1000); break;
      case 'pulled':
        audio.play('pull');
        if (lastItems[e.bay]) scene.flyPulled(e.bay, lastItems[e.bay]);
        break;
      case 'burnt':
        audio.play('burnt');
        scene.fx.smoke(spot.x, spot.y, 1.4);
        notes.note('Burnt!', spot.x, spot.y - 110, 'bad');
        break;
      case 'binned': audio.play('bin'); break;
      case 'bin_full': audio.play('wrong'); notes.note('Bin is full', L.chores.bin.x, L.chores.bin.y - 80, 'bad'); break;
      case 'batch_ready': audio.play('bell', { gain: 0.4 }); notes.note(`${BATCHES[state.wells[e.well].batchId].name} ready`, well.x + 40, well.top, 'good', 1200); break;
      case 'batch_stale': notes.note(`${BATCHES[state.wells[e.well].batchId].name} gone stale`, well.x + 40, well.top, 'bad'); break;
      case 'well_empty': notes.note(`Out of ${BATCHES[state.wells[e.well].batchId].name.toLowerCase()}`, well.x + 40, well.top); cards.want('batch', { batchId: state.wells[e.well].batchId }); break;
      case 'plates_out': audio.play('wrong'); notes.note('No clean plates: wash up first', L.chores.plates.x + 60, L.chores.plates.y - 80, 'bad'); break;
      case 'gas_low': notes.note('Gas running low', L.chores.gas.x, L.chores.gas.y - 80); break;
      case 'gas_out': audio.play('wrong'); notes.note('Out of gas: swap it', L.chores.gas.x, L.chores.gas.y - 80, 'bad', 2400); break;
      case 'chore_done': if (e.helper) audio.play(e.kind === 'plates' ? 'wash' : e.kind, { gain: 0.4 }); break;
      case 'fine': audio.play('wrong'); notes.note(['Fined!', `-${rm(e.amount)}`], 1420, 262, 'bad', 2200); break;
      case 'rush_soon': audio.play('docket', { gain: 0.5 }); notes.banner('RUSH HOUR SOON', 'A crowd is on its way'); break;
      case 'rush_start': hud.rushStart(e.len); audio.play('rush'); notes.banner('RUSH HOUR', 'Orders come faster now'); break;
      case 'rush_end':
        if (e.clean) { audio.play('coin'); notes.note(['RUSH CLEARED', `+${rm(e.bonus)}`], 1488, 262, 'good', 2600); }
        else notes.note('Rush over', 1488, 262, '', 1800);
        break;
      case 'queue_left': notes.note(`${e.n} went home`, 1488, 330, '', 2200); break;
      case 'closing': notes.banner('DOORS CLOSED', 'Finish the orders at the counter'); break;
      case 'day_end': finishDay(e.result); break;
    }
  }

  /** Answer everything core has reported since the last call. */
  function pump() {
    for (const tk of state.tickets) known.set(tk.id, tk);
    for (const e of service.drainEvents()) react(e);
    addFrom = null;
    lastItems = state.bays.map((b) => b.item);
    for (const id of known.keys()) if (!state.tickets.some((t) => t.id === id)) known.delete(id);
  }

  function finishDay(result) {
    over = true;
    robot?.resolve(result);
    notes.banner('CLOSED', mode === 'endless' ? 'Three orders lost' : 'Time to count the till', true);
    // Saved now, not on the receipt: the app may be closed while the banner hangs.
    const before = app.save;
    const ctx = { day: mode === 'endless' ? null : day, mode, result, now: Date.now() };
    app.commit(awardTrophies(applyDayResult(before, resultId, result, mode), ctx, data).save);
    after(1700, () => app.go('receipt', { dayId: resultId, result, mode, before }));
  }

  // ---------- sound from state ----------

  const step = (v) => Math.round(Math.min(1, v) * 20) / 20;
  function ambience() {
    const gas = state.chores.gas.level > 0;
    const lit = (...types) => state.bays.filter((b) => types.includes(b.type) && b.item && (gas || !APPLIANCES[b.type].gas)).reduce((n, b) => n + (b.item.state === 'loading' ? 0.35 : 1), 0);
    const simmering = state.wells.filter((w) => w.state === 'cooking' && BATCHES[w.batchId].cookAt === 'well').length;
    audio.music(save.settings.music > 0);
    audio.loop('sizzle', step(lit('wok', 'griddle') * 0.5));
    audio.loop('fry', step(lit('fryer') * 0.6));
    audio.loop('boil', step(lit('pot', 'steamer') * 0.5 + simmering * 0.25));
    audio.loop('grill', step(lit('grill') * 0.6));
    audio.loop('crowd', mode === 'practice' ? 0 : step(0.1 + state.tickets.length * 0.08 + state.queue * 0.06 + (state.rush ? 0.15 : 0)));
    audio.loop('rain', state.twist === 'rain' ? 0.6 : 0);
    audio.loop('fan', 0.15);
  }

  // ---------- loop ----------

  function wellHints() {
    const hints = new Set(), add = (test) => state.wells.forEach((w, i) => { if (test(w)) hints.add(i); });
    if (prep) { if (prep.missing().length) add((w) => !w.batchId); return hints; }
    const wanted = state.tickets.some((t) => t.need.some((id) => INGREDIENTS[id].source === 'batch' && !portionsOf(id) && !state.wells.some((w) => w.batchId === id && w.state === 'cooking')));
    if (wanted) add((w) => w.state === 'empty' || w.state === 'stale');
    return hints;
  }

  function render(dt) {
    const tk = selected();
    crowd.update(dt);
    scene.draw(dt, { selected: tk, portionsOf, wellHints: wellHints() });
    tickets.update(state);
    trays.update(tk, portionsOf);
    board.update(tk);
    hud.update();
    prep?.update();
    light.classList.toggle('rush', state.rush);
  }

  // Cards for what is in hand now: the stage of the selected order, and chores that cannot wait.
  function teach() {
    const tk = selected(), stage = tk?.stages[tk.stageIndex];
    if (stage) cards.want(stage.type, { dish: DISHES[tk.dishId], stage, vessel: [...tk.vessel], level: tk.fill?.level ?? 0 });
    if (Object.values(choreNeeds(state.chores)).some(Boolean)) cards.want('chores');
  }

  // Too slow for too long: draw less. Never goes back up during the day.
  let slowTime = 0, slowFrames = 0, cheap = 0;
  function watchSpeed(dt) {
    if (cheap === 2 || state.phase === 'prep' || dt > 0.5) return; // sprites still loading, or one long stall: says nothing about speed
    slowTime += dt;
    slowFrames++;
    if (slowTime < SLOW_FOR) return;
    if (slowTime / slowFrames > SLOW_FRAME) scene.cheaper(++cheap);
    slowTime = slowFrames = 0;
  }

  function tick(now) {
    frame = requestAnimationFrame(tick);
    watchSpeed((now - last) / 1000);
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    clock += dt;
    if (robot && !over) {
      for (robot.due += dt * robot.speed; robot.due >= 0.05 && state.phase !== 'done'; robot.due -= 0.05) {
        botStep(service, robot.mind, robot.opts);
        service.update(0.05);
      }
    } else if (!cards.open) service.update(dt * (coach?.speed ?? 1));
    // Finish warming the sprite cache behind the clipboard, leaving air between the slow ones
    if (rest.length && state.phase === 'prep' && dt < 0.03) rest.shift()();
    if (prep && state.phase !== 'prep') {
      prep.remove();
      prep = null;
      closeMenu?.();
      root.classList.remove('prepping');
      audio.play('bell');
    }
    pump();
    autoSelect();
    render(dt);
    coach?.update(dt);
    if (!coach?.guiding && state.phase !== 'prep') teach();
    cards.update(dt, live() && (!coach || coach.over));
    ambience();
  }
  const run = () => { last = performance.now(); frame = requestAnimationFrame(tick); };

  // Stops the stream without grading it: core keeps the level, and the next hold carries on from there.
  // Core has no call for this (fillStop() ends the stage), so the flag is cleared here.
  function stopPour() {
    const tk = state.tickets.find((t) => t.fill?.filling);
    if (tk) tk.fill.filling = false;
  }
  function handsOff() {
    stopPour();
    service.choreStop();
  }
  function pause() {
    if (paused || over || !started) return;
    cancelAnimationFrame(frame);
    handsOff();
    audio.stopAll();
    pauseMenu();
  }
  function pauseMenu() {
    paused = openPause(root, title, [
      ['Resume', 'resume', resume],
      ['How to play', 'guide', guide],
      mode === 'practice' ? null : ['Restart day', 'restart', () => app.go('kitchen', params)],
      [mode === 'practice' ? 'Back to recipes' : 'Quit to map', 'quit', () => app.go(mode === 'practice' ? 'recipes' : 'map')],
    ].filter(Boolean));
  }
  // `paused` is whatever covers the stopped kitchen: the menu, or the guide in its place.
  function guide() {
    paused();
    paused = openGuide(root, app, shutGuide = () => {
      shutGuide = null;
      paused();
      pauseMenu();
    });
  }
  function resume() {
    if (!paused || document.hidden || portrait.matches) return;
    paused();
    paused = null;
    run();
  }

  const portrait = matchMedia('(orientation: portrait)');
  const onHidden = () => { if (document.hidden) pause(); };
  const onTurn = () => { if (portrait.matches) pause(); };
  let madeAt = stageScale();
  const onResize = () => {
    if (!started) return; // start() catches up
    madeAt = stageScale();
    setType();
    scene.resize();
    tickets.resize();
    coach?.resize();
    hud.resize();
    render(0);
    onTurn();
  };
  document.addEventListener('visibilitychange', onHidden);
  portrait.addEventListener('change', onTurn);
  window.addEventListener('stage:resize', onResize);

  const debug = window.__kitchen = {
    service,
    get paused() { return !!paused; },
    get clock() { return clock; },
    /** Let the headless player play this service. Resolves with the result when the day ends. */
    bot: (opts = {}) => new Promise((resolve) => { robot = { speed: opts.speed ?? 1, opts, mind: {}, due: 0, resolve }; }),
  };

  const { must, rest } = warmJobs(service, L, save.cosmetics.plates, night);
  const stopLoading = showLoading(root, [...scene.baseJobs, ...must], () => {
    startDay();
    started = true;
    if (stageScale() !== madeAt) onResize();
    render(0);
    run();
    onHidden();
    onTurn();
  });

  return () => {
    stopLoading();
    coach?.leave();
    cancelAnimationFrame(frame);
    for (const t of later) clearTimeout(t);
    document.removeEventListener('visibilitychange', onHidden);
    portrait.removeEventListener('change', onTurn);
    window.removeEventListener('stage:resize', onResize);
    unbindKeys();
    scene.free();
    audio.stopAll();
    if (window.__kitchen === debug) delete window.__kitchen;
  };
}
