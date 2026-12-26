// Customers at the serving hatch: front-view head and shoulders.
// Everything here works in hundredths of s: the box runs from -50 to 50, eyes sit at y = -17, the chin near 7.
// A person is built from LOOKS plus a seed taken from the name. The mood only changes brows, eyes, mouth, cheeks and tilt.
import { register } from '../registry.js';
import { TAU, makeCanvas, rng, hash, col, mix, tone, clamp, lerp, ellipse, layer, roundRect, lin, rad } from '../paint.js';
import { CUSTOMERS, LOOKS } from '../../data/customers.js';
import { blurred } from './hatch.js';

export const MOODS = ['delighted', 'happy', 'calm', 'restless', 'sad', 'angry'];

// bi/bo: inner and outer brow offset (minus = up). lift: one brow raised. lid: how open the eye is (0 = smiling shut).
// low: lower lid pushed up. slant: + pulls the inner lid down. gx/gy: gaze. mw/mc/mo: mouth half-width, corner offset (minus = up), opening.
const FACE = {
  delighted: { bi: -1.8, bo: -1.4, lift: 0, lid: 0, low: 0, slant: 0, gx: 0, gy: 0, mw: 7.6, mc: -3.4, mo: 3.9, cheek: 1, tilt: -0.075, dy: 0 },
  happy: { bi: -0.8, bo: -0.6, lift: 0, lid: 0.9, low: 0.45, slant: 0, gx: 0, gy: 0, mw: 7, mc: -2.7, mo: 1.7, cheek: 0.65, tilt: -0.035, dy: 0 },
  calm: { bi: 0, bo: 0, lift: 0, lid: 0.92, low: 0, slant: 0, gx: 0, gy: 0, mw: 5.4, mc: -0.5, mo: 0, cheek: 0.2, tilt: 0, dy: 0 },
  restless: { bi: 0.9, bo: 0.2, lift: 2.6, lid: 0.72, low: 0.1, slant: 0, gx: 1.75, gy: -0.3, mw: 4.4, mc: 0.5, mo: 0, cheek: 0, tilt: 0.05, dy: 0, skew: 1.6 },
  sad: { bi: -3, bo: 1.8, lift: 0, lid: 0.72, low: 0, slant: -1.1, gx: 0, gy: 1.1, mw: 5.2, mc: 2.9, mo: 0, cheek: 0, tilt: 0.075, dy: 1 },
  angry: { bi: 3.4, bo: -1.8, lift: 0, lid: 0.78, low: 0.3, slant: 1.5, gx: 0, gy: 0, mw: 5.8, mc: 2.3, mo: 0, cheek: 0, tilt: 0, dy: 0.6, hard: 1 },
};

// Bone structure, by the names used in LOOKS. All of it is multiplied into or added to an average face.
// t/c/j: width at the temples, cheekbones and jaw. k: chin width (0.3 pointed .. 0.7 flat). jy: height of the jaw corner. len: added length.
const HEAD = {
  oval: { t: 1, c: 1, j: 1, k: 0.46, jy: 0.4, len: 0.4 },
  round: { t: 1, c: 1.06, j: 1.08, k: 0.56, jy: -1.2, len: -1.1 },
  square: { t: 1, c: 1, j: 1.13, k: 0.62, jy: 1.2, len: 0.6 },
  long: { t: 0.98, c: 0.92, j: 0.98, k: 0.52, jy: 2, len: 3 },
  heart: { t: 1.06, c: 1.01, j: 0.95, k: 0.37, jy: -1.8, len: 0.3 },
  diamond: { t: 0.94, c: 1.05, j: 0.88, k: 0.42, jy: 0.2, len: 1.4 },
  pear: { t: 0.94, c: 0.98, j: 1.19, k: 0.54, jy: 0, len: 0.4 },
};
// w: half-width at the wings. tip: size of the ball. len: how far the tip drops. bump: a high bridge that throws a longer shadow.
const NOSE = {
  button: { w: 2.5, tip: 0.85, len: -1.3, bump: 0 },
  straight: { w: 2.9, tip: 0.8, len: 0.3, bump: 0.45 },
  broad: { w: 4.8, tip: 1.15, len: 0, bump: 0 },
  bulb: { w: 4.3, tip: 1.6, len: 0.5, bump: 0.1 },
  hook: { w: 3.3, tip: 1, len: 1.5, bump: 1 },
};
// w/h: size. out: outer corner down (minus = up). hood: skin folded over the lid. deep: shadow in the socket.
const EYES = {
  almond: { w: 1.04, h: 0.98, out: -0.5, hood: 0, deep: 1 },
  round: { w: 1.02, h: 1.24, out: 0, hood: 0, deep: 0.9 },
  narrow: { w: 1.06, h: 0.76, out: -0.35, hood: 0.35, deep: 0.45 },
  hooded: { w: 1, h: 0.86, out: 0.2, hood: 1, deep: 1 },
  deep: { w: 0.94, h: 0.9, out: 0, hood: 0.3, deep: 2 },
  droop: { w: 0.98, h: 0.88, out: 1.1, hood: 0.7, deep: 1.1 },
};
// t: thickness. arch: height of the bow. out: outer end down (minus = up). reach: length.
const BROWS = {
  thin: { t: 0.55, arch: 0.5, out: 0.3, reach: 0.92 },
  arch: { t: 0.78, arch: 1.7, out: 0.5, reach: 1.03 },
  flat: { t: 0.95, arch: -0.9, out: -0.3, reach: 0.95 },
  thick: { t: 1.5, arch: 0.1, out: 0, reach: 1.04 },
  bushy: { t: 1.7, arch: 0.3, out: 0.9, reach: 1.1 },
  angled: { t: 1.05, arch: 0.5, out: -1.1, reach: 1.02 },
};

// ---------- small tools ----------
// Soft coloured smudge: the brush for all form shading.
function soft(g, x, y, rx, ry, c, a, rot = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(1, ry / rx);
  g.fillStyle = rad(g, 0, 0, 0, 0, 0, rx, [0, col(c, a)], [0.5, col(c, a * 0.45)], [1, col(c, 0)]);
  g.fillRect(-rx, -rx, rx * 2, rx * 2);
  g.restore();
}

// pts: [x0,y0, then groups of 6 for bezier, 4 for quadratic, 2 for a line]
function trace(g, start, ...segs) {
  g.beginPath();
  g.moveTo(...start);
  for (const q of segs) q.length === 6 ? g.bezierCurveTo(...q) : q.length === 4 ? g.quadraticCurveTo(...q) : g.lineTo(...q);
}

function line(g, c, w, start, ...segs) {
  trace(g, start, ...segs);
  g.lineCap = 'round';
  g.lineWidth = w;
  g.strokeStyle = c;
  g.stroke();
}

const inside = (g, draw) => { g.save(); g.clip(); draw(); g.restore(); };
const sheen = (c, k) => mix(c, [186, 150, 118], k * (1 - c[0] / 400)); // dark hair lights up warm, not grey
const shadowOf = (c) => [c[0] * 0.5, c[1] * 0.38, c[2] * 0.36];
const lightOf = (c) => mix(c, [255, 238, 214], 0.45);
const litSide = (g, c, k = 1) => lin(g, -44, -10, 44, 26, [0, col(tone(c, 0.24 * k))], [0.4, col(c)], [1, col(tone(c, -0.46 * k))]);

// ---------- clothes ----------
function pattern(g, kind, c, rnd) {
  g.save();
  if (kind === 'stripe') {
    g.fillStyle = col(c, 0.55);
    for (let x = -48; x < 50; x += 5) g.fillRect(x, 0, 1.3, 56);
  } else if (kind === 'check') {
    g.fillStyle = col(c, 0.35);
    for (let i = -48; i < 52; i += 6) { g.fillRect(i, 0, 1.6, 56); g.fillRect(-50, i, 100, 1.6); }
  } else if (kind === 'jersey') {
    g.fillStyle = col(c);
    for (const sd of [-1, 1]) {
      trace(g, [sd * 13, 10], [sd * 30, 17, sd * 44, 24], [sd * 48, 34], [sd * 33, 24, sd * 11, 17]);
      g.fill();
    }
  } else if (kind === 'floral') {
    for (let i = 0; i < 46; i++) {
      const x = (rnd() - 0.5) * 96, y = -48 + rnd() * 100, r = 0.9 + rnd() * 1.1;
      for (let k = 0; k < 5; k++) {
        ellipse(g, x + Math.cos(k * 1.257) * r, y + Math.sin(k * 1.257) * r, r * 0.72, r * 0.72);
        g.fillStyle = col(c, 0.6);
        g.fill();
      }
      ellipse(g, x, y, r * 0.5, r * 0.5);
      g.fillStyle = 'rgba(250,214,110,0.8)';
      g.fill();
    }
  } else if (kind === 'batik') {
    g.lineWidth = 0.8;
    for (let i = 0; i < 34; i++) {
      const x = (rnd() - 0.5) * 96, y = 8 + rnd() * 44, r = 2 + rnd() * 3, a = rnd() * TAU;
      g.strokeStyle = col(c, 0.75);
      g.beginPath();
      g.arc(x, y, r, a, a + 4.2);
      g.stroke();
      ellipse(g, x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.5, r * 0.22, a);
      g.fillStyle = col(tone(c, 0.3), 0.7);
      g.fill();
    }
  }
  g.restore();
}

function collar(g, c, spread, wide) {
  g.save();
  g.scale(wide, 1); // a thick neck needs a wider collar
  for (const sd of [-1, 1]) {
    soft(g, sd * 9, 24, 8, 5, [0, 0, 0], 0.3);
    trace(g, [sd * 9.6, 6.5], [sd * 9, 13, sd * 1.2, 18.5], [sd * (7 + spread), 26.5], [sd * 13, 21, sd * 14, 11.5], [sd * 12.5, 8, sd * 9.6, 6.5]);
    g.fillStyle = lin(g, sd * 12, 8, sd * 4, 24, [0, col(tone(c, sd < 0 ? 0.3 : 0))], [1, col(tone(c, sd < 0 ? 0.06 : -0.22))]);
    g.fill();
    line(g, col(tone(c, -0.45), 0.45), 0.35, [sd * 1.2, 18.5], [sd * (7 + spread), 26.5]);
  }
  g.restore();
}

function body(g, L, rnd) {
  const f = L.sex === 'f', S = (f ? 37 : 41.5) + L.build * 4, N = (f ? 7.6 : 9.4) + L.build * 1.7, up = L.build * 1.6; // up: a heavy neck slopes into the shoulders
  const c = L.topC, trim = L.trim || tone(c, 0.5), sh = shadowOf(L.skin);
  // Neck and the bit of chest above the collar
  trace(g, [-N, -4], [-N, 6, -N - 0.6, 11], [-20, 18], [0, 40], [20, 18], [N + 0.6, 11], [N, 6, N, -4]);
  g.fillStyle = lin(g, -N, 0, N, 4, [0, col(L.skin)], [0.45, col(tone(L.skin, -0.08))], [1, col(mix(L.skin, sh, 0.7))]);
  g.fill();
  inside(g, () => {
    soft(g, 1.5, 6, 15, 10, sh, 0.95);
    soft(g, 0, 21, 5, 3, sh, 0.3);
    for (const sd of [-1, 1]) line(g, col(sh, 0.22), 1, [sd * 6, 8], [sd * 4, 15, sd * 1.5, 19]);
  });
  // Garment
  const depth = { tee: 17, kurung: 17, melayu: 12, kurta: 20, saree: 22, blazer: 32 }[L.top] || 21;
  const nw = L.top === 'saree' ? 13 : N + 1;
  trace(g, [-nw, 10], [-22, 15.5 - up, -S + 5, 17 - up, -S, 27], [-S - 3, 36, -S - 2.5, 56], [S + 2.5, 56], [S + 3, 36, S, 27], [S - 5, 17 - up, 22, 15.5 - up, nw, 10],
    L.top === 'tee' || L.top === 'melayu' || L.top === 'kurung' ? [N * 0.8, depth, 0, depth] : [4, depth - 2, 0, depth + 2], L.top === 'tee' || L.top === 'melayu' || L.top === 'kurung' ? [-N * 0.8, depth, -nw, 10] : [-4, depth - 2, -nw, 10]);
  g.closePath();
  g.fillStyle = litSide(g, c);
  g.fill();
  inside(g, () => {
    if (L.pattern) pattern(g, L.pattern, trim, rnd);
    // Folds: pulled from the neck to the arm, and the crease where the arm meets the chest
    for (const sd of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const x = sd * (15 + i * 8 + rnd() * 5), y = 17 + i * 3 + rnd() * 4;
        const len = 9 + rnd() * 7, rot = 1.57 + sd * (0.25 + rnd() * 0.3);
        soft(g, x, y + len, len, 2.2, tone(c, -0.75), 0.24, rot);
        soft(g, x - 3.4, y + len, len * 0.9, 2.8, tone(c, 0.5), 0.16, rot);
      }
      soft(g, sd * (S - 10), 47, 4, 17, [0, 0, 0], 0.34, sd * -0.12);
    }
    soft(g, -S + 13, 20, 16, 5, [255, 250, 235], 0.26, -0.28);
    soft(g, 2, 14, 20, 11, [0, 0, 0], 0.42);
    g.fillStyle = lin(g, 0, 28, 0, 50, [0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.3)']);
    g.fillRect(-50, 28, 100, 30);
  });
  if (L.top === 'tee') {
    for (const [w, k, y] of [[2.2, -0.1, 0], [0.5, 0.45, -1.3], [0.5, -0.45, 1.5]]) line(g, col(tone(w === 2.2 ? mix(c, trim, 0.55) : c, k), w === 2.2 ? 0.95 : 0.5), w, [-N - 1, 10.4 + y], [-N * 0.85, 17.4 + y, 0, 17.4 + y], [N * 0.85, 17.4 + y, N + 1, 10.4 + y]);
  } else if (L.top === 'polo') collar(g, L.pattern === 'stripe' || !L.pattern || L.pattern === 'jersey' ? trim : tone(c, 0.12), 1, N / 9);
  else if (L.top === 'shirt' || L.top === 'uniform') {
    line(g, col(tone(c, -0.5), 0.4), 0.5, [2, 22], [2, 56]);
    if (L.tie) {
      trace(g, [-2.6, 18.5], [2.6, 18.5], [1.8, 24], [4.4, 50], [-4.4, 50], [-1.8, 24]);
      g.closePath();
      g.fillStyle = lin(g, -4, 0, 4, 0, [0, col(tone(L.tie, 0.25))], [1, col(tone(L.tie, -0.35))]);
      g.fill();
      line(g, 'rgba(0,0,0,0.4)', 0.6, [-1.8, 24], [0, 24.8, 1.8, 24]);
    } else for (const y of [29, 38, 47]) { ellipse(g, 0, y, 0.9, 0.9); g.fillStyle = col(tone(trim, -0.12)); g.fill(); }
    collar(g, L.pattern === 'batik' ? tone(c, 0.05) : tone(c, 0.14), 0, N / 9);
  } else if (L.top === 'melayu' || L.top === 'kurta') {
    // Stand collar, placket and studs
    for (const sd of [-1, 1]) {
      trace(g, [sd * (N + 1.6), 7], [sd * N * 0.75, 14.5, sd * 0.8, 15], [sd * 0.8, 20], [sd * N * 0.95, 19.5, sd * (N + 3), 11.5]);
      g.closePath();
      g.fillStyle = lin(g, sd * 10, 8, 0, 18, [0, col(tone(c, sd < 0 ? 0.25 : -0.15))], [1, col(tone(c, sd < 0 ? 0 : -0.3))]);
      g.fill();
      if (L.top === 'kurta') line(g, col(trim, 0.9), 0.9, [sd * (N + 1.6), 7.4], [sd * N * 0.75, 15, sd * 0.8, 15.6], [sd * 1.8, 44]);
    }
    line(g, col(tone(c, -0.6), 0.6), 0.6, [0, 15], [0, 46]);
    for (const y of [18, 26, 34]) { ellipse(g, 0, y, 1.1, 1.1); g.fillStyle = rad(g, -0.4, y - 0.4, 0, 0, y, 1.2, [0, col(tone(trim, 0.6))], [1, col(tone(trim, -0.35))]); g.fill(); }
  } else if (L.top === 'saree') {
    // The drape comes over her shoulder with a woven border
    trace(g, [12, 9.5], [24, 13, S - 4, 17, S, 27], [S + 3, 36, S + 2.5, 56], [-30, 56], [-12, 40, 4, 28, 12, 9.5]);
    g.closePath();
    const d = tone(c, 0.1);
    g.fillStyle = litSide(g, d);
    g.fill();
    inside(g, () => {
      for (let i = 0; i < 6; i++) {
        line(g, col(tone(c, -0.65), 0.28), 1.1, [17 + i * 4.4, 10], [8 + i * 6, 34, -20 + i * 9, 54]);
        line(g, col(tone(c, 0.7), 0.24), 0.8, [15.8 + i * 4.4, 10], [6.8 + i * 6, 34, -21.2 + i * 9, 54]);
      }
    });
    line(g, col(tone(trim, -0.12)), 3, [12.6, 10], [5, 28.5, -12, 41], [-30, 53]);
    line(g, col(tone(trim, 0.45), 0.8), 0.6, [11.8, 10], [4, 28, -13, 40.4], [-31, 56]);
    // Thin gold chain
    line(g, col(trim), 0.8, [-8.6, 9.5], [0, 27, 8.6, 9.5]);
  } else if (L.top === 'blazer') {
    trace(g, [-11, 9], [0, 42], [11, 9]);
    g.fillStyle = '#e9e4da';
    g.fill();
    trace(g, [-9, 9.5], [-4, 14, 0, 14], [4, 14, 9, 9.5], [8, 22, 3, 27], [0, 33], [-3, 27], [-8, 22, -9, 9.5]);
    g.fillStyle = lin(g, -8, 10, 8, 24, [0, col(tone(trim, 0.22))], [1, col(tone(trim, -0.45))]);
    g.fill();
    for (const x of [-4, 0, 4]) line(g, 'rgba(0,0,0,0.22)', 0.9, [x, 14], [x * 0.7, 21, x * 0.2, 28]);
    for (const sd of [-1, 1]) {
      trace(g, [sd * 11, 7], [sd * 15, 15, sd * 1, 46], [sd * 14, 34], [sd * 21, 26], [sd * 17, 23], [sd * 20, 17]);
      g.closePath();
      g.fillStyle = col(tone(c, sd < 0 ? 0.2 : 0.06));
      g.fill();
      line(g, 'rgba(0,0,0,0.5)', 0.5, [sd * 14, 34], [sd * 21, 26], [sd * 17, 23]);
    }
  }
  if (L.top === 'uniform') { roundRect(g, 20, 31, 11, 9, 1); g.strokeStyle = 'rgba(80,90,110,0.45)'; g.lineWidth = 0.5; g.stroke(); }
}

// ---------- hair ----------
function strands(g, c, rnd, n, px, topY, endY, reach) {
  for (let i = 0; i < n; i++) {
    const t = (i + rnd()) / n, a = Math.PI * (1 + t), x = Math.cos(a) * reach, sx = px + (rnd() - 0.5) * 5;
    const y = lerp(endY, topY, Math.sin(-a) ** 0.6 * 0.75) + rnd() * 5;
    line(g, col(i % 2 ? sheen(c, 0.55) : tone(c, -0.6), i % 2 ? 0.26 : 0.34), 0.35 + rnd() * 0.6, [sx, topY + rnd() * 2], [x * 0.85 + px * 0.2, topY + 1, x, y]);
  }
}

// Hair in front: a cap of hair from sideburn to sideburn. line = hairline height, dip = how far the fringe sweeps.
function hairCap(g, W, c, rnd, { top = -47.5, side = -15, line: hl = -33, part = 0, wide = 1.6, lean = 0, zig = 0, bay = 0 }) {
  trace(g, [-W - wide * 0.6, side], [-W - wide - 2, -36, -W * 0.8, top, lean, top], [W * 0.8, top, W + wide + 2, -36, W + wide * 0.6, side], [W - 1, side], [W - 0.6, hl + 7, W * 0.76, hl + 3]);
  if (zig) {
    // Loose fringe that ends in points
    for (let i = 1; i <= 6; i++) {
      const x = lerp(W * 0.76, -W * 0.76, i / 6);
      g.quadraticCurveTo(x + 3.6, hl + 6 + (i % 2) * 1.6, x, hl + (i === 6 ? 3 : 2 + rnd() * 2));
    }
  } else if (bay) {
    // Bare temples with a tongue of hair left in the middle
    g.bezierCurveTo(W * 0.72, hl - bay, W * 0.42, hl - bay - 1, W * 0.3, hl - bay * 0.35);
    g.quadraticCurveTo(0, hl + 1, -W * 0.3, hl - bay * 0.35);
    g.bezierCurveTo(-W * 0.42, hl - bay - 1, -W * 0.72, hl - bay, -W * 0.76, hl + 3);
  } else g.bezierCurveTo(W * 0.4, hl - 1, part + 3, hl - 4, part, hl - 4), g.bezierCurveTo(part - 3, hl - 2, -W * 0.5, hl - 1, -W * 0.76, hl + 3);
  g.quadraticCurveTo(-W + 0.6, hl + 7, -W + 1, side);
  g.closePath();
  g.fillStyle = lin(g, -W, top, W, -16, [0, col(sheen(c, 0.24))], [0.4, col(c)], [1, col(tone(c, -0.45))]);
  g.fill();
  inside(g, () => {
    strands(g, c, rnd, 54, part, top + 1, side, W + 3);
    soft(g, -W * 0.42, top + 6, W * 0.62, 3.4, sheen(c, 1), 0.42, -0.42);
    soft(g, W * 0.95, -28, 6, 16, [0, 0, 0], 0.4);
  });
}

// Everything that hangs behind the neck. Drawn before the body.
function hairBack(g, L, W, rnd) {
  const c = L.hairC;
  const mass = (w, bottom) => {
    trace(g, [0, -47], [W + w, -47, W + w + 1, -24, W + w, -4], [W + w + 1, bottom - 6, W + w - 1, bottom, W - 2, bottom], [-W + 2, bottom], [-W - w + 1, bottom, -W - w - 1, bottom - 6, -W - w, -4], [-W - w - 1, -24, -W - w, -47, 0, -47]);
    g.fillStyle = lin(g, -W - w, 0, W + w, 0, [0, col(tone(c, 0.1))], [0.3, col(tone(c, -0.35))], [1, col(tone(c, -0.6))]);
    g.fill();
  };
  if (L.hair === 'long') mass(7, 36);
  if (L.hair === 'bob') mass(4.5, 7);
  if (L.hair === 'pony') {
    trace(g, [W - 2, -38], [W + 15, -42, W + 13, -14, W + 9, 14], [W + 8, 6, W + 3, 0, W - 2, -14]);
    g.fillStyle = lin(g, W, 0, W + 13, 0, [0, col(tone(c, -0.4))], [0.5, col(tone(c, 0.12))], [1, col(tone(c, -0.4))]);
    g.fill();
    inside(g, () => { for (let i = 0; i < 12; i++) line(g, col(tone(c, i % 2 ? 0.4 : -0.6), 0.3), 0.6, [W - 1 + i * 0.4, -37], [W + 6 + i * 0.8, -36, W + 3 + i * 0.7, 12]); });
  }
  if (L.hair === 'bun') for (const sd of [-1, 1]) { ellipse(g, sd * (W - 3), -6, 7, 8); g.fillStyle = col(tone(c, -0.35)); g.fill(); }
}

// Locks that fall in front of the shoulders. Drawn with the head.
function locks(g, c, W, bottom, w, rnd) {
  for (const sd of [-1, 1]) {
    trace(g, [sd * (W * 0.45), -44], [sd * (W + w + 2), -42, sd * (W + w + 1), -16, sd * (W + w), 0], [sd * (W + w + 1), bottom - 8, sd * (W + w - 1), bottom, sd * (W - 1), bottom], [sd * (W + 1.4), bottom - 12, sd * (W - 1.6), -4], [sd * (W + 0.6), -22, sd * W * 0.7, -34]);
    g.closePath();
    g.fillStyle = lin(g, sd * (W - 3), 0, sd * (W + w + 1), 0, [0, col(tone(c, sd < 0 ? -0.2 : -0.45))], [0.55, col(sheen(c, sd < 0 ? 0.18 : 0.04))], [1, col(tone(c, -0.35))]);
    g.fill();
    inside(g, () => {
      for (let i = 0; i < 16; i++) {
        const x = sd * (W - 2 + rnd() * (w + 3));
        line(g, col(i % 2 ? sheen(c, 0.6) : tone(c, -0.6), 0.3), 0.4 + rnd() * 0.4, [sd * W * 0.7, -42], [x + sd * 2, -26, x, -4], [x + sd * 0.6, bottom * 0.5, x - sd, bottom]);
      }
      soft(g, sd * (W + 1.5), -22, 3, 9, sheen(c, 1), sd < 0 ? 0.35 : 0.16);
    });
  }
}

function curls(g, c, W, rnd, n, r0, low) {
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) {
    const t = ((i * 8) % n) / (n - 1), a = Math.PI * (1 - low) + t * Math.PI * (1 + 2 * low), k = pass ? 0.8 : 1;
    const r = r0 * (0.8 + rnd() * 0.45), x = Math.cos(a) * (W + 1.4) * k + (rnd() - 0.5) * 2, y = -25 + Math.sin(a) * (21.6 - r * 0.75) * k + (rnd() - 0.5) * 2;
    if (pass && y > -33) continue;
    ellipse(g, x, y, r, r);
    g.fillStyle = rad(g, x - r * 0.4, y - r * 0.5, 0, x, y, r * 1.05, [0, col(tone(c, x < 4 ? 0.34 : 0.14))], [0.5, col(c)], [1, col(tone(c, -0.5))]);
    g.fill();
    g.beginPath();
    g.arc(x, y, r * 0.6, 2.6, 5.2);
    g.lineWidth = 0.4;
    g.strokeStyle = col(tone(c, 0.6), 0.3);
    g.stroke();
  }
}

function hairFront(g, L, W, rnd) {
  const c = L.hairC, covered = !!L.hat;
  switch (L.hair) {
    case 'crew': hairCap(g, W, c, rnd, { top: covered ? -44 : -45.5, side: -19, line: -35, wide: 0.5 }); break;
    case 'side': hairCap(g, W, c, rnd, { side: -18, line: -33.5, part: -8, lean: 2 }); break;
    case 'quiff': hairCap(g, W, c, rnd, { top: -48.5, side: -19, line: -34, part: 6, lean: -3, wide: 1 }); break;
    case 'fringe': hairCap(g, W, c, rnd, { side: -14, line: -33, part: 3, zig: 1, wide: 2 }); break;
    case 'curly': hairCap(g, W, c, rnd, { top: -44, side: -16, line: -33 }); curls(g, c, W, rnd, 15, 4, 0.02); break;
    case 'perm': curls(g, c, W + 1.5, rnd, 21, 4.8, 0.17); hairCap(g, W, c, rnd, { top: -44, side: -17, line: -32, part: -4 }); curls(g, c, W - 3, rnd, 11, 3.6, -0.12); break;
    case 'receding': hairCap(g, W, c, rnd, { top: -45, side: -19, line: -35.5, bay: 6, wide: 0.8 }); break;
    case 'buzz':
      hairCap(g, W, c, rnd, { top: -43.6, side: -20, line: -34.5, wide: -0.2 });
      soft(g, 0, -34.5, W * 0.9, 2.6, c, 0.5); // cropped so close that the hairline fades
      break;
    case 'bald':
      for (const sd of [-1, 1]) {
        trace(g, [sd * (W + 0.3), -17], [sd * (W - 0.6), -25, sd * (W - 2.6), -30.5], [sd * (W + 3.4), -30, sd * (W + 1.9), -17]);
        g.closePath();
        g.fillStyle = col(tone(c, sd < 0 ? 0 : -0.3));
        g.fill();
        for (let i = 0; i < 9; i++) line(g, col(tone(c, i % 2 ? 0.4 : -0.5), 0.4), 0.4, [sd * (W - 2 + i * 0.36), -30 + i * 0.4], [sd * (W + 0.8 + i * 0.2), -25, sd * (W + 0.5 + i * 0.16), -17.5]);
      }
      soft(g, -5, -39, 7, 3, [255, 250, 240], 0.42, -0.3);
      break;
    case 'bob': locks(g, c, W, 6, 4.5, rnd); hairCap(g, W, c, rnd, { side: -18, line: -31.5, zig: 1, wide: 2.6 }); break;
    case 'long': locks(g, c, W, 33, 7, rnd); hairCap(g, W, c, rnd, { side: -20, line: -34, part: 1, wide: 5 }); break;
    case 'pony': hairCap(g, W, c, rnd, { side: -22, line: -34, part: -6, wide: 0.8 }); break;
    case 'bun': hairCap(g, W, c, rnd, { side: -20, line: -34, part: 0, wide: 1.6 }); line(g, col(tone(L.skin, -0.25), 0.55), 0.5, [0, -37], [0, -45]); break;
  }
  if (L.temples) for (const sd of [-1, 1]) soft(g, sd * W, -23, 1.9, 6, [206, 204, 200], 0.85);
  if (L.jasmine) for (let i = 0; i < 22; i++) {
    const t = i / 21, x = W + 1.4 + (i % 2) * 2.6 + Math.sin(t * 3) * 1.6, y = lerp(-34, 4, t);
    ellipse(g, x, y, 1.9, 1.5, i);
    g.fillStyle = rad(g, x - 0.6, y - 0.6, 0, x, y, 2, [0, '#ffffff'], [0.6, '#f3efdc'], [1, '#c3bd9a']);
    g.fill();
  }
}

// ---------- headwear ----------
// The opening of a tudung hugs the face from the forehead to under the chin.
function opening(g, { W, J, jy, chin }, top) {
  g.moveTo(0, top);
  g.bezierCurveTo(W * 0.5, top + 1, W * 0.93, top + 6, W * 0.955, -18);
  g.bezierCurveTo(W * 0.96, -8, J * 1.04, jy - 3.5, J * 0.94, jy + 0.5);
  g.bezierCurveTo(J * 0.75, chin - 1.4, J * 0.45, chin + 0.2, 0, chin + 0.2);
  g.bezierCurveTo(-J * 0.45, chin + 0.2, -J * 0.75, chin - 1.4, -J * 0.94, jy + 0.5);
  g.bezierCurveTo(-J * 1.04, jy - 3.5, -W * 0.96, -8, -W * 0.955, -18);
  g.bezierCurveTo(-W * 0.93, top + 6, -W * 0.5, top + 1, 0, top);
  g.closePath();
}

function fold(g, c, w, start, ...segs) {
  line(g, col(tone(c, -0.6), 0.12), w * 3, start, ...segs);
  line(g, col(tone(c, -0.65), 0.2), w * 1.3, start, ...segs);
  const up = (p) => p.map((v, i) => (i % 2 ? v - w * 0.8 : v - w * 0.7));
  line(g, col(tone(c, 0.6), 0.2), w * 1.1, up(start), ...segs.map(up));
}

function tudungDrape(g, L, W, rnd) {
  const c = L.hatC, e = L.build * 3;
  trace(g, [-W - 4, -12], [-W - 8, 8, -30 - e, 15, -38 - e, 29], [-35 - e, 44, -27 - e, 56], [27 + e, 56], [35 + e, 44, 38 + e, 29], [30 + e, 15, W + 8, 8, W + 4, -12]);
  g.closePath();
  g.fillStyle = litSide(g, c);
  g.shadowColor = 'rgba(0,0,0,0.4)';
  g.shadowBlur = 4;
  g.fill();
  g.shadowColor = 'transparent';
  inside(g, () => {
    if (L.hatPattern) pattern(g, L.hatPattern, L.trim, rnd);
    if (L.wrap === 'shawl') {
      // One end thrown across the chest and over the other shoulder
      for (let i = 0; i < 6; i++) fold(g, c, 1.3, [-W - 5 - i * 3, 4 + i * 4], [-6 - i, 20 + i * 6, 38, 14 + i * 7]);
      soft(g, 8, 25, 26, 5, [0, 0, 0], 0.2, -0.1);
    } else if (L.wrap === 'bawal') {
      // Two sides pinned under the chin, falling to a point
      for (let i = 0; i < 5; i++) {
        fold(g, c, 1.3, [-3 - i * 1.6, 11 + i], [-10 - i * 4, 22 + i * 3, -17 - i * 5, 50]);
        fold(g, c, 1.3, [3 + i * 1.6, 11 + i], [10 + i * 4, 22 + i * 3, 17 + i * 5, 50]);
      }
      line(g, col(tone(c, -0.6), 0.6), 1, [0, 12], [2, 30, -3, 56]);
    } else {
      for (let i = 0; i < 4; i++) fold(g, c, 1.4, [-W - 4 - i * 4, 8 + i * 5], [0, 24 + i * 9, W + 4 + i * 4, 8 + i * 5]);
    }
    soft(g, 1, 11, 22, 9, [0, 0, 0], 0.5);
    soft(g, -25, 21, 13, 6, [255, 248, 235], 0.22, -0.5);
  });
}

function tudungHood(g, L, F, rnd) {
  const { W, J, chin } = F, c = L.hatC, top = L.wrap === 'bawal' ? -35 : -33.5;
  // Shadow the cloth throws on the face
  g.save();
  g.beginPath();
  opening(g, F, top);
  g.clip();
  for (const [w, a] of [[5, 0.1], [3, 0.14], [1.6, 0.2]]) {
    g.beginPath();
    opening(g, F, top);
    g.lineWidth = w;
    g.strokeStyle = col(shadowOf(L.skin), a);
    g.stroke();
  }
  g.restore();
  g.beginPath();
  g.moveTo(0, -47.5);
  g.bezierCurveTo(W + 1, -47.5, W + 7, -34, W + 6, -14);
  g.bezierCurveTo(W + 6, 2, W + 4, 12, 0, 15.5);
  g.bezierCurveTo(-W - 4, 12, -W - 6, 2, -W - 6, -14);
  g.bezierCurveTo(-W - 7, -34, -W - 1, -47.5, 0, -47.5);
  g.closePath();
  opening(g, F, top);
  g.fillStyle = lin(g, -W - 4, -40, W + 6, 8, [0, col(tone(c, 0.3))], [0.42, col(c)], [1, col(tone(c, -0.45))]);
  g.fill('evenodd');
  g.save();
  g.clip('evenodd');
  if (L.hatPattern) pattern(g, L.hatPattern, L.trim, rnd);
  // Folds follow the opening
  for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) {
    const k = 1.6 + i * 2.2, x = W + k * 0.75;
    fold(g, c, 0.8, [sd * (3 + i * 3), top - 3 - i * 2.8], [sd * (x - 1), top - 1 - i * 2, sd * x, -14], [sd * x, 2, sd * (J * 0.6 + i), chin + 3 + i * 1.6]);
  }
  if (L.wrap === 'shawl') for (let i = 0; i < 4; i++) fold(g, c, 1, [-W - 3, 0 + i * 3.4], [0, 13 + i * 2.4, W + 6, -9 + i * 4.5]);
  soft(g, -W * 0.55, -42, 11, 4.5, [255, 250, 238], 0.34, -0.55);
  soft(g, 2, 12, 15, 5, [0, 0, 0], 0.32);
  g.restore();
  // Turned edge of the cloth
  g.beginPath();
  opening(g, F, top);
  g.lineWidth = L.wrap === 'instant' ? 1.8 : 1;
  g.strokeStyle = lin(g, -W, -34, W, 6, [0, col(tone(c, 0.42))], [0.5, col(tone(c, 0.05))], [1, col(tone(c, -0.35))]);
  g.stroke();
  if (L.brooch) {
    ellipse(g, 0, 12.5, 2.1, 1.7);
    g.fillStyle = rad(g, -0.7, 11.8, 0, 0, 12.5, 2.2, [0, '#fffbe6'], [0.5, '#e0b04a'], [1, '#7c5414']);
    g.fill();
  }
}

function hat(g, L, F, rnd) {
  const { W } = F, c = L.hatC;
  const cast = (y, h) => soft(g, 1.5, y, W * 1.05, h, shadowOf(L.skin), 0.75);
  if (L.hat === 'songkok') {
    cast(-31, 4.5);
    trace(g, [-W - 1, -30.5], [-W - 0.4, -40, -W + 1.6, -46], [-W * 0.4, -48.8, W * 0.4, -48.8, W - 1.6, -46], [W + 0.4, -40, W + 1, -30.5], [W * 0.4, -34, -W * 0.4, -34, -W - 1, -30.5]);
    g.fillStyle = lin(g, -W, -46, W, -32, [0, col(tone(c, 0.28))], [0.35, col(tone(c, 0.08))], [1, col(tone(c, -0.55))]);
    g.fill();
    inside(g, () => {
      soft(g, -W * 0.5, -41, 7, 5, [200, 205, 235], 0.26);
      line(g, 'rgba(255,255,255,0.22)', 0.6, [-W + 1.4, -45.4], [-W * 0.4, -48.1, W * 0.4, -48.1, W - 1.4, -45.4]);
      line(g, 'rgba(0,0,0,0.4)', 0.7, [-W - 1, -32.6], [-W * 0.4, -36, W * 0.4, -36, W + 1, -32.6]);
    });
  } else if (L.hat === 'kopiah') {
    cast(-31.5, 3.5);
    trace(g, [-W - 0.4, -30.5], [-W - 0.6, -42, -W * 0.7, -47.8, 0, -47.8], [W * 0.7, -47.8, W + 0.6, -42, W + 0.4, -30.5], [W * 0.4, -34.6, -W * 0.4, -34.6, -W - 0.4, -30.5]);
    g.fillStyle = lin(g, -W, -46, W, -31, [0, col(tone(c, 0.4))], [0.4, col(c)], [1, col(tone(c, -0.42))]);
    g.fill();
    inside(g, () => {
      // Knitted rows
      for (let r = 0; r < 6; r++) for (let i = -9; i <= 9; i++) {
        const x = (i + (r % 2) / 2) * 2, y = -34.2 - r * 2.1 + (x * x) / 95;
        ellipse(g, x, y, 0.55, 0.42);
        g.fillStyle = col(tone(c, -0.6), 0.3);
        g.fill();
      }
      line(g, col(tone(c, -0.4), 0.5), 0.6, [-W - 0.4, -33.4], [-W * 0.4, -37.4, W * 0.4, -37.4, W + 0.4, -33.4]);
      soft(g, -W * 0.45, -42.5, 8, 4, [255, 255, 255], 0.4, -0.4);
    });
  } else if (L.hat === 'turban') {
    cast(-31, 5);
    trace(g, [-W - 1.4, -21], [-W - 9, -38, -15, -49.5, 0, -49], [15, -49.5, W + 9, -38, W + 1.4, -21], [W - 1.5, -30, 6, -34.5, 0, -37], [-6, -34.5, -W + 1.5, -30, -W - 1.4, -21]);
    g.fillStyle = lin(g, -W, -46, W, -26, [0, col(tone(c, 0.32))], [0.4, col(c)], [1, col(tone(c, -0.45))]);
    g.fill();
    inside(g, () => {
      // Wraps cross over at the front, one side over the other
      for (let i = 0; i < 6; i++) fold(g, c, 0.95, [W + 5, -24 - i * 3.6], [W * 0.7, -34 - i * 2.6, -1 - i * 1.6, -37.5 - i * 2.1]);
      for (let i = 0; i < 6; i++) fold(g, c, 0.95, [-W - 5, -24 - i * 3.6], [-W * 0.6, -34 - i * 2.6, 1.5 + i * 1.4, -38 - i * 2]);
      soft(g, -W * 0.6, -41, 9, 5, [255, 248, 230], 0.36, -0.6);
      soft(g, W + 2, -30, 6, 12, [0, 0, 0], 0.3);
    });
  } else if (L.hat === 'cap') {
    cast(-29, 7);
    trace(g, [-W - 0.6, -30], [-W - 1.4, -43, -W * 0.65, -48, 0, -48], [W * 0.65, -48, W + 1.4, -43, W + 0.6, -30]);
    g.closePath();
    g.fillStyle = lin(g, -W, -46, W, -30, [0, col(tone(c, 0.3))], [0.4, col(c)], [1, col(tone(c, -0.45))]);
    g.fill();
    inside(g, () => {
      for (const x of [-9, 9]) line(g, 'rgba(0,0,0,0.28)', 0.6, [0, -48], [x, -45, x * 1.1, -30]);
      soft(g, -W * 0.5, -42.5, 7, 4, [255, 250, 240], 0.36, -0.4);
      ellipse(g, 0, -39, 4.2, 3.2);
      g.fillStyle = col(L.trim, 0.92);
      g.fill();
      ellipse(g, 0, -39, 2.2, 1.6);
      g.fillStyle = col(tone(c, -0.3));
      g.fill();
    });
    trace(g, [-W - 1.4, -30], [-W * 0.7, -36.5, W * 0.7, -36.5, W + 1.4, -30], [W * 0.9, -25.6, W * 0.4, -27.6, 0, -27.6], [-W * 0.4, -27.6, -W * 0.9, -25.6, -W - 1.4, -30]);
    g.fillStyle = lin(g, -W, -34, W * 0.8, -26, [0, col(tone(c, 0.24))], [0.5, col(tone(c, -0.1))], [1, col(tone(c, -0.5))]);
    g.fill();
    line(g, 'rgba(0,0,0,0.45)', 0.7, [-W - 1, -29.6], [-W * 0.9, -25.8, -W * 0.4, -27.6, 0, -27.6], [W * 0.4, -27.6, W * 0.9, -25.8, W + 1, -29.6]);
    line(g, 'rgba(0,0,0,0.35)', 0.8, [-W - 0.6, -31], [-W * 0.7, -36.8, W * 0.7, -36.8, W + 0.6, -31]);
  }
}

// ---------- face ----------
function facePath(g, { W, J, T, k, jy, chin }) {
  const q = 0.5 + 0.66 * k;
  trace(g, [0, -44], [W * 0.72 * T, -44, W * 1.01 * T, -34, W, -19], [W * 0.99, -9, J * 1.12, jy - 4.5, J, jy], [J * q, chin - 2, J * k, chin, 0, chin],
    [-J * k, chin, -J * q, chin - 2, -J, jy], [-J * 1.12, jy - 4.5, -W * 0.99, -9, -W, -19], [-W * 1.01 * T, -34, -W * 0.72 * T, -44, 0, -44]);
}

function eye(g, sd, L, m) {
  const f = L.sex === 'f', E = EYES[L.eyes], hw = 4.1 * E.w, ink = [38, 22, 18], sh = shadowOf(L.skin);
  g.save();
  g.translate(sd * (7.5 + L.gap), -17);
  if (!m.lid) {
    // Shut by a smile
    soft(g, 0, 1.6, 5.4, 2.4, sh, 0.35);
    line(g, col(ink, 0.95), f ? 1.3 : 1.05, [-hw, 1], [-hw * 0.4, -3.2, hw * 0.4, -3.2, hw, 1]);
    line(g, col(sh, 0.45), 0.6, [-hw * 0.8, 2.7], [0, 1.5, hw * 0.8, 2.7]);
    for (const k of [0, 1]) line(g, col(sh, 0.4), 0.45, [sd * (hw + 1), 0.8 + k * 1.2], [sd * (hw + 3), 0.2 + k * 2.1]);
    g.restore();
    return;
  }
  const up = 3.25 * m.lid * E.h, lo = 2.1 * (1 - m.low * 0.75) * lerp(1, E.h, 0.6), inner = -sd;
  const yi = -up + m.slant, yo = -up - m.slant * 0.35 + E.out * 0.5, ye = -0.2 + (m.slant < 0 ? 0.7 : 0) + E.out; // ye: outer corner
  const upper = [inner * hw * 0.45, yi, -inner * hw * 0.55, yo, -inner * hw, ye];
  const start = [inner * hw, 0.6];
  trace(g, start, upper, [-inner * hw * 0.5, lo, inner * hw * 0.5, lo, inner * hw, 0.6]);
  g.fillStyle = lin(g, 0, -3, 0, 2, [0, '#b9aaa0'], [0.45, '#efe8df'], [1, '#e2d6cb']);
  g.fill();
  inside(g, () => {
    const x = m.gx, y = m.gy - 0.55, r = 2.45;
    ellipse(g, x, y, r, r);
    g.fillStyle = rad(g, x, y + 0.8, 0, x, y, r, [0, '#7a4c2c'], [0.6, '#4a2a18'], [1, '#1d100a']);
    g.fill();
    ellipse(g, x, y, 1.15, 1.15);
    g.fillStyle = '#0a0605';
    g.fill();
    soft(g, 0, -up * 0.75, hw * 1.2, 1.5, [20, 8, 6], 0.55);
    ellipse(g, x - 0.8, y - 0.8, 0.62, 0.62);
    g.fillStyle = 'rgba(255,255,255,0.95)';
    g.fill();
  });
  // Lash line, crease of the upper lid, lower lid
  line(g, col(ink, 0.92), f ? 1.15 : 0.85, start, upper);
  if (f) line(g, col(ink, 0.9), 0.8, [-inner * hw * 0.9, ye - 0.3], [-inner * (hw + 1.3), ye - 1.1]);
  if (E.hood) line(g, col(mix(L.skin, sh, 0.2), E.hood), 1.5, [inner * hw * 0.5, yi - 0.9], [-inner * hw * 0.35, yo - 1.1, -inner * (hw + 0.6), ye - 0.9]);
  if (L.eyes !== 'narrow') line(g, col(sh, m.hard ? 0.75 : 0.5), 0.55 + E.hood * 0.3, [inner * hw * 0.8, -1.3 + m.slant * 0.6], [inner * hw * 0.3, yi - 1.2, -inner * hw * 0.5, yo - 1.2, -inner * (hw + 0.4), ye - 1.2]);
  line(g, col(sh, 0.4 + m.low * 0.4), 0.5, [inner * hw * 0.7, 1.6 - m.low], [0, lo + 0.5, -inner * hw * 0.8, ye + 1.1]);
  g.restore();
}

function brow(g, sd, L, m) {
  const grey = L.age > 0.7, c = L.browC || (grey ? mix(L.hairC || [150, 146, 142], [90, 80, 76], 0.4) : [40, 28, 24]);
  const B = BROWS[L.brows], t = (L.sex === 'f' ? 0.86 : 1.08) * B.t * (m.hard ? 1.2 : 1), lift = sd < 0 ? -m.lift : 0;
  const xi = sd * (3.1 + L.gap), xo = sd * (3.1 + 9.9 * B.reach + L.gap), yi = -23.4 + m.bi + lift * 0.6, yo = -22.8 + m.bo + lift + B.out, ym = (yi + yo) / 2 - 1.9 - B.arch + lift * 0.2 + (m.hard ? 0.7 : 0);
  trace(g, [xi, yi + t], [sd * (8.2 + L.gap), ym + t * 1.1, xo, yo], [sd * (8.2 + L.gap), ym - t * 1.2, xi, yi - t]);
  g.closePath();
  g.fillStyle = lin(g, xi, 0, xo, 0, [0, col(c, 0.72)], [0.35, col(c, 0.92)], [1, col(c, 0.72)]);
  g.fill();
  if (L.brows === 'bushy') for (let i = 0; i < 9; i++) {
    const u = i / 8, x = lerp(xi, xo, u), y = lerp(yi, yo, u) + (ym - (yi + yo) / 2) * 2 * u * (1 - u);
    line(g, col(tone(c, i % 2 ? 0.35 : -0.1), 0.8), 0.45, [x, y + t * 0.6], [x + sd * 1.1, y - t * 0.8]);
  }
}

function mouth(g, L, m) {
  const f = L.sex === 'f', y = -0.6, w = m.mw * L.mouth, sk = m.skew || 0;
  const lip = L.lip || mix(L.skin, f ? [186, 74, 74] : [150, 70, 62], f ? 0.5 : 0.36), sh = shadowOf(L.skin);
  // The closed lips meet on a curve through y; an open smile sags lower in the middle
  const cy = y + m.mc, mid = m.mo ? y - m.mc * 0.42 : y, meet = y - m.mc, side = m.mo ? 0 : m.mc * 0.18, a = [-w + sk, cy + sk * 0.3], b = [w + sk, cy - sk * 0.3];
  soft(g, sk, y + 4.4 + m.mo, 5.5, 2, sh, 0.42);
  if (m.mo) {
    // Open smile: dark inside, upper teeth, then the lips around it
    const drop = mid + m.mo * 1.2;
    trace(g, a, [0, mid + 0.4, ...b], [w * 0.92, drop - 0.6, w * 0.5, drop + 1, 0, drop + 1], [-w * 0.5, drop + 1, -w * 0.92, drop - 0.6, ...a]);
    g.fillStyle = '#4a1416';
    g.fill();
    inside(g, () => {
      if (m.mo > 3) soft(g, 0, drop + 1.2, 5, 2.4, [206, 92, 92], 0.95);
      trace(g, a, [0, mid + 0.2, ...b], [w * 0.6, mid + m.mo * 0.6 + 0.9, 0, mid + m.mo * 0.6 + 0.9], [-w * 0.6, mid + m.mo * 0.6 + 0.9, ...a]);
      g.fillStyle = lin(g, -w, 0, w, 0, [0, '#cbbfb0'], [0.35, '#fbf6ec'], [0.7, '#efe7da'], [1, '#b5a797']);
      g.fill();
    });
    trace(g, a, [w * -0.92, drop - 0.6, -w * 0.5, drop + 1, 0, drop + 1], [w * 0.5, drop + 1, w * 0.92, drop - 0.6, ...b], [w * 0.92, drop + 0.8, w * 0.5, drop + 2.7, 0, drop + 2.7], [-w * 0.5, drop + 2.7, -w * 0.92, drop + 0.8, ...a]);
    g.fillStyle = col(tone(lip, 0.08));
    g.fill();
    soft(g, -1.5, drop + 1.9, 2.6, 0.6, [255, 236, 226], 0.5);
  } else {
    const full = (f ? 2.7 : 2.2) * L.lips * (m.hard ? 0.62 : 1);
    trace(g, a, [sk, meet, ...b], [w * 0.5 + sk, mid + full * 1.2 + side * 1.6, sk, mid + full], [-w * 0.5 + sk, mid + full * 1.2 + side * 1.6, ...a]);
    g.fillStyle = col(tone(lip, 0.08));
    g.fill();
    soft(g, sk - 1.3, mid + full * 0.55, 2.6, 0.7, [255, 232, 220], 0.45);
  }
  // Upper lip with its bow, darker because it turns away from the light
  const u = (f ? 1.9 : 1.4) * L.lips * (m.hard ? 0.7 : 1);
  trace(g, a, [-w * 0.4 + sk, mid - u - 0.5 + side, -1.2 + sk, mid - u], [sk, mid - u + 0.7, 1.2 + sk, mid - u], [w * 0.4 + sk, mid - u - 0.5 + side, ...b], [sk, m.mo ? mid + 0.6 : meet, ...a]);
  g.fillStyle = col(tone(lip, -0.16));
  g.fill();
  if (!m.mo) line(g, col([54, 18, 16], 0.85), m.hard ? 1.15 : 0.85, a, [sk, meet, ...b]);
  for (const [p, sd] of [[a, -1], [b, 1]]) soft(g, p[0] + sd * 0.5, p[1] + 0.2, 1.7, 1.5, sh, 0.6);
}

function hairs(g, c, rnd, n, place) {
  for (let i = 0; i < n; i++) {
    const [x, y, dx, dy] = place(rnd);
    line(g, col(tone(c, i % 3 ? -0.45 : 0.45), 0.35), 0.35 + rnd() * 0.35, [x, y], [x + dx * 0.4, y + dy * 0.6, x + dx, y + dy]);
  }
}

function beard(g, L, F, m, rnd) {
  const { W, J, my, chin } = F, c = L.beardC, k = L.beard;
  if (k === 'stubble') {
    for (const sd of [-1, 1]) soft(g, sd * J * 0.75, -0.5, 6, 8, c, 0.34, sd * 0.5);
    soft(g, 0, chin - 2, 9, 4.5, c, 0.42);
    return;
  }
  if (k === 'goatee') {
    const y = 3.4 + my + m.mo * 0.85; // rides down with the lower lip
    trace(g, [-4.6, y], [0, y + 1.4, 4.6, y], [5.4, chin + 1, 0, chin + 2.4], [-5.4, chin + 1, -4.6, y]);
  } else {
    // From sideburn to sideburn, open around the mouth. A full beard falls well below the chin.
    const d = k === 'full' ? 13 : 2.6, o = k === 'full' ? 2.2 : 0.6;
    trace(g, [-W - 0.2, -17], [-W - o, -4, -J - o, chin * 0.7, -J * 0.6, chin + d * 0.55], [-J * 0.35, chin + d, J * 0.35, chin + d, J * 0.6, chin + d * 0.55], [J + o, chin * 0.7, W + o, -4, W + 0.2, -17],
      [W - 1.8, -8, J * 0.95, my - 5.4, 9.4, my - 4.6], [7.8, my + 3, 0, my + 4], [-7.8, my + 3, -9.4, my - 4.6], [-J * 0.95, my - 5.4, -W + 1.8, -8, -W - 0.2, -17]);
  }
  g.closePath();
  g.fillStyle = lin(g, -W, -8, W, chin + 8, [0, col(tone(c, 0.2), 0.93)], [0.4, col(c, 0.95)], [1, col(tone(c, -0.42), 0.97)]);
  g.fill();
  inside(g, () => {
    hairs(g, c, rnd, k === 'full' ? 150 : k === 'goatee' ? 36 : 90, (r) => {
      const x = (r() - 0.5) * 2 * (W + 2), y = -14 + r() * 34;
      return [x, y, -x * 0.12 + (r() - 0.5) * 2, 4 + r() * 3];
    });
    soft(g, -J * 0.55, 3, 6, 5, tone(c, 0.7), 0.3);
    soft(g, 0, 4.6, 6, 2, [0, 0, 0], 0.3);
  });
}

function moustache(g, L, m, rnd) {
  const t = { thick: 3, thin: 1.2 }[L.moustache] || 2.1, c = L.beardC;
  const w = m.mw * L.mouth * 0.5 + (L.moustache === 'thick' ? 5.6 : 4.4), y = -5.4 - (m.mo > 3 ? 0.7 : 0), end = y + 2.4 + m.mc * 0.42;
  trace(g, [0, y - 0.3], [w * 0.4, y - 1, w * 0.8, y + 0.4, w, end], [w * 0.7, end + 0.5, w * 0.4, y + t + 0.9, 0, y + t], [-w * 0.4, y + t + 0.9, -w * 0.7, end + 0.5, -w, end], [-w * 0.8, y + 0.4, -w * 0.4, y - 1, 0, y - 0.3]);
  g.fillStyle = lin(g, -w, y, w, y + 2, [0, col(tone(c, 0.22), 0.95)], [0.5, col(c, 0.96)], [1, col(tone(c, -0.35), 0.96)]);
  g.fill();
  inside(g, () => hairs(g, c, rnd, 36, (r) => { const x = (r() - 0.5) * 2 * w; return [x * 0.8, y - 0.6, x * 0.3, 3.6]; }));
}

function glasses(g, L) {
  const c = L.glassC, k = L.glasses, cx = 7.6 + L.gap, cy = k === 'half' ? -14 : -16.4;
  const frame = (sd, d) => {
    if (k === 'round') ellipse(g, sd * cx, cy + d, 6, 5.7);
    else if (k === 'square') roundRect(g, sd * cx - 6.2, cy - 4.8 + d, 12.4, 9.4, 2.4);
    else if (k === 'half') { trace(g, [sd * (cx - 6), cy + d], [sd * (cx - 6), cy + 5.6 + d, sd * (cx + 6), cy + 5.6 + d, sd * (cx + 6), cy + d]); g.closePath(); }
    else { trace(g, [sd * (cx - 5.6), cy - 3.4 + d], [sd * cx, cy - 4.6 + d, sd * (cx + 7.6), cy - 6.4 + d], [sd * (cx + 7), cy + 4.6 + d, sd * cx, cy + 4.6 + d], [sd * (cx - 6), cy + 4.4 + d, sd * (cx - 5.6), cy - 3.4 + d]); g.closePath(); }
  };
  for (const [dy, ink, w] of [[0.7, 'rgba(30,10,5,0.28)', 1.2], [0, col(c), k === 'cat' ? 1.3 : 1.05], [-0.25, col(tone(c, 0.6), 0.6), 0.3]]) {
    for (const sd of [-1, 1]) { frame(sd, dy); g.lineWidth = w; g.strokeStyle = ink; g.stroke(); }
    line(g, ink, w, [6 - cx, cy - 1 + dy], [0, cy - 2.4 + dy, cx - 6, cy - 1 + dy]);
    for (const sd of [-1, 1]) line(g, ink, w, [sd * (cx + 6.2), cy - 1.6 + dy], [sd * (cx + 9.4), -18.4 + dy]);
  }
  // Light sliding over the lenses
  for (const sd of [-1, 1]) {
    frame(sd, 0);
    g.fillStyle = lin(g, sd * cx - 5, cy - 4.6, sd * cx + 4, cy + 4.4, [0, 'rgba(255,255,255,0.32)'], [0.32, 'rgba(255,255,255,0.08)'], [0.34, 'rgba(255,255,255,0)'], [1, 'rgba(200,225,255,0.08)']);
    g.fill();
  }
}

function head(g, L, F, m, rnd) {
  const { W, J, jy, ny, my, chin } = F, E = EYES[L.eyes], N = NOSE[L.nose], skin = L.skin, sh = shadowOf(skin), li = lightOf(skin), covered = L.hat === 'tudung', f = L.sex === 'f';
  if (!covered) for (const sd of [-1, 1]) {
    const k = L.ears;
    ellipse(g, sd * (W + 0.6 * k), -14.5, 3 * k, 5.4 * k, sd * 0.16 * k);
    g.fillStyle = col(sd < 0 ? tone(skin, 0.04) : mix(skin, sh, 0.5));
    g.fill();
    g.beginPath();
    g.ellipse(sd * (W + 1.1 * k), -14.5, 1.6 * k, 3.6 * k, sd * 0.16 * k, 0, TAU);
    g.lineWidth = 0.8;
    g.strokeStyle = col(sh, 0.45);
    g.stroke();
    if (L.earrings) {
      const y = -7.6;
      ellipse(g, sd * (W + 1), y, 1.6, 1.9);
      g.fillStyle = rad(g, sd * (W + 1) - 0.6, y - 0.6, 0, sd * (W + 1), y, 2, [0, '#ffffff'], [0.4, col(L.earrings)], [1, col(tone(L.earrings, -0.5))]);
      g.fill();
    }
  }
  if (L.build > 0.5 && !covered) {
    // A second chin under the first
    ellipse(g, 0, chin - 2, J * 0.84, 6);
    g.fillStyle = lin(g, 0, chin, 0, chin + 4.4, [0, col(mix(skin, sh, 0.62))], [0.55, col(mix(skin, sh, 0.16))], [1, col(mix(skin, sh, 0.5))]);
    g.fill();
  }
  facePath(g, F);
  g.fillStyle = rad(g, -W * 0.42, -28, 2, 0, -17, 33, [0, col(mix(skin, li, 0.62))], [0.38, col(skin)], [0.78, col(mix(skin, sh, 0.24))], [1, col(mix(skin, sh, 0.55))]);
  g.fill();
  inside(g, () => {
    // Big planes first: far side in shade, jaw turning under, light on forehead and cheek
    g.fillStyle = lin(g, -4, -20, W, -12, [0, col(sh, 0)], [0.55, col(sh, 0.1)], [1, col(sh, 0.56)]);
    g.fillRect(-W - 2, -46, W * 2 + 4, 60);
    g.fillStyle = lin(g, 0, chin - 7, 0, chin + 1, [0, col(sh, 0)], [1, col(sh, 0.42)]);
    g.fillRect(-W, chin - 7, W * 2, 9);
    soft(g, -4, -32, 11, 5.5, li, 0.5);
    soft(g, -W * 0.56, -9.5, 6, 4.6, li, 0.42);
    soft(g, W * 0.6, -5, 5, 7, sh, 0.24, 0.4);
    soft(g, -W * 0.72, -3, 4, 7, sh, 0.2, -0.4);
    // Bones: hollow cheeks on a thin or pointed face, full ones on a heavy face
    const gaunt = clamp(0.25 - L.build * 0.5 + (L.age - 0.5) * 0.6) * (L.face === 'round' ? 0 : L.face === 'diamond' || L.face === 'long' ? 1 : 0.5);
    for (const sd of [-1, 1]) {
      soft(g, sd * W * 0.72, -4.5, 3.6, 7, sh, gaunt * 0.55, sd * 0.55);
      soft(g, sd * W * 0.68, -11.5, 5, 2.4, li, gaunt * 0.5, sd * -0.4);
      if (L.build > 0.4) soft(g, sd * J * 0.62, -2, 5.4, 5, li, L.build * (sd < 0 ? 0.32 : 0.16));
    }
    // Colour in the cheeks, lifted when smiling
    const red = mix(skin, [222, 74, 58], 0.45), up = m.cheek * 1.6;
    for (const sd of [-1, 1]) soft(g, sd * W * 0.56, -8 - up, 6.4, 4.4, red, (f ? 0.3 : 0.2) + m.cheek * 0.22 + (m.hard ? 0.2 : 0));
    if (m.hard) soft(g, 0, -27, 14, 8, red, 0.22);
    if (m.cheek > 0.4) for (const sd of [-1, 1]) soft(g, sd * W * 0.52 - 1, -10.5 - up, 3.6, 2, li, 0.45);
    // Eye sockets
    for (const sd of [-1, 1]) {
      soft(g, sd * (7.2 + L.gap), -18.6, 6.6, 4.6, sh, 0.36 * E.deep);
      soft(g, sd * (3.4 + L.gap), -18.5, 2.6, 4, sh, 0.32 * E.deep);
    }
    // Nose: lit bridge, shaded far side, soft wings
    const nw = N.w * (f ? 0.92 : 1.04), nt = ny + N.len, tip = N.tip;
    soft(g, 2.5 + N.bump * 0.5, -12.5 + nt * 0.5, 2.4 + N.bump * 0.6, 7 + nt * 0.5, sh, 0.36 + N.bump * 0.26, -0.08);
    soft(g, -0.5, -15 + nt * 0.5, 1.4 + tip * 0.2, 7.5, li, 0.55 + N.bump * 0.2);
    if (N.bump > 0.6) soft(g, -0.4, -15.5, 1.8, 2, li, 0.5);
    soft(g, 0.4, -6 + nt, nw * 1.6, 2.1, sh, 0.66);
    for (const sd of [-1, 1]) soft(g, sd * nw * 0.8, -7.8 + nt, 1.7, 1.6, sd < 0 ? li : mix(skin, sh, 0.3), 0.45);
    soft(g, -0.5, -9 + nt, 2.4 * tip, 2.1 * tip, li, 0.72);
    for (const sd of [-1, 1]) {
      line(g, col(sh, 0.62), 0.75, [sd * nw, -9.8 + nt], [sd * (nw + 1.4), -7.6 + nt, sd * (nw - 0.5), -6.4 + nt]);
      ellipse(g, sd * nw * 0.52, -6.6 + nt, 0.75 + nw * 0.1, 0.55, sd * -0.25);
      g.fillStyle = col(tone(sh, -0.45), 0.75);
      g.fill();
    }
    if (tip > 1.1) line(g, col(sh, 0.4), 0.6, [-1.9 * tip, -7.2 + nt], [0, -5 + nt, 1.9 * tip, -7.2 + nt]);
    soft(g, 0, -4.2 + my, 1.2, 1.5, sh, 0.24);
    soft(g, -0.8, chin - 3.2, 3.4, 1.7, li, 0.3);
    // Lines: smile folds with age or a wide smile, brow furrows, bags
    const nl = clamp(L.age * 0.72 - 0.1 + (m.cheek * 0.28 + (m.mc > 2 ? 0.14 : 0)) * (0.35 + L.age) - 0.05);
    for (const sd of [-1, 1]) {
      line(g, col(sh, nl * 0.8), 0.9, [sd * (nw + 1.6), -7.6 + nt], [sd * (m.mw + 2.2), -5 + my - m.cheek, sd * (m.mw + 1.9), -0.6 + my + m.mc * 0.3]);
      if (L.age > 0.4) {
        line(g, col(sh, (L.age - 0.3) * 0.85), 0.7, [sd * (4.2 + L.gap), -13.2], [sd * (7.6 + L.gap), -10.8, sd * (10.8 + L.gap), -13]);
        for (const k of [0, 1, 2]) line(g, col(sh, (L.age - 0.35) * 0.9), 0.45, [sd * 12.6, -17 + k * 1.6], [sd * 15, -17.8 + k * 2.6]);
      }
      if (L.age > 0.6) {
        // Loose skin at the jaw, and the fold from mouth to chin
        soft(g, sd * J * 0.74, jy + 1.5, 3.4, 2.6, sh, (L.age - 0.45) * 0.8);
        line(g, col(sh, (L.age - 0.4) * 0.9), 0.7, [sd * (m.mw + 1.2), 1 + my + m.mc * 0.3], [sd * (m.mw + 1.8), 3.2 + my, sd * (m.mw + 0.6), 4.8 + my]);
      }
      if (m.hard) soft(g, sd * 1.5, -22.6, 0.9, 3.4, sh, 0.75, sd * 0.12);
    }
    if (L.age > 0.45 || m.bi < -2) for (const k of [0, 1, 2]) {
      const a = Math.max((L.age - 0.35) * 0.8, m.bi < -2 ? 0.28 : 0), b = m.bi < -2 ? -1.2 : 0;
      line(g, col(sh, a), 0.55, [-8 + k, -28.4 - k * 2.4], [0, -29 - k * 2.4 + b, 8 - k, -28.4 - k * 2.4]);
    }
    if (L.hair && L.hair !== 'bald' && !L.hat) soft(g, 0, -33.5, W * 1.1, 4.5, sh, 0.5); // shadow under the hairline
  });
  if (L.beard) beard(g, L, F, m, rnd);
  g.save();
  g.translate(0, my);
  mouth(g, L, m);
  if (L.moustache) moustache(g, L, m, rnd);
  g.restore();
  if (L.mole) { ellipse(g, ...L.mole, 0.75, 0.7); g.fillStyle = col(tone(sh, -0.5), 0.9); g.fill(); }
  for (const sd of [-1, 1]) { eye(g, sd, L, m); brow(g, sd, L, m); }
  if (L.bindi) { ellipse(g, 0, -25.4, 1.05, 1.05); g.fillStyle = col(L.bindi); g.fill(); }
  if (L.hair) hairFront(g, L, W, rnd);
  if (covered) tudungHood(g, L, F, rnd);
  else if (L.hat) hat(g, L, F, rnd);
  if (L.glasses) glasses(g, L);
}

// Thin line of light along the top-left edge of everything drawn so far on this layer.
function rimLight(g, c, a) {
  const src = g.canvas, r = makeCanvas(src.width, src.height), q = r.getContext('2d'), d = Math.max(0.6, src.width * 0.007);
  q.drawImage(src, 0, 0);
  q.globalCompositeOperation = 'source-in';
  q.fillStyle = col(c);
  q.fillRect(0, 0, r.width, r.height);
  q.globalCompositeOperation = 'destination-out';
  q.globalAlpha = 0.6;
  for (const k of [0.6, 1.2, 2]) q.drawImage(src, d * k, d * k);
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.globalAlpha = a;
  g.drawImage(r, 0, 0);
  g.restore();
  r.width = 0;
}

register('person', (ctx, s, o) => {
  const who = LOOKS[o.who] ? o.who : CUSTOMERS[0], L = LOOKS[who], m = FACE[o.mood] || FACE.calm;
  const rnd = rng(hash(who));
  const H = HEAD[L.face], W = 17.8 * L.w * H.c, len = (L.len || 0) + H.len;
  // ny/my: a longer face carries its nose and mouth lower. The jaw drops in a laugh.
  const F = { W, J: 17.8 * L.w * (0.7 + 0.16 * L.jaw) * H.j, T: H.t, k: H.k, jy: H.jy, ny: len * 0.3, my: len * 0.45, chin: 7.4 + len + (m.mo > 3 ? 1.8 : 0) };
  layer(ctx, s, (g) => {
    g.scale(s / 100, s / 100);
    g.translate(0, 50);
    g.scale(L.tall, L.tall); // from the ledge up, so a short person is still cut off by it
    g.translate(0, -50);
    const tilted = (draw) => { g.save(); g.translate(0, 8 + m.dy); g.rotate(m.tilt); g.translate(0, -8); draw(); g.restore(); };
    if (L.hair) tilted(() => hairBack(g, L, W, rnd));
    g.save();
    g.translate(0, -3);
    body(g, L, rnd);
    if (L.hat === 'tudung') tudungDrape(g, L, W, rnd);
    g.restore();
    tilted(() => head(g, L, F, m, rnd));
    rimLight(g, [255, 240, 208], 0.5);
  }, { blur: 0.035, dx: 0.008, dy: 0.01, a: 0.4 }, 1);
}, { group: 'people' });

// ---------- the queue further back ----------
register('person_far', (ctx, s, o) => {
  const { night } = o, rnd = rng(hash(`far${o.seed}`)); // neighbouring seeds must not look alike
  const pick = (list) => list[(rnd() * list.length) | 0];
  const dim = (c) => mix(c, night ? [18, 22, 40] : [62, 48, 38], night ? 0.68 : 0.5);
  const skin = dim(pick([[206, 154, 116], [150, 100, 70], [228, 184, 150]])), top = dim(pick([[150, 60, 56], [60, 96, 130], [196, 170, 120], [70, 110, 84], [130, 90, 140]]));
  const scarf = rnd() < 0.4, wrap = dim(pick([[190, 130, 140], [70, 100, 150], [160, 130, 70]])), hair = dim([40, 32, 32]), W = 15 + rnd() * 3, S = 36 + rnd() * 7;
  blurred(ctx, s, s, 28, (g) => {
    g.scale(s / 100, s / 100);
    trace(g, [-9, 8], [-24, 16, -S, 16, -S - 2, 56], [S + 2, 56], [S, 16, 24, 16, 9, 8]);
    g.fillStyle = litSide(g, scarf ? wrap : top);
    g.fill();
    ellipse(g, 0, -19, W + (scarf ? 4 : 1.5), scarf ? 28 : 26);
    g.fillStyle = litSide(g, scarf ? wrap : hair);
    g.fill();
    if (!scarf) { g.fillStyle = col(tone(skin, -0.4)); g.fillRect(-8, -2, 16, 14); }
    ellipse(g, 0, -12, W - 1, scarf ? 19 : 17.5);
    g.fillStyle = lin(g, -W, -20, W, 0, [0, col(tone(skin, 0.12))], [1, col(tone(skin, -0.4))]);
    g.fill();
    soft(g, 0, -17, 12, 4, tone(skin, -0.6), 0.4);
    if (night) rimLight(g, [255, 190, 104], 0.75);
  });
}, { group: 'people', steps: [1, 2, 3, 6].flatMap((seed) => [{ seed, night: false }, { seed, night: true }]) });

// ---------- mood bubble ----------
register('mood_bubble', (ctx, s, o) => {
  const mood = o.mood || 'happy';
  layer(ctx, s, (g) => {
    g.scale(s / 100, s / 100);
    g.beginPath();
    g.ellipse(0, -6, 41, 33, 0, 1.98, 1.42 + TAU);
    g.quadraticCurveTo(-2, 36, -15, 43);
    g.quadraticCurveTo(-12, 34, -16, 24);
    g.closePath();
    g.fillStyle = rad(g, -14, -20, 4, 0, -4, 46, [0, '#ffffff'], [0.65, '#f8f5ee'], [1, '#d8d1c4']);
    g.fill();
    g.lineJoin = 'round';
    if (mood === 'delighted') {
      trace(g, [0, 15], [-30, -4, -21, -29, -9, -26], [-3, -25, 0, -20, 0, -17], [0, -20, 3, -25, 9, -26], [21, -29, 30, -4, 0, 15]);
      g.fillStyle = rad(g, -8, -16, 1, 0, -6, 26, [0, '#f7736a'], [0.5, '#d92b36'], [1, '#97101f']);
      g.fill();
      soft(g, -10, -18, 6, 4, [255, 255, 255], 0.75, -0.6);
    } else if (mood === 'happy') {
      // A pair of quavers
      line(g, '#1f7a58', 4.5, [-11, 8], [-11, -22], [15, -28], [15, 2]);
      line(g, '#1f7a58', 5, [-11, -20], [15, -26]);
      for (const [x, y] of [[-16, 9], [10, 3]]) { ellipse(g, x, y, 7.6, 5.8, -0.35); g.fillStyle = rad(g, x - 2, y - 2, 0, x, y, 8, [0, '#4db888'], [1, '#1c6e50']); g.fill(); }
    } else if (mood === 'sad') {
      trace(g, [0, -29], [4, -15, 15, -8, 15, 3], [15, 21, -15, 21, -15, 3], [-15, -8, -4, -15, 0, -29]);
      g.fillStyle = rad(g, -5, 0, 1, 0, 1, 24, [0, '#a9dcf7'], [0.5, '#4a9bd4'], [1, '#1f5f9c']);
      g.fill();
      soft(g, -6, 5, 3, 6, [255, 255, 255], 0.85, 0.3);
    } else if (mood === 'angry') {
      line(g, '#b3211c', 5, [-26, 2], [-20, -30, -12, -30, -11, 4], [-10, 16, -2, -34, 2, -22], [6, -8, -2, 16, 6, 8], [13, -2, 10, -30, 17, -24], [24, -16, 14, 10, 26, 4]);
      line(g, 'rgba(255,150,130,0.6)', 1.3, [-25, -1], [-20, -30, -13, -30, -12, 1]);
    } else {
      const c = mood === 'restless' ? [206, 126, 28] : [104, 112, 120];
      for (const x of [-20, 0, 20]) { ellipse(g, x, -6, 6.4, 6.4); g.fillStyle = rad(g, x - 2, -8, 0, x, -6, 7, [0, col(tone(c, 0.45))], [1, col(tone(c, -0.12))]); g.fill(); }
    }
  }, { blur: 0.05, dx: 0.015, dy: 0.03, a: 0.4 }, 1.15);
}, { group: 'people', steps: MOODS.map((mood) => ({ mood })) });
