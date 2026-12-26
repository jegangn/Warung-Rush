// Customers who become regulars (hearts) and dishes the player has mastered (stars). Both are counted over the whole career.
export const HEARTS = [3, 8, 15]; // happy serves
export const STARS = [5, 20, 50]; // perfect plates
export const FAV_CHANCE = 0.5; // a favourite on the menu is ordered this often
export const HEART_TIP = 0.1;
export const STAR_PAY = 0.05;

const level = (n, steps) => steps.filter(s => n >= s).length;

export const hearts = n => level(n, HEARTS);
export const stars = n => level(n, STARS);

/** How many more for the next level; null at the top. */
export function toNext(n, steps) {
  const next = steps.find(s => n < s);
  return next === undefined ? null : next - n;
}

const rose = (before = {}, after = {}, of) => Object.keys(after).filter(k => of(after[k]) > of(before[k] ?? 0));

/** The customers and dishes that went up a level between two saves. */
export const gains = (before, after) => ({
  regulars: rose(before.regulars, after.regulars, hearts),
  dishes: rose(before.mastery, after.mastery, stars),
});
