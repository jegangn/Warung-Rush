// The Daily Special: one shift per calendar date, the same on every try. Dates are 'YYYY-MM-DD' keys; nothing here reads the clock.
import { makeRng } from './rng.js';
import { sen } from './grading.js';
import { appliancesOf } from './recipe.js';
import { dishAvailable } from './progress.js'; // progress.js imports this file too: use it inside functions only

const OPENS_AT = 3; // days with a medal
const TWISTS = ['', '', 'rain', 'kenduri', 'festival', 'gas', 'inspector', 'critic'];
export const DAILY_PAY = 25;

/** The local date of a Date. */
export const dateKey = date => [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(n => String(n).padStart(2, '0')).join('-');

// A key alone is read as UTC, so the clock changes of a time zone cannot shift it.
export function dayBefore(key) {
  const d = new Date(key);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

export const dailySeed = date => Number(date.replaceAll('-', ''));

export const dailyOpen = save => Object.values(save.medals).filter(m => m.medal > 0).length >= OPENS_AT;

function rollMenu(rng, pool, slots, rain) {
  const drinks = pool.filter(d => d.category === 'drink'), hot = drinks.filter(d => d.hot);
  const menu = drinks.length ? [rng.pick(rain && hot.length ? hot : drinks)] : [];
  const food = pool.filter(d => d.category !== 'drink');
  if (food.length && slots > 1) menu.push(rng.pick(food)); // never a menu of drinks alone
  const left = pool.filter(d => !menu.includes(d));
  while (menu.length < slots && left.length) menu.push(...left.splice(rng.int(left.length), 1));
  return menu.map(d => d.id);
}

/** The save with the special of `date` on it; the same object when there is nothing to change. */
export function rollDaily(save, date, data) {
  const now = save.daily.date;
  // One date back is a flight west or a clock put right, not a new day: the special in hand stays.
  if (!dailyOpen(save) || now === date || (now && dayBefore(now) === date)) return save;
  const done = data.DAYS.filter(d => save.medals[d.id]?.medal > 0);
  const venues = data.VENUES.filter(v => done.some(d => d.venue === v.id));
  if (!venues.length) return save;
  const rng = makeRng(dailySeed(date));
  const venue = rng.pick(venues);
  const day = rng.pick(done.filter(d => d.venue === venue.id));
  const twist = rng.pick(TWISTS);
  const pool = Object.values(data.DISHES).filter(d => dishAvailable(save, d, venue, data));
  const menu = rollMenu(rng, pool, day.slots, twist === 'rain');
  const gas = menu.some(id => [...appliancesOf(data.DISHES[id], data.BATCHES)].some(a => data.APPLIANCES[a]?.gas));
  const { last, streak } = save.daily;
  return { ...save, daily: {
    ...save.daily, date, venue: venue.id, from: day.id, twist: twist === 'gas' && !gas ? '' : twist, menu, // low gas means nothing without a flame
    medal: 0, rating: 0, streak: last === date || last === dayBefore(date) ? streak : 0,
  } };
}

/** The special as a day to play, shaped like an entry of DAYS; null when there is none or this version lacks a part of it. */
export function dailyDay(save, data) {
  const { date, venue, from, twist, menu } = save.daily;
  const day = data.DAYS.find(d => d.id === from);
  if (!date || !day || day.venue !== venue || !menu.length || !menu.every(id => data.DISHES[id])) return null;
  const { duration, spawn, maxTickets, rushes, modChance } = day;
  return {
    id: 'daily', venue, n: 0, title: 'Daily Special', blurb: data.DAILY_BLURBS[new Date(date).getUTCDay()], twist: twist || null,
    duration, required: menu, slots: menu.length, spawn, maxTickets, rushes, modChance, date,
  };
}

/** What Tok Wan's envelope held, for the result that turned `before` into `after`. */
export const dailyBonus = (before, after) => DAILY_PAY * Math.max(0, after.daily.medal - before.daily.medal);

/** Puts a result on the special that was started, whatever the date is by now. Called by applyDayResult. */
export function landDaily(save, { medal, rating }) {
  const d = save.daily;
  if (!medal || !d?.date) return save;
  const daily = { ...d, medal: Math.max(d.medal, medal), rating: Math.max(d.rating, rating) };
  if (!d.medal) {
    daily.won++;
    daily.streak = d.last === dayBefore(d.date) ? d.streak + 1 : 1;
    daily.last = d.date;
    daily.best = Math.max(d.best, daily.streak);
  }
  const next = { ...save, daily };
  return { ...next, rm: sen(save.rm + dailyBonus(save, next)) };
}
