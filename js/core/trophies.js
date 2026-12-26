// What earns each trophy. Names and pictures are in js/data/trophies.js; nothing here mutates the save it is given.

const MIN_SERVED = 8; // a day with fewer orders is too easy to keep clean

// A finished day in normal mode.
const DAY = {
  clean_sheet: ({ stats }) => stats.gagal === 0 && stats.expired === 0,
  perfect_day: ({ stats }) => stats.sempurna === stats.served && stats.expired === 0,
  rush_tamer: ({ stats }) => stats.rushes >= 2 && stats.rushesClean === stats.rushes,
  crowd_pleaser: ({ stats }) => stats.happy >= 30,
  spotless: ({ stats, medal }, day) => day.twist === 'inspector' && stats.fines === 0 && medal >= 1,
  rain_or_shine: ({ medal }, day) => day.twist === 'rain' && medal === 3,
  by_heart: ({ medal }, day, save) => save.settings.hints === false && medal === 3,
};

// A normal day or an Open Late shift, however short.
const SHIFT = {
  on_a_roll: stats => stats.bestStreak >= 15,
  unstoppable: stats => stats.bestStreak >= 40,
  critics_choice: stats => stats.criticsWon >= 1,
};

const medalOf = (save, day) => save.medals[day.id]?.medal ?? 0;
const venueDone = n => (save, { DAYS }) => DAYS.filter(d => d.venue === n).every(d => medalOf(save, d) >= 1);

// The save alone, so old saves earn these too.
const CAREER = {
  // or any medal: saves from before the career totals existed
  first_plate: save => save.totals.served >= 1 || Object.values(save.medals).some(m => m.medal > 0),
  regulars: save => save.totals.served >= 500,
  feed_the_nation: save => save.totals.served >= 2500,
  gold_standard: save => Object.values(save.medals).filter(m => m.medal === 3).length >= 10,
  solid_gold: (save, { DAYS }) => DAYS.every(d => medalOf(save, d) === 3),
  venue_1: venueDone(1),
  venue_2: venueDone(2),
  venue_3: venueDone(3),
  venue_4: venueDone(4),
  venue_5: venueDone(5),
  the_letter: save => save.ended,
  fully_kitted: (save, { UPGRADES }) => UPGRADES.every(u => (save.upgrades[u.id] ?? 0) >= u.costs.length),
  full_menu: (save, { DISHES }) => Object.values(DISHES).every(d => !d.premium || save.dishes.includes(d.id)),
  night_owl: save => Object.values(save.endless).some(n => n >= 50),
};

/**
 * `ctx` is the day just finished, `{ day, mode, result, now }` with `day` null in endless mode; null checks the career
 * rules only. `data` is the js/data index. `fresh` lists the ids earned by this call. A time of 0 still means earned.
 */
export function awardTrophies(save, ctx, data) {
  const { day, mode, result, now = 0 } = ctx ?? {};
  const wholeDay = mode === 'normal' && result.stats.served >= MIN_SERVED;
  const shift = mode === 'normal' || mode === 'endless';
  const earned = id => DAY[id] ? wholeDay && DAY[id](result, day, save)
    : SHIFT[id] ? shift && SHIFT[id](result.stats)
    : CAREER[id](save, data);
  const had = save.trophies ?? {};
  const fresh = data.TROPHIES.map(t => t.id).filter(id => !(id in had) && earned(id));
  if (!fresh.length) return { save, fresh };
  return { save: { ...save, trophies: { ...had, ...Object.fromEntries(fresh.map(id => [id, now])) } }, fresh };
}
