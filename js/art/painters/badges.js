// Trophy badges: enamel pins with a metal rim. Works in hundredths of s, like people.js: the pin is about 90 wide.
// An emblem is a list of shapes, so the same drawing gives the coloured pin and the blank pewter one.
import { register } from '../registry.js';
import { TAU, col, mix, tone, ellipse, roundRect, gloss, layer, lin, rad, bevel, ring } from '../paint.js';

const METAL = { bronze: [178, 108, 62], silver: [188, 196, 206], gold: [226, 172, 58] };
const PEWTER = [122, 121, 118];
const CREAM = [250, 240, 218], WHITE = [250, 250, 246], RED = [208, 48, 44], ORANGE = [240, 132, 36], YELLOW = [252, 208, 74], BROWN = [122, 72, 40], INK = [52, 44, 48], STEEL = [206, 214, 222];

// ---------- paths ----------
const poly = (...pts) => (g) => { g.beginPath(); pts.forEach((p) => (p.length === 6 ? g.bezierCurveTo(...p) : p.length === 4 ? g.quadraticCurveTo(...p) : g.lineTo(...p))); };
const shut = (...pts) => (g) => { poly(...pts)(g); g.closePath(); };
const oval = (x, y, rx, ry = rx, rot = 0) => (g) => ellipse(g, x, y, rx, ry, rot);
const box = (x, y, w, h, r) => (g) => roundRect(g, x, y, w, h, r);
const star = (x, y, R, r = R * 0.46, n = 5) => shut(...Array.from({ length: n * 2 }, (_, i) => {
  const a = (i / n) * Math.PI - Math.PI / 2, k = i % 2 ? r : R;
  return [x + Math.cos(a) * k, y + Math.sin(a) * k];
}));
const drop = (x, y, r) => shut([x, y - r * 1.9], [x + r * 1.5, y, x + r, y + r, x, y + r], [x - r, y + r, x - r * 1.5, y, x, y - r * 1.9]);
const TICK = [[-17, 1], [-5, 14], [18, -14]];

// ---------- emblems: field colour, then [colour, path, line width when it is a stroke] ----------
const fork = (x, y, c) => [[c, poly([x, y - 2], [x, y + 17]), 4], [c, poly([x - 4.6, y - 17], [x - 4.6, y - 7], [x - 4.6, y - 2, x, y - 2], [x + 4.6, y - 2, x + 4.6, y - 7], [x + 4.6, y - 17]), 2.8], [c, poly([x, y - 17], [x, y - 3]), 2.8]];
const spoon = (x, y, c) => [[c, poly([x, y - 4], [x, y + 17]), 4], [c, oval(x, y - 10, 5.6, 8)]];
const person = (x, y, k, c) => [[c, shut([x - 13 * k, y + 21 * k], [x - 13 * k, y + 5 * k, x - 7 * k, y + 2 * k, x, y + 2 * k], [x + 7 * k, y + 2 * k, x + 13 * k, y + 5 * k, x + 13 * k, y + 21 * k])], [mix(c, CREAM, 0.72), oval(x, y - 7 * k, 7.6 * k)]];

const EMBLEMS_ART = {
  plate: [[34, 118, 108], [WHITE, oval(0, 0, 17)], [[206, 220, 222], oval(0, 0, 10.5), 1.8], ...fork(-25, 0, STEEL), ...spoon(25, 0, STEEL)],
  tick: [[38, 132, 78], [WHITE, poly(...TICK), 9.5]],
  star: [[44, 74, 150], [YELLOW, star(0, 1.5, 28)]],
  flame: [[74, 28, 48], [ORANGE, shut([3, -29], [6, -16, 21, -8, 20, 9], [19, 21, 10, 27, 0, 27], [-11, 27, -20, 20, -20, 8], [-20, -1, -14, -6, -12, -14], [-8, -11, -7, -8, -6, -5], [-1, -11, 3, -18, 3, -29])], [YELLOW, shut([1, -3], [4, 4, 10, 7, 10, 15], [10, 21, 5, 24, 0, 24], [-6, 24, -10, 21, -10, 15], [-10, 8, -2, 6, 1, -3])]],
  clock: [[196, 74, 40], [INK, poly([-12, 18], [-17, 26]), 4.5], [INK, poly([12, 18], [17, 26]), 4.5], [YELLOW, oval(-14, -19, 8, 6, -0.7)], [YELLOW, oval(14, -19, 8, 6, 0.7)], [WHITE, oval(0, 2, 20)], [INK, poly([0, -10], [0, 3], [9, 8]), 4]],
  heart: [[250, 206, 196], [[214, 38, 62], shut([0, 26], [-46, -2, -26, -34, 0, -12], [26, -34, 46, -2, 0, 26])]],
  notebook: [[96, 54, 122], [CREAM, box(-19, -20, 32, 44, 3)], [[96, 92, 110], poly([-12, -4], [6, -4]), 2.6], [[96, 92, 110], poly([-12, 5], [6, 5]), 2.6], [[96, 92, 110], poly([-12, 14], [0, 14]), 2.6], ...[-13, -3, 7].map((x) => [STEEL, poly([x, -25], [x, -15]), 3.4]), [YELLOW, shut([22, -14], [28, -9], [12, 16], [5, 20], [6, 11])], [INK, shut([5, 20], [6, 14.5], [9.5, 17.5])]],
  clipboard: [[52, 130, 156], [BROWN, box(-20, -22, 40, 48, 4)], [WHITE, box(-15, -16, 30, 37, 1.5)], [[42, 146, 84], poly([-9, 3], [-2, 10], [10, -6]), 6], [STEEL, box(-9, -27, 18, 10, 3)]],
  umbrella: [[52, 88, 134], [CREAM, poly([0, -4], [0, 20], [0, 27, 8, 27, 8, 20]), 4], [RED, shut([-27, 1], [-25, -30, 25, -30, 27, 1], [22, -5, 14, -5, 9, 1], [4, -5, -4, -5, -9, 1], [-14, -5, -22, -5, -27, 1])], [CREAM, shut([-9, 1], [-9, -12, -5, -20, 0, -22], [5, -20, 9, -12, 9, 1], [4, -5, -4, -5, -9, 1])], [[150, 206, 240], drop(-17, 17, 4)], [[150, 206, 240], drop(20, 15, 4)]],
  book: [[136, 40, 48], [[74, 44, 34], shut([-29, -14], [29, -14], [29, 21], [-29, 21])], [CREAM, shut([0, -13], [-8, -20, -20, -20, -26, -17], [-26, 16], [-18, 13, -8, 13, 0, 19])], [CREAM, shut([0, -13], [8, -20, 20, -20, 26, -17], [26, 16], [18, 13, 8, 13, 0, 19])], ...[-1, 1].flatMap((d) => [-8, 0, 8].map((y) => [[150, 128, 108], poly([d * 6, y - 1], [d * 13, y - 4.5, d * 20, y - 4]), 2.2]))],
  crowd: [[42, 92, 96], ...person(-17, 0, 0.86, [226, 120, 54]), ...person(17, 0, 0.86, [92, 150, 206]), ...person(0, 4, 1.06, [204, 56, 62])],
  medal: [[36, 58, 104], [RED, shut([-19, -30], [-6, -30], [5, -3], [-7, 0])], [[232, 232, 236], shut([19, -30], [6, -30], [-5, -3], [7, 0])], [YELLOW, oval(0, 10, 17)], [[196, 122, 24], star(0, 10.5, 10.5)]],
  wok: [[230, 168, 60], [[150, 60, 30], shut([-20, -6], [-14, -20, 14, -20, 20, -6])], [YELLOW, poly([-13, -9], [-6, -17, 2, -7], [9, -16, 13, -9]), 3.2], [INK, shut([-25, -6], [25, -6], [23, 14, 10, 18, 0, 18], [-10, 18, -23, 14, -25, -6])], [BROWN, poly([22, -4], [29, -10]), 6], ...[-11, 0, 11].map((x) => [RED, drop(x, 25, 3.6)])],
  lantern: [[34, 38, 84], [YELLOW, poly([0, -31], [0, -20]), 3], [RED, oval(0, -1, 24, 18)], [ORANGE, oval(0, -1, 11, 18)], [YELLOW, box(-10, -22, 20, 6, 1.5)], [YELLOW, box(-10, 14, 20, 6, 1.5)], [YELLOW, poly([0, 21], [0, 31]), 4.5]],
  cup: [[116, 66, 42], [WHITE, poly([15, -4], [28, -5, 27, 12, 11, 11]), 4.6], [WHITE, shut([-20, -8], [18, -8], [18, 12, 9, 19, -1, 19], [-11, 19, -20, 12, -20, -8])], [[62, 34, 22], oval(-1, -8, 19, 4.6)], [WHITE, oval(-1, 22, 25, 4.4)], [CREAM, poly([-7, -17], [-12, -22, -2, -25, -7, -30]), 3], [CREAM, poly([5, -17], [0, -22, 10, -25, 5, -30]), 3]],
  dough: [[34, 104, 74], [[240, 200, 128], shut([26, 2], [27, 17, 13, 26, -2, 25], [-18, 25, -28, 14, -26, -1], [-25, -16, -12, -26, 3, -25], [17, -24, 26, -14, 26, 2])], [[176, 106, 46], poly([2, 1], [7, -6, -6, -9, -8, 0], [-10, 12, 8, 14, 13, 3], [18, -12, 2, -21, -9, -16]), 3.6], [[176, 106, 46], oval(-15, 11, 3.4, 2.6)], [[176, 106, 46], oval(11, 17, 3, 2.2)]],
  fish: [[24, 88, 132], [ORANGE, shut([12, 0], [29, -15], [25, 0, 29, 15], [12, 0])], [ORANGE, shut([-9, -12], [0, -24, 10, -20], [9, -8])], [[250, 158, 68], shut([-28, 1], [-18, -20, 8, -16, 19, 0], [8, 17, -18, 21, -28, 1])], [CREAM, poly([-9, -9], [-3, 1, -9, 11]), 2.8], [WHITE, oval(-17, -3, 4)], [INK, oval(-17.6, -3, 1.9)]],
  letter: [[60, 112, 92], [CREAM, box(-27, -18, 54, 37, 3)], [[186, 160, 122], poly([-26, 17], [-7, 1]), 2.2], [[186, 160, 122], poly([26, 17], [7, 1]), 2.2], [[255, 250, 236], shut([-26, -17], [26, -17], [3, 6, 0, 8], [-3, 6, -26, -17])], [RED, oval(0, 5, 8)]],
  spanner: [[184, 58, 44], [STEEL, (g) => { g.save(); g.rotate(0.75); shut([-4.6, -8], [-13, -12, -14, -24, -6.5, -29], [-5.5, -19], [0, -16], [5.5, -19], [6.5, -29], [14, -24, 13, -12, 4.6, -8], [4.6, 10], [10, 14, 10, 28, 0, 28], [-10, 28, -10, 14, -4.6, 10])(g); g.restore(); }], [[92, 100, 110], (g) => { const r = 19.5; ellipse(g, -Math.sin(0.75) * r, Math.cos(0.75) * r, 3.8, 3.8); }]],
  menu: [[222, 176, 92], [CREAM, shut([-16, -25], [21, -21], [21, 28], [-16, 25])], [[146, 32, 42], box(-21, -27, 35, 53, 2.5)], ...fork(-10, 0, YELLOW), ...spoon(4, 0, YELLOW)],
  moon: [[30, 34, 78], [YELLOW, shut([7, -26], [-30, -24, -32, 24, 5, 27], [15, 27, 21, 22, 24, 16], [-3, 21, -14, -13, 7, -26])], [WHITE, star(14, -8, 8.5)], [WHITE, star(23, 6, 4.6)]],
};
// Shown for any emblem not listed above
const PLAIN = [[92, 96, 104], [CREAM, oval(0, 0, 17)], [[92, 96, 104], oval(0, 0, 9)]];

export const EMBLEMS = Object.keys(EMBLEMS_ART);
export const TIERS = Object.keys(METAL);

// Outline of the pin: bronze and silver are round, gold has a scalloped edge, so the tier shows in the shape as well.
function outline(g, tier, d = 0) {
  if (tier !== 'gold') return ellipse(g, 0, 0, 44 - d, 44 - d);
  const n = 16, r = 41.5 - d;
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    g.arc(Math.cos(a) * (r - 4.5), Math.sin(a) * (r - 4.5), 8.4, a - 0.95, a + 0.95);
  }
  g.closePath();
}

function emblem(g, shapes, metal, earned) {
  g.lineCap = g.lineJoin = 'round';
  for (const [c, path, w] of shapes) {
    const ink = (style, grow, dx = 0, dy = 0) => {
      g.save();
      g.translate(dx, dy);
      path(g);
      g.restore();
      g.lineWidth = (w || 0) + grow;
      g.strokeStyle = g.fillStyle = style;
      if (!w) g.fill();
      if (g.lineWidth) g.stroke();
    };
    if (earned) {
      // Enamel poured between thin raised wires
      ink('rgba(0,0,0,0.3)', 2.4, 1, 1.6);
      ink(col(tone(metal, -0.5)), 2.6);
      ink(col(tone(metal, 0.35)), 1.3);
      ink(lin(g, -20, -26, 20, 28, [0, col(tone(c, 0.2))], [0.5, col(c)], [1, col(tone(c, -0.24))]), 0);
    } else {
      // Bare metal pressed up from behind. Dark parts of the emblem stay a little darker so it can still be read.
      const p = tone(PEWTER, ((c[0] + c[1] + c[2]) / 765 - 0.5) * 0.5 + 0.16);
      ink(col(tone(PEWTER, -0.6), 0.9), 1.2, 1, 1.3);
      ink(col(tone(PEWTER, 0.5), 0.9), 0.8, -0.7, -0.9);
      ink(col(p), 0);
    }
  }
}

register('badge', (ctx, s, o) => {
  const [field, ...shapes] = EMBLEMS_ART[o.emblem] || PLAIN;
  const earned = o.earned !== false, tier = METAL[o.tier] ? o.tier : 'bronze', metal = earned ? METAL[tier] : PEWTER;
  layer(ctx, s, (g) => {
    g.scale(s / 100, s / 100);
    // Rim: a polished ring that rolls over to a lower lip
    outline(g, tier);
    g.fillStyle = lin(g, -32, -34, 32, 34, [0, col(tone(metal, earned ? 0.62 : 0.25))], [0.3, col(metal)], [0.52, col(tone(metal, earned ? 0.38 : 0.08))], [0.72, col(tone(metal, -0.22))], [1, col(tone(metal, -0.55))]);
    g.fill();
    outline(g, tier, 0.8);
    bevel(g, 1.8, 42, earned ? 0.85 : 0.35, 0.5);
    if (tier === 'silver') for (let i = 0; i < 32; i++) {
      const a = (i / 32) * TAU, x = Math.cos(a) * 40, y = Math.sin(a) * 40;
      ellipse(g, x + 0.4, y + 0.5, 2.5, 2.5);
      g.fillStyle = col(tone(metal, -0.55), 0.8);
      g.fill();
      ellipse(g, x, y, 2.1, 2.1);
      g.fillStyle = col(tone(metal, earned ? 0.5 : 0.12));
      g.fill();
    }
    // Field, sunk below the rim
    ellipse(g, 0, 0, 36, 36);
    g.fillStyle = earned
      ? rad(g, -11, -14, 3, 0, 0, 38, [0, col(tone(field, 0.26))], [0.55, col(field)], [1, col(tone(field, -0.36))])
      : rad(g, -11, -14, 3, 0, 0, 38, [0, col(tone(PEWTER, -0.2))], [1, col(tone(PEWTER, -0.42))]);
    g.fill();
    ring(g, 36, 2.2, 0.7, 0.65, true);
    g.save();
    g.scale(0.94, 0.94);
    emblem(g, shapes, metal, earned);
    g.restore();
    if (!earned) return;
    // Light on the glassy surface
    gloss(g, -15, -22, 17, 8, -0.7, 0.42);
    g.beginPath();
    g.arc(0, 0, 32.5, 3.5, 4.5);
    g.lineWidth = 1.8;
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(255,255,255,0.55)';
    g.stroke();
  }, { blur: 0.045, dx: 0.015, dy: 0.03, a: 0.5 }, 1);
}, { group: 'badge' });
