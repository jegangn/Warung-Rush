// What the cook sees through the serving hatch: five venue views and the sill customers stand behind.
// The views are out of focus on purpose, so faces in front stay the sharpest thing on screen.
import { register } from '../registry.js';
import { TAU, makeCanvas, col, mix, tone, lerp, blobPath, ellipse, roundRect, gloss, noiseTex, texture, lin, rad } from '../paint.js';

// Paint on a small canvas and stretch it: a lens blur that needs no ctx.filter. res = pixels along the longer side of the small canvas.
export function blurred(ctx, w, h, res, draw) {
  const k = res / Math.max(w, h);
  const c = makeCanvas(w * k, h * k), g = c.getContext('2d');
  g.scale(c.width / w, c.height / h);
  g.translate(w / 2, h / 2);
  draw(g);
  // Two steps up, or the stretched pixels show as diamonds
  const mid = makeCanvas(c.width * 3, c.height * 3), q = mid.getContext('2d');
  q.imageSmoothingQuality = ctx.imageSmoothingQuality = 'high';
  q.drawImage(c, 0, 0, mid.width, mid.height);
  ctx.drawImage(mid, -w / 2, -h / 2, w, h);
  c.width = mid.width = 0;
}

const glow = (g, x, y, r, c, a) => {
  g.fillStyle = rad(g, x, y, 0, x, y, r, [0, col(c, a)], [0.35, col(c, a * 0.4)], [1, col(c, 0)]);
  g.fillRect(x - r, y - r, r * 2, r * 2);
};
const ink = (c) => (Array.isArray(c) ? col(c) : c); // colour array, css string or gradient
const box = (g, c, x, y, w, h) => { g.fillStyle = ink(c); g.fillRect(x, y, w, h); };
const path = (g, c, ...pts) => {
  g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
  g.closePath();
  g.fillStyle = ink(c);
  g.fill();
};
const stroke = (g, c, w, ...pts) => {
  g.beginPath();
  pts.forEach((p, i) => (i ? (p.length === 4 ? g.quadraticCurveTo(...p) : g.lineTo(...p)) : g.moveTo(...p)));
  g.lineWidth = w;
  g.lineCap = 'round';
  g.strokeStyle = ink(c);
  g.stroke();
};

// A view: draw(g, u, w, rnd). u is the height, so shapes keep their proportions; x runs over the full width, y from 0 (top) to 1.
// k = how strongly the bottom sinks into shadow.
function view(id, sharp, k, draw) {
  register(id, (ctx, s, o) => {
    const w = o.w || s, h = o.h || s;
    ctx.save();
    ctx.beginPath();
    ctx.rect(-w / 2, -h / 2, w, h);
    ctx.clip();
    blurred(ctx, w, h, Math.max(w, h) * sharp, (g) => {
      g.translate(0, -h / 2);
      draw(g, h, w, o.rnd);
    });
    ctx.fillStyle = lin(ctx, 0, -h / 2, 0, h / 2, [0, 'rgba(14,9,6,0.1)'], [0.35, 'rgba(14,9,6,0)'], [1, `rgba(14,9,6,${k})`]);
    ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.restore();
  }, { group: 'hatch', wide: 212 });
}

function palm(g, x, base, tall, u, c, rnd) {
  const lean = (rnd() - 0.5) * u * 0.3, tx = x + lean, ty = base - tall;
  stroke(g, tone(c, -0.1), u * 0.035, [x, base], [x + lean * 0.2, base - tall * 0.5, tx, ty]);
  for (let i = 0; i < 11; i++) {
    const a = -Math.PI * 1.12 + (i / 10) * Math.PI * 1.24, len = u * (0.28 + rnd() * 0.08);
    const ex = tx + Math.cos(a) * len, ey = ty + Math.sin(a) * len * 0.55 + u * 0.1;
    const mx = tx + Math.cos(a) * len * 0.55, my = ty + Math.sin(a) * len * 0.8 - u * 0.05;
    g.beginPath();
    g.moveTo(tx, ty);
    g.quadraticCurveTo(mx, my - u * 0.025, ex, ey);
    g.quadraticCurveTo(mx, my + u * 0.055, tx, ty);
    g.fillStyle = col(tone(c, (rnd() - 0.4) * 0.3));
    g.fill();
  }
}

view('hatch_morning', 0.34, 0.5, (g, u, w, rnd) => {
  box(g, lin(g, 0, 0, 0, u * 0.7, [0, '#b9cfd2'], [0.6, '#eadfb9'], [1, '#e8cf98']), -w / 2, 0, w, u);
  glow(g, -w * 0.3, u * 0.16, u * 1.5, [255, 240, 190], 0.95);
  // Hazy hill and tree line
  for (const [y, c, r] of [[0.52, [158, 176, 150], 0.26], [0.6, [116, 144, 98], 0.2]]) for (let x = -w / 2; x < w / 2 + u * 0.3; x += u * 0.26) {
    blobPath(g, x, u * (y + rnd() * 0.05), u * 0.26, u * (r * (0.6 + rnd() * 0.5)), rnd, 0.12, 9);
    g.fillStyle = col(tone(c, (rnd() - 0.5) * 0.12));
    g.fill();
  }
  box(g, lin(g, 0, u * 0.58, 0, u, [0, '#a3ae6c'], [1, '#5f7040']), -w / 2, u * 0.62, w, u * 0.4);
  // Laterite road curving away
  g.beginPath();
  g.moveTo(-u * 0.12, u * 0.62);
  g.bezierCurveTo(u * 0.1, u * 0.72, -u * 0.6, u * 0.8, -u * 1.3, u);
  g.lineTo(u * 0.7, u);
  g.bezierCurveTo(u * 0.5, u * 0.82, u * 0.3, u * 0.7, u * 0.02, u * 0.62);
  g.fillStyle = lin(g, 0, u * 0.62, 0, u, [0, '#e0c090'], [1, '#a87a4c']);
  g.fill();
  // Palms
  for (const [x, t] of [[-0.46, 0.62], [-0.41, 0.48], [-0.2, 0.55], [0.1, 0.5], [0.42, 0.6], [0.47, 0.45]]) palm(g, x * w, u * 0.72, u * t, u, [92, 120, 68], rnd);
  // Stilt house with a zinc roof, morning sun on the near slope
  const X = w * 0.265, H = u * 0.95;
  for (const x of [-0.36, -0.12, 0.12, 0.36]) box(g, '#6b5138', X + x * H * 1.3 - u * 0.012, u * 0.68, u * 0.03, u * 0.17);
  box(g, 'rgba(50,40,26,0.45)', X - H * 0.52, u * 0.71, H * 1.04, u * 0.08);
  box(g, lin(g, X - H * 0.5, 0, X + H * 0.5, 0, [0, '#c39a64'], [1, '#8d6a44']), X - H * 0.52, u * 0.42, H * 1.04, u * 0.29);
  for (const x of [-0.36, 0.02, 0.3]) { box(g, '#54655c', X + x * H, u * 0.48, u * 0.12, u * 0.15); box(g, '#d9c79a', X + x * H - u * 0.02, u * 0.48, u * 0.018, u * 0.15); }
  path(g, lin(g, X - H * 0.7, u * 0.16, X + H * 0.7, u * 0.44, [0, '#d8dad4'], [0.5, '#adb0aa'], [1, '#8a8076']), [X - H * 0.42, u * 0.16], [X + H * 0.42, u * 0.16], [X + H * 0.68, u * 0.44], [X - H * 0.68, u * 0.44]);
  for (let i = -8; i <= 8; i++) stroke(g, i % 3 ? 'rgba(80,80,78,0.25)' : 'rgba(150,88,50,0.4)', u * 0.012, [X + i * H * 0.05, u * 0.17], [X + i * H * 0.082, u * 0.43]);
  // A second, smaller roof through the trees, and a fence
  const Y = -w * 0.33;
  box(g, '#a98a62', Y - u * 0.3, u * 0.54, u * 0.6, u * 0.16);
  path(g, '#b9a797', [Y - u * 0.24, u * 0.4], [Y + u * 0.24, u * 0.4], [Y + u * 0.4, u * 0.55], [Y - u * 0.4, u * 0.55]);
  for (let x = -w / 2; x < -w * 0.12; x += u * 0.17) box(g, '#8b7450', x, u * 0.69, u * 0.02, u * 0.14);
  box(g, '#9b8258', -w / 2, u * 0.73, w * 0.38, u * 0.018);
  // Sun haze over the lot
  glow(g, -w * 0.28, u * 0.3, u * 2.4, [255, 226, 160], 0.45);
  box(g, 'rgba(238,220,176,0.16)', -w / 2, 0, w, u);
});

view('hatch_night', 0.32, 0.55, (g, u, w, rnd) => {
  box(g, lin(g, 0, 0, 0, u, [0, '#141a34'], [0.6, '#2c2338'], [1, '#2a1a18']), -w / 2, 0, w, u);
  // Stalls: canopy, lit counter, goods, people as dark shapes
  const canopies = [[150, 46, 44], [44, 86, 132], [186, 128, 46], [56, 110, 80], [130, 60, 110], [176, 74, 40], [52, 96, 120]];
  const n = 7, cw = w / n;
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + cw * (i + 0.5), c = mix(canopies[i], [30, 20, 30], 0.3), top = u * (0.3 + rnd() * 0.05);
    box(g, lin(g, 0, top, 0, u * 0.8, [0, '#d99a4e'], [0.5, '#8d5a30'], [1, '#3a2418']), x - cw * 0.42, top + u * 0.1, cw * 0.84, u * 0.5);
    glow(g, x, u * 0.46, cw * 0.6, [255, 196, 104], 0.6);
    for (let k = 0; k < 9; k++) {
      ellipse(g, x + (k / 8 - 0.5) * cw * 0.72, u * 0.7, u * 0.045, u * 0.035);
      g.fillStyle = col(mix(canopies[(i + k) % 7], [255, 200, 120], 0.35));
      g.fill();
    }
    box(g, '#4a2c1c', x - cw * 0.42, u * 0.73, cw * 0.84, u * 0.27);
    for (const sd of [-1, 1]) box(g, '#241a1c', x + sd * cw * 0.42 - 2, top, 5, u * 0.7);
    path(g, lin(g, 0, top - u * 0.1, 0, top + u * 0.13, [0, col(tone(c, -0.25))], [1, col(tone(c, 0.16))]), [x - cw * 0.34, top - u * 0.08], [x + cw * 0.34, top - u * 0.08], [x + cw * 0.48, top + u * 0.1], [x - cw * 0.48, top + u * 0.1]);
    for (let k = 0; k < 8; k++) { ellipse(g, x + (k / 7 - 0.5) * cw * 0.9, top + u * 0.11, cw * 0.062, u * 0.035); g.fillStyle = k % 2 ? col(tone(c, 0.12)) : 'rgba(222,196,160,0.75)'; g.fill(); }
    const px = x + (rnd() - 0.5) * cw * 0.5;
    ellipse(g, px, u * 0.55, u * 0.048, u * 0.062);
    g.fillStyle = '#33211d';
    g.fill();
    box(g, '#33211d', px - u * 0.022, u * 0.59, u * 0.044, u * 0.06);
    roundRect(g, px - u * 0.13, u * 0.63, u * 0.26, u * 0.4, u * 0.075);
    g.fill();
  }
  // Two strings of lamps
  for (const [y0, sag, step, r] of [[0.06, 0.1, 0.27, 0.026], [0.02, 0.2, 0.36, 0.02]]) {
    const span = w / 4;
    for (let s = 0; s < 4; s++) stroke(g, 'rgba(20,14,18,0.8)', 2, [-w / 2 + s * span, u * y0], [-w / 2 + (s + 0.5) * span, u * (y0 + sag * 2), -w / 2 + (s + 1) * span, u * y0]);
    for (let x = -w / 2 + u * 0.1; x < w / 2; x += u * step) {
      const t = (((x + w / 2) / span) % 1) * 2 - 1, y = u * (y0 + sag * (1 - t * t) + 0.03);
      glow(g, x, y, u * 0.19, [255, 186, 92], 0.6);
      ellipse(g, x, y, u * r, u * r);
      g.fillStyle = '#fff0c4';
      g.fill();
    }
  }
  // Charcoal smoke drifting through the light
  for (let i = 0; i < 9; i++) glow(g, (rnd() - 0.5) * w, u * (0.25 + rnd() * 0.3), u * (0.4 + rnd() * 0.4), [214, 176, 140], 0.12);
});

function fan(g, x, u, r) {
  box(g, '#4b3a2c', x - 2, 0, 5, u * 0.12);
  for (let i = 0; i < 4; i++) {
    const a = 0.35 + (i * TAU) / 4;
    g.beginPath();
    g.ellipse(x + Math.cos(a) * r * 0.5, u * 0.14 + Math.sin(a) * r * 0.12, r * 0.5, u * 0.022, Math.atan2(Math.sin(a) * 0.24, Math.cos(a)), 0, TAU);
    g.fillStyle = 'rgba(82,58,38,0.85)';
    g.fill();
  }
  ellipse(g, x, u * 0.14, r, r * 0.25);
  g.fillStyle = 'rgba(90,70,50,0.12)';
  g.fill();
  ellipse(g, x, u * 0.135, u * 0.05, u * 0.035);
  g.fillStyle = '#5c4430';
  g.fill();
}

view('hatch_kopitiam', 0.42, 0.52, (g, u, w, rnd) => {
  // Cream wall over a green dado
  box(g, lin(g, 0, 0, 0, u * 0.55, [0, '#cdbb94'], [1, '#dfcfa6']), -w / 2, 0, w, u);
  box(g, lin(g, 0, u * 0.44, 0, u * 0.66, [0, '#7da08a'], [1, '#5d8270']), -w / 2, u * 0.44, w, u * 0.24);
  box(g, '#a78b5c', -w / 2, u * 0.43, w, u * 0.016);
  box(g, lin(g, 0, u * 0.66, 0, u, [0, '#a5704c'], [1, '#6c4430']), -w / 2, u * 0.66, w, u * 0.34);
  for (let x = -w * 0.8; x < w * 0.8; x += u * 0.24) stroke(g, 'rgba(70,40,26,0.25)', 2, [x * 0.7, u * 0.66], [x * 1.3, u]);
  // Doorway to the bright five-foot way
  const D = -w * 0.02;
  box(g, lin(g, 0, u * 0.1, 0, u * 0.7, [0, '#f3ecd2'], [1, '#e3d2a4']), D - u * 0.36, u * 0.1, u * 0.72, u * 0.58);
  for (const sd of [-1, 1]) { box(g, '#7b5434', D + sd * u * 0.39 - u * 0.04, u * 0.07, u * 0.08, u * 0.61); box(g, '#5a7a68', D + sd * u * 0.53 - u * 0.09, u * 0.12, u * 0.18, u * 0.56); }
  box(g, '#7b5434', D - u * 0.43, u * 0.05, u * 0.86, u * 0.06);
  glow(g, D, u * 0.4, u * 1.1, [255, 244, 206], 0.55);
  // Framed mirrors, a clock and a shelf of tins
  for (const [x, a, b] of [[-0.4, 0.3, 0.26], [-0.21, 0.24, 0.24], [0.2, 0.3, 0.26]]) {
    box(g, '#6d4728', x * w - u * a / 2 - u * 0.02, u * 0.1, u * (a + 0.04), u * (b + 0.04));
    box(g, lin(g, x * w - u * 0.15, 0, x * w + u * 0.15, u * 0.4, [0, '#dfe0cc'], [0.5, '#aab4a4'], [1, '#c6c9b4']), x * w - u * a / 2, u * 0.12, u * a, u * b);
  }
  ellipse(g, w * 0.105, u * 0.24, u * 0.085, u * 0.085);
  g.fillStyle = '#6d4728';
  g.fill();
  ellipse(g, w * 0.105, u * 0.24, u * 0.066, u * 0.066);
  g.fillStyle = '#f0e8d2';
  g.fill();
  stroke(g, '#3a2a1c', 2.5, [w * 0.105, u * 0.19], [w * 0.105, u * 0.24], [w * 0.105 + u * 0.035, u * 0.255]);
  for (const y of [0.21, 0.38]) {
    box(g, '#6d4728', w * 0.32, u * y, u * 0.95, u * 0.02);
    for (let i = 0; i < 9; i++) box(g, col(mix([[176, 70, 50], [206, 166, 80], [82, 122, 110], [226, 214, 186]][(i + y * 100) % 4 | 0], [160, 130, 90], 0.3)), w * 0.32 + u * (0.03 + i * 0.1), u * (y - 0.1 - rnd() * 0.02), u * 0.07, u * 0.115);
  }
  // Marble tables on wooden legs with bentwood chairs
  for (const x of [-0.42, -0.25, 0.15, 0.31, 0.46]) {
    const X = x * w, y = u * (0.67 + rnd() * 0.03);
    for (const sd of [-1, 1]) {
      const cx = X + sd * u * 0.35;
      g.beginPath();
      g.ellipse(cx, y - u * 0.03, u * 0.085, u * 0.14, 0, Math.PI, TAU);
      g.lineWidth = u * 0.024;
      g.strokeStyle = '#54301c';
      g.stroke();
      stroke(g, '#54301c', u * 0.016, [cx, y - u * 0.15], [cx, y]);
      ellipse(g, cx, y + u * 0.04, u * 0.1, u * 0.035);
      g.fillStyle = '#7a4a2c';
      g.fill();
      for (const k of [-0.07, 0.07]) stroke(g, '#4a2a18', u * 0.018, [cx + k * u, y + u * 0.05], [cx + k * u * 1.25, y + u * 0.3]);
      for (const k of [-1]) stroke(g, '#54301c', u * 0.018, [cx + k * u * 0.085, y - u * 0.03], [cx + k * u * 0.085, y + u * 0.04]);
      stroke(g, '#54301c', u * 0.018, [cx + u * 0.085, y - u * 0.03], [cx + u * 0.085, y + u * 0.04]);
    }
    stroke(g, '#5b3822', u * 0.05, [X, y], [X, y + u * 0.3]);
    ellipse(g, X, y + u * 0.024, u * 0.25, u * 0.055);
    g.fillStyle = '#8b8578';
    g.fill();
    ellipse(g, X, y, u * 0.25, u * 0.052);
    g.fillStyle = lin(g, X - u * 0.25, 0, X + u * 0.25, 0, [0, '#f6f2e6'], [0.6, '#d8d4c8'], [1, '#b4afa2']);
    g.fill();
    box(g, '#f2ead8', X - u * 0.06, y - u * 0.05, u * 0.06, u * 0.05);
  }
  for (const x of [-0.3, 0.07, 0.4]) fan(g, x * w, u, u * 0.46);
  box(g, 'rgba(222,196,150,0.14)', -w / 2, 0, w, u);
});

view('hatch_mamak', 0.32, 0.55, (g, u, w, rnd) => {
  box(g, lin(g, 0, 0, 0, u, [0, '#101830'], [0.55, '#253050'], [1, '#1c1f2c']), -w / 2, 0, w, u);
  // City blocks with lit windows
  for (let x = -w / 2; x < w / 2; ) {
    const bw = u * (0.22 + rnd() * 0.3), top = u * (0.02 + rnd() * 0.3);
    box(g, col(tone([34, 42, 66], (rnd() - 0.5) * 0.2)), x, top, bw, u);
    for (let yy = top + u * 0.05; yy < u * 0.55; yy += u * 0.065) for (let xx = x + u * 0.03; xx < x + bw - u * 0.04; xx += u * 0.055) {
      if (rnd() < 0.36) box(g, rnd() < 0.7 ? 'rgba(255,206,128,0.6)' : 'rgba(170,206,240,0.5)', xx, yy, u * 0.026, u * 0.032);
    }
    x += bw + u * 0.02;
  }
  // Shop signs with no words, street lamps, wet road
  for (const [x, c] of [[-0.44, [226, 70, 90]], [-0.12, [70, 190, 170]], [0.4, [236, 150, 50]], [0.2, [90, 130, 230]]]) {
    glow(g, x * w, u * 0.42, u * 0.4, c, 0.5);
    roundRect(g, x * w - u * 0.17, u * 0.38, u * 0.34, u * 0.08, u * 0.02);
    g.fillStyle = col(mix(c, [255, 255, 255], 0.25), 0.85);
    g.fill();
  }
  box(g, lin(g, 0, u * 0.6, 0, u, [0, '#3a3a4a'], [1, '#22212a']), -w / 2, u * 0.6, w, u * 0.4);
  for (const x of [-0.35, -0.05, 0.3]) {
    stroke(g, '#232838', u * 0.018, [x * w, u * 0.62], [x * w, u * 0.1], [x * w + u * 0.12, u * 0.07]);
    glow(g, x * w + u * 0.13, u * 0.09, u * 0.4, [255, 190, 104], 0.75);
    glow(g, x * w + u * 0.1, u * 0.7, u * 0.35, [255, 180, 96], 0.22);
  }
  // Passing cars: only their lamps
  for (const [x, c] of [[-0.24, [255, 240, 210]], [-0.215, [255, 240, 210]], [0.1, [240, 50, 40]], [0.125, [240, 50, 40]]]) glow(g, x * w, u * 0.6, u * 0.11, c, 0.95);
  // The big screen: a green pitch, players as dots
  const X = -w * 0.02 + u * 0.75, sw = u * 0.74, sh = u * 0.42, sy = u * 0.1;
  glow(g, X, sy + sh / 2, u * 0.95, [130, 200, 230], 0.55);
  box(g, '#0c0e14', X - sw / 2 - u * 0.025, sy - u * 0.025, sw + u * 0.05, sh + u * 0.05);
  box(g, lin(g, X - sw / 2, sy, X + sw / 2, sy + sh, [0, '#86b795'], [0.5, '#5f967a'], [1, '#467a68']), X - sw / 2, sy, sw, sh);
  box(g, '#8aa6bd', X - sw / 2, sy, sw, sh * 0.2);
  stroke(g, 'rgba(240,255,240,0.7)', 2.5, [X, sy + sh * 0.22], [X, sy + sh]);
  ellipse(g, X, sy + sh * 0.6, sh * 0.2, sh * 0.13);
  g.stroke();
  for (let i = 0; i < 10; i++) box(g, i % 2 ? '#f4e04a' : '#d8343c', X + (rnd() - 0.5) * sw * 0.85, sy + sh * (0.3 + rnd() * 0.5), u * 0.014, u * 0.04);
  stroke(g, '#14161e', u * 0.03, [X, sy + sh], [X, u * 0.75]);
  // Folding tables and plastic stools
  for (const x of [-0.43, -0.27, -0.1, 0.22, 0.37, 0.48]) {
    const T = x * w, y = u * (0.72 + rnd() * 0.04), c = [[196, 52, 48], [48, 96, 176], [214, 160, 50]][(rnd() * 3) | 0];
    for (const sd of [-1, 1]) {
      const k = T + sd * u * 0.31;
      path(g, lin(g, k - u * 0.09, 0, k + u * 0.09, 0, [0, col(tone(c, 0.15))], [1, col(tone(c, -0.4))]), [k - u * 0.07, y + u * 0.06], [k + u * 0.07, y + u * 0.06], [k + u * 0.1, y + u * 0.3], [k - u * 0.1, y + u * 0.3]);
      ellipse(g, k, y + u * 0.06, u * 0.085, u * 0.026);
      g.fillStyle = col(tone(c, 0.28));
      g.fill();
    }
    for (const k of [-0.13, 0.13]) stroke(g, '#5a6070', u * 0.014, [T + k * u, y], [T - k * u, y + u * 0.3]);
    ellipse(g, T, y, u * 0.21, u * 0.042);
    g.fillStyle = lin(g, T - u * 0.2, 0, T + u * 0.2, 0, [0, '#b9c0c8'], [1, '#666d7a']);
    g.fill();
  }
});

view('hatch_seaside', 0.34, 0.5, (g, u, w, rnd) => {
  const hz = u * 0.5, sun = w * 0.2;
  box(g, lin(g, 0, 0, 0, hz, [0, '#5b5f8a'], [0.4, '#a9788e'], [0.75, '#e09a74'], [1, '#f3c184']), -w / 2, 0, w, hz + 1);
  glow(g, sun, hz * 0.86, u * 1.5, [255, 214, 140], 0.8);
  ellipse(g, sun, hz * 0.84, u * 0.085, u * 0.085);
  g.fillStyle = '#fff0c8';
  g.fill();
  // Long clouds lit from below
  for (let i = 0; i < 16; i++) {
    const x = (rnd() - 0.5) * w, y = hz * (0.12 + rnd() * 0.6);
    ellipse(g, x, y, u * (0.35 + rnd() * 0.5), u * 0.022);
    g.fillStyle = i % 2 ? 'rgba(255,196,150,0.4)' : 'rgba(110,84,120,0.35)';
    g.fill();
  }
  // Headland
  g.beginPath();
  g.moveTo(-w / 2, hz);
  g.lineTo(-w / 2, hz * 0.55);
  g.bezierCurveTo(-w * 0.42, hz * 0.4, -w * 0.36, hz * 0.8, -w * 0.29, hz * 0.76);
  g.bezierCurveTo(-w * 0.24, hz * 0.74, -w * 0.2, hz * 0.96, -w * 0.15, hz);
  g.fillStyle = lin(g, -w / 2, 0, -w * 0.15, 0, [0, '#4f4a62'], [1, '#8f7484']);
  g.fill();
  box(g, lin(g, 0, hz, 0, u, [0, '#c08a82'], [0.3, '#6f6a86'], [1, '#35415c']), -w / 2, hz, w, u - hz);
  for (let i = 0; i < 130; i++) {
    const t = rnd(), y = hz + t * t * (u - hz), near = i % 2;
    const x = near ? sun + (rnd() - 0.5) * u * (0.16 + t * 0.9) : (rnd() - 0.5) * w;
    box(g, near ? `rgba(255,222,160,${0.55 - t * 0.25})` : 'rgba(255,200,170,0.13)', x, y, u * (0.05 + rnd() * 0.12), 1.5 + t * 3);
  }
  // Fishing boats: curved hull, cabin, mast
  for (const [x, y, k, c] of [[-0.06, 0.57, 1, [60, 108, 128]], [0.36, 0.62, 1.35, [150, 62, 54]], [-0.33, 0.6, 0.8, [120, 106, 70]]]) {
    const X = x * w, Y = y * u, q = u * 0.24 * k;
    ellipse(g, X, Y + q * 0.24, q * 1.1, q * 0.1);
    g.fillStyle = 'rgba(28,30,50,0.45)';
    g.fill();
    box(g, '#d9c2a0', X - q * 0.42, Y - q * 0.42, q * 0.5, q * 0.42);
    box(g, '#5b4a4c', X - q * 0.32, Y - q * 0.32, q * 0.28, q * 0.18);
    box(g, col(tone(c, -0.2)), X - q * 0.5, Y - q * 0.5, q * 0.66, q * 0.1);
    stroke(g, '#4a3a40', q * 0.045, [X + q * 0.3, Y], [X + q * 0.3, Y - q * 1.05]);
    stroke(g, 'rgba(60,46,52,0.7)', q * 0.022, [X - q * 0.9, Y - q * 0.12], [X + q * 0.3, Y - q * 1.03], [X + q * 1.02, Y - q * 0.2]);
    g.beginPath();
    g.moveTo(X - q * 0.95, Y - q * 0.12);
    g.quadraticCurveTo(X, Y + q * 0.14, X + q * 1.1, Y - q * 0.26);
    g.quadraticCurveTo(X + q * 0.86, Y + q * 0.24, X + q * 0.6, Y + q * 0.26);
    g.lineTo(X - q * 0.72, Y + q * 0.24);
    g.closePath();
    g.fillStyle = lin(g, 0, Y - q * 0.2, 0, Y + q * 0.26, [0, col(tone(c, 0.25))], [0.3, col(c)], [1, col(tone(c, -0.45))]);
    g.fill();
  }
  // Deck and railing
  box(g, lin(g, 0, u * 0.9, 0, u, [0, '#5f4538'], [1, '#33241f']), -w / 2, u * 0.92, w, u * 0.08);
  for (let x = -w / 2 + u * 0.2; x < w / 2; x += u * 0.62) box(g, lin(g, x, 0, x + u * 0.045, 0, [0, '#c69a78'], [1, '#5c4238']), x, u * 0.68, u * 0.045, u * 0.26);
  for (const y of [0.7, 0.81]) { box(g, '#6d4f42', -w / 2, u * y, w, u * 0.026); box(g, 'rgba(255,206,150,0.75)', -w / 2, u * y, w, u * 0.007); }
});

// Front of the ledge. The top third is the lit top edge, the rest is the face turning into shadow.
const SILL = { wood: [158, 104, 58], steel: [160, 166, 172], marble: [222, 218, 210] };
register('hatch_sill', (ctx, s, o) => {
  const w = o.w || s, h = o.h || s * 0.1, m = SILL[o.material] ? o.material : 'wood', c = SILL[m];
  ctx.save();
  ctx.beginPath();
  ctx.rect(-w / 2, -h / 2, w, h);
  ctx.clip();
  ctx.fillStyle = lin(ctx, 0, -h / 2, 0, h / 2, [0, col(tone(c, 0.55))], [0.3, col(tone(c, 0.22))], [0.36, col(tone(c, 0.5))], [0.42, col(tone(c, -0.04))], [1, col(tone(c, -0.5))]);
  ctx.fillRect(-w / 2, -h / 2, w, h);
  if (m === 'wood') {
    texture(ctx, -w / 2, -h / 2, w, h, noiseTex(512, 21, 256, 5, 1.3), 0.45, 'overlay');
    texture(ctx, -w / 2, -h / 2, w, h, noiseTex(512, 24, 170, 2, 1.4), 0.35, 'soft-light');
  } else if (m === 'steel') {
    texture(ctx, -w / 2, -h / 2, w, h, noiseTex(512, 11, 256, 1.2, 1), 0.25, 'overlay');
  } else {
    // Grey veins running across the slab
    for (let x = -w / 2; x < w / 2; x += 26 + o.rnd() * 60) {
      ctx.strokeStyle = `rgba(96,98,106,${0.15 + o.rnd() * 0.3})`;
      ctx.lineWidth = 0.6 + o.rnd() * 1.4;
      ctx.beginPath();
      ctx.moveTo(x, -h / 2);
      ctx.quadraticCurveTo(x + h * (o.rnd() - 0.2) * 2, 0, x + h * lerp(0.4, 2.4, o.rnd()), h / 2);
      ctx.stroke();
    }
  }
  for (let i = 0; i < 4; i++) gloss(ctx, w * (-0.4 + i * 0.27), -h * 0.36, w * 0.12, h * 0.1, 0, m === 'wood' ? 0.4 : 0.8);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(-w / 2, -h / 2, w, Math.max(0.8, h * 0.05));
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(-w / 2, h * 0.44, w, h * 0.06);
  ctx.restore();
}, { group: 'hatch', wide: 20, steps: Object.keys(SILL).map((material) => ({ material })) });
