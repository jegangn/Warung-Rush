// Campaign progress on plain save objects. Nothing here mutates the save it is given.
import { appliancesOf } from './recipe.js';
import { sen } from './grading.js';
import { hearts, stars } from './loyalty.js';
import { landDaily } from './daily.js';

// Same numbers as VENUES[].unlockPoints. dayUnlocked(save, day) receives no venue, so it needs them here.
const UNLOCK_POINTS = [0, 10, 24, 40, 58];

const LAST_DAY = 'v5d8'; // a medal here ends the campaign

const MULS = {
  heatlamp: [1, 1.25, 1.5, 1.75],
  burner: [1, 0.9, 0.82, 0.75],
  gas: [1, 1.5, 2],
  fans: [1, 1.1, 1.2, 1.3],
  tipjar: [1, 1.2, 1.4, 1.6],
};

export const medalPoints = save => Object.values(save.medals ?? {}).reduce((sum, m) => sum + (m.medal ?? 0), 0);

export const venueUnlocked = (save, venue) => medalPoints(save) >= venue.unlockPoints;

/** Tok Wan writes once per venue, and not to someone who already has a medal there. */
export const noteDue = (save, venue) => venueUnlocked(save, venue) && !save.seen.intro.includes(`venue${venue.id}`)
  && !Object.entries(save.medals).some(([id, m]) => id.startsWith(`v${venue.id}d`) && m.medal > 0);

export function dayUnlocked(save, day) {
  if (day.n === 1) return medalPoints(save) >= UNLOCK_POINTS[day.venue - 1];
  return (save.medals?.[`v${day.venue}d${day.n - 1}`]?.medal ?? 0) > 0;
}

const levels = (counts, of) => Object.fromEntries(Object.entries(counts ?? {}).map(([k, n]) => [k, of(n)]));

export function kitchenConfig(save, venue) {
  const lv = id => save.upgrades?.[id] ?? 0;
  const mul = id => MULS[id][Math.min(lv(id), MULS[id].length - 1)];
  return {
    bays: [...venue.bays, ...venue.extraBays.slice(0, lv('bay'))],
    wells: venue.wells + lv('well'),
    freshMul: mul('heatlamp'),
    portionsBonus: 2 * lv('bigpot'),
    cookMul: mul('burner'),
    patienceMul: mul('fans'),
    plates: 8 + 4 * lv('plates'),
    gasMul: mul('gas'),
    tipMul: mul('tipjar'),
    helper: lv('helper'),
    hearts: levels(save.regulars, hearts),
    stars: levels(save.mastery, stars),
  };
}

/** Pass `data` (the js/data index) so appliances needed by batch food are checked too. */
export function dishAvailable(save, dish, venue, data) {
  const { bays } = kitchenConfig(save, venue);
  return dish.venue <= venue.id
    && (!dish.premium || !!save.dishes?.includes(dish.id))
    && [...appliancesOf(dish, data?.BATCHES ?? {})].every(a => bays.includes(a));
}

const addTotals = (totals, { served, happy, sempurna, rushes }) => Object.fromEntries(
  Object.entries({ served, happy, perfect: sempurna, rushes }).map(([k, n]) => [k, (totals?.[k] ?? 0) + n]));

const addCounts = (counts, more = {}) => {
  const sum = { ...counts };
  for (const [k, n] of Object.entries(more)) sum[k] = (sum[k] ?? 0) + n;
  return sum;
};

/** In endless mode `dayId` is the venue id and the score is the number of orders served that were not Gagal. The Daily Special is 'daily'. */
export function applyDayResult(save, dayId, result, mode) {
  if (mode === 'practice') return save;
  const { stats } = result;
  const next = {
    ...save, rm: sen(save.rm + result.total), totals: addTotals(save.totals, stats),
    regulars: addCounts(save.regulars, stats.friends), mastery: addCounts(save.mastery, stats.perfects),
  };
  if (dayId === 'daily') return landDaily(next, result);
  if (mode === 'endless') {
    const score = stats.served - stats.gagal;
    next.endless = { ...save.endless, [dayId]: Math.max(score, save.endless?.[dayId] ?? 0) };
    return next;
  }
  const old = save.medals?.[dayId];
  const santai = mode === 'santai';
  const best = !old || result.medal > old.medal ? { medal: result.medal, rating: result.rating, santai }
    : result.medal < old.medal ? old
    : { medal: old.medal, rating: Math.max(old.rating, result.rating), santai: old.santai && santai };
  next.medals = { ...save.medals, [dayId]: best };
  if (dayId === LAST_DAY && result.medal > 0) next.ended = true;
  return next;
}

/** `data` (the js/data index) supplies the prices. Reasons: 'unknown' | 'owned' | 'max' | 'money'. */
export function buy(save, kind, id, data) {
  const fail = reason => ({ ok: false, save, reason });
  const item = kind === 'dish' ? data?.DISHES[id]
    : (kind === 'upgrade' ? data?.UPGRADES : data?.COSMETICS)?.find(x => x.id === id);
  if (!item) return fail('unknown');

  const level = save.upgrades?.[id] ?? 0;
  const owned = kind === 'dish' ? !item.premium || !!save.dishes?.includes(id)
    : kind === 'cosmetic' && !!save.cosmetics?.owned?.includes(id);
  if (owned) return fail('owned');
  if (kind === 'upgrade' && level >= item.costs.length) return fail('max');

  const cost = kind === 'upgrade' ? item.costs[level] : kind === 'dish' ? item.premium : item.cost;
  if (save.rm < cost) return fail('money');

  const next = { ...save, rm: sen(save.rm - cost) };
  if (kind === 'upgrade') next.upgrades = { ...save.upgrades, [id]: level + 1 };
  else if (kind === 'dish') next.dishes = [...(save.dishes ?? []), id];
  else next.cosmetics = { ...save.cosmetics, [item.kind]: id, owned: [...(save.cosmetics?.owned ?? []), id] };
  return { ok: true, save: next };
}
