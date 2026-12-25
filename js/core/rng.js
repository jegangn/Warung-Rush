// Seeded random numbers (mulberry32). The only source of randomness in the core.
export function makeRng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = n => Math.floor(next() * n);
  const pick = arr => arr[int(arr.length)];
  const weighted = list => {
    let r = next() * list.reduce((sum, x) => sum + x.w, 0);
    return list.find(x => x.w > 0 && (r -= x.w) < 0) ?? list[list.length - 1];
  };
  return { next, int, pick, weighted };
}
