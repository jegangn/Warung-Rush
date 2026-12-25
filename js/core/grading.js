export const GRADES = ['sempurna', 'sedap', 'bolehlah', 'gagal'];
const PAY = { sempurna: 1, sedap: 0.8, bolehlah: 0.5, gagal: 0 };

export function orderGrade({ grades, mistakes, raw }) {
  if (raw) return 'gagal';
  const count = g => grades.filter(x => x === g).length;
  const score = mistakes * 2 + count('bad') * 2 + count('ok');
  return score === 0 ? 'sempurna' : score <= 2 ? 'sedap' : score <= 5 ? 'bolehlah' : 'gagal';
}

/** RM to whole sen. */
export const sen = x => Math.round(x * 100) / 100;

export const payFor = (price, grade, vip) => sen(price * PAY[grade] * (vip ? 3 : 1));

export function tipFor(pay, grade, patienceFrac, streak, tipMul, hintsOff) {
  if (grade !== 'sempurna' && grade !== 'sedap') return 0;
  const tip = pay * 0.25 * patienceFrac * (1 + Math.min(streak, 10) * 0.1) * tipMul * (hintsOff ? 1.15 : 1);
  return Math.round(tip * 10) / 10;
}

export function dayRating({ served, sempurna, sedap, bolehlah, expired }) {
  const orders = served + expired;
  return orders ? (sempurna + 0.7 * sedap + 0.3 * bolehlah) / orders : 0;
}

export function medalFor(rating) {
  const r = rating + 1e-9; // 2.7 / 3 must count as 0.9
  return r >= 0.9 ? 3 : r >= 0.72 ? 2 : r >= 0.5 ? 1 : 0;
}
