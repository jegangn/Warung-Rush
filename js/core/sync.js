// Online save: the save code that names one game, and how two copies of that game become one.

/** Letters and digits that cannot be mistaken for one another when read off a screen (no I, O, 0, 1). */
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const CODE = /^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/;

const dashed = (c) => `${c.slice(0, 4)}-${c.slice(4, 8)}-${c.slice(8)}`;

/** A new code: 12 random characters, 60 bits. `bytes` is 12 random bytes. */
export function newCode(bytes = crypto.getRandomValues(new Uint8Array(12))) {
  return dashed([...bytes].map((b) => LETTERS[b % 32]).join(''));
}

/** What the player typed, tidied: case, spaces and dashes do not matter. '' when it cannot be a code. */
export function readCode(text) {
  const code = dashed(String(text).toUpperCase().replace(/[^A-Z0-9]/g, ''));
  return CODE.test(code) ? code : '';
}

const union = (a = [], b = []) => [...new Set([...a, ...b])];
const most = (a = {}, b = {}) => Object.fromEntries(union(Object.keys(a), Object.keys(b)).map((k) => [k, Math.max(a[k] ?? 0, b[k] ?? 0)]));

/**
 * This device's save and the copy from the server, as one. Nothing earned is lost: the better medal of each day,
 * every trophy, upgrade and dish, the larger count of every regular and mastered dish. Money, the last menus and the
 * Daily Special come from whichever was played last (`at`). Settings stay this device's own. A game that was started over (`born`) replaces the older game whole.
 */
export function mergeSaves(mine, theirs) {
  const born = (s) => s.born ?? 0, at = (s) => s.at ?? 0;
  if (born(mine) !== born(theirs)) return born(mine) > born(theirs) ? mine : { ...theirs, settings: mine.settings };
  const [late, early] = at(mine) >= at(theirs) ? [mine, theirs] : [theirs, mine];
  const medals = { ...late.medals };
  for (const [id, m] of Object.entries(early.medals)) {
    const o = medals[id];
    if (!o || m.medal > o.medal || (m.medal === o.medal && m.rating > o.rating)) medals[id] = m;
  }
  const trophies = { ...late.trophies };
  for (const [id, t] of Object.entries(early.trophies ?? {})) trophies[id] = Math.min(t, trophies[id] ?? t);
  const { daily } = late, old = early.daily;
  // Two devices that both cooked today's special: the better try counts, so the envelope is not paid twice.
  const today = old.date === daily.date ? { medal: Math.max(daily.medal, old.medal), rating: Math.max(daily.rating, old.rating) } : {};
  const run = old.last > daily.last ? { last: old.last, streak: old.streak } : {};
  return {
    ...late,
    medals,
    trophies,
    upgrades: most(late.upgrades, early.upgrades),
    dishes: union(late.dishes, early.dishes),
    cosmetics: { ...late.cosmetics, owned: union(late.cosmetics.owned, early.cosmetics.owned) },
    settings: mine.settings,
    seen: { techniques: union(late.seen.techniques, early.seen.techniques), intro: union(late.seen.intro, early.seen.intro) },
    endless: most(late.endless, early.endless),
    totals: most(late.totals, early.totals),
    regulars: most(late.regulars, early.regulars),
    mastery: most(late.mastery, early.mastery),
    daily: { ...daily, ...today, ...run, best: Math.max(daily.best, old.best), won: Math.max(daily.won, old.won) },
    ended: late.ended || early.ended,
  };
}
