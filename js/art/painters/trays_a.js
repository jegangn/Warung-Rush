// Raw tray ingredients, ids A to H. Same recipe as exemplars.js: layer, seeded marks, dome, gloss.
import { register } from '../registry.js';
import { TAU, col, mix, tone, vary, clamp, lerp, blobPath, roundRect, ellipse, gloss, shade, dome, layer, noiseTex, texture, strand, lin, rad, bevel } from '../paint.js';

const tray = (id, fn) => register(id, fn, { group: 'tray' });

// ---------- helpers ----------
// Like paint.js scatter(), but spread on a jittered sunflower spiral: piles have no bald patches.
function scatter(n, rnd, rx, ry, fn, power = 0.5) {
  const a0 = rnd() * TAU;
  for (let i = n - 1; i >= 0; i--) {
    const r = Math.pow(clamp((i + rnd()) / n), power), a = a0 + i * 2.39996 + (rnd() - 0.5) * Math.min(1.1, n / 50);
    fn(Math.cos(a) * r * rx, Math.sin(a) * r * ry, rnd() * TAU, n - 1 - i, r);
  }
}

// Smooth rounded outline for anything that flows.
function puddle(g, R, ry, rnd, amp = 0.05) {
  const h = [2, 3, 4, 5].map((k) => [k, rnd() * TAU, (amp * (0.5 + rnd())) / Math.sqrt(k)]);
  g.beginPath();
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * TAU, k = h.reduce((v, [f, p, m]) => v + Math.sin(a * f + p) * m, 1);
    g.lineTo(Math.cos(a) * R * k, Math.sin(a) * ry * k);
  }
  g.closePath();
}

// layer() at double resolution, so small pieces stay crisp on a 2x screen.
const SS = 2;
function food(ctx, s, draw, shadow = { blur: 0.03, dx: 0.012, dy: 0.018, a: 0.42 }) {
  ctx.save();
  ctx.scale(1 / SS, 1 / SS);
  layer(ctx, s * SS, (g) => {
    g.scale(SS, SS);
    draw(g);
  }, shadow);
  ctx.restore();
}

// Fill the current path and drop a small shadow on the pieces below it.
function castFill(g, s, style, k = 1, a = 0.5) {
  g.save();
  g.shadowColor = `rgba(25,12,5,${a})`;
  g.shadowBlur = s * 0.016 * k * SS;
  g.shadowOffsetX = s * 0.006 * k * SS;
  g.shadowOffsetY = s * 0.009 * k * SS;
  g.fillStyle = style;
  g.fill();
  g.restore();
}

// Gradient across a piece of radius r, lit from the top-left of the picture even when the piece is turned by rot.
function lit(g, r, rot, c, hi = 0.25, lo = 0.35) {
  const a = -Math.PI * 0.75 - rot, x = Math.cos(a) * r, y = Math.sin(a) * r;
  return lin(g, x, y, -x, -y, [0, col(tone(c, hi))], [0.45, col(c)], [1, col(tone(c, -lo))]);
}

function at(g, x, y, rot, fn) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  fn();
  g.restore();
}

const bez = (a, b, c, t) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c;

// Point on the curve p (x0,y0, cx,cy, x1,y1, sway) plus its unit normal. sway bends it into an S.
function along(p, t) {
  const dx = lerp(p[2] - p[0], p[4] - p[2], t), dy = lerp(p[3] - p[1], p[5] - p[3], t);
  const l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, k = (p[6] || 0) * Math.sin(TAU * t);
  return [bez(p[0], p[2], p[4], t) + nx * k, bez(p[1], p[3], p[5], t) + ny * k, nx, ny];
}

// Curve through a centre point: length len, direction rot, bend 0 = straight.
function arcPts(x, y, rot, len, bend) {
  const c = Math.cos(rot) * len / 2, d = Math.sin(rot) * len / 2;
  return [x - c, y - d, x - d * bend * 2, y + c * bend * 2, x + c, y + d];
}

// Rounded solid along a curve. wf(t) = half width. Built from nested slices that move toward the light.
function tube(g, s, p, wf, c, { hi = 0.3, lo = 0.45, steps = 6, cast = 1, colour } = {}) {
  const N = 28;
  for (let k = 0; k < steps; k++) {
    const q = k / (steps - 1), shrink = 1 - q * 0.8;
    const L = [], R = [];
    for (let i = 0; i <= N; i++) {
      const t = (1 - Math.cos((Math.PI * i) / N)) / 2, [x, y, nx, ny] = along(p, t), w = wf(t);
      const ox = x - w * q * 0.26, oy = y - w * q * 0.34;
      L.push([ox + nx * w * shrink, oy + ny * w * shrink]);
      R.push([ox - nx * w * shrink, oy - ny * w * shrink]);
    }
    g.beginPath();
    L.concat(R.reverse()).forEach((v, i) => (i ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1])));
    g.closePath();
    const kTone = lerp(-lo, hi, Math.pow(q, 0.8));
    const style = colour ? colour(kTone) : col(tone(c, kTone));
    if (k === 0 && cast) castFill(g, s, style, cast);
    else {
      g.fillStyle = style;
      g.fill();
    }
  }
}

// Lumpy little solid: one crumb, chopped bit or mince grain.
function crumb(g, s, x, y, r, c, rnd, flat = 0.75, n = 7) {
  const rot = rnd() * TAU;
  at(g, x, y, rot, () => {
    g.beginPath();
    for (let i = 0; i < n; i++) {
      const a = ((i + rnd() * 0.6) / n) * TAU, k = r * (0.75 + rnd() * 0.5);
      g.lineTo(Math.cos(a) * k, Math.sin(a) * k * flat);
    }
    g.closePath();
    castFill(g, s, lit(g, r, rot, c, 0.22, 0.38), 0.55, 0.45);
  });
}

// Pool seen from above: thin pale edge, deeper centre, shaded wall side.
function pool(g, R, rnd, c, { deep = 0.25, edge = 0.25, a = 1 } = {}) {
  puddle(g, R, R * 0.92, rnd);
  g.fillStyle = rad(g, R * 0.08, R * 0.08, R * 0.1, 0, 0, R * 1.05, [0, col(tone(c, -deep), a)], [0.7, col(c, a)], [0.93, col(tone(c, edge), a)], [1, col(tone(c, edge * 0.4), a)]);
  g.fill();
  g.save();
  g.clip();
  // Meniscus: the lip catches light bottom-right and falls dark top-left.
  g.lineJoin = 'round';
  bevel(g, R * 0.07, R, 0.5, 0.28, true);
  g.restore();
}

// Bright curved streak along the lit rim of a liquid, plus a soft patch of ceiling light.
function wetLight(g, R, a) {
  g.lineCap = 'round';
  for (const [w, k] of [[0.075, 0.16], [0.045, 0.3], [0.018, 0.9]]) {
    g.beginPath();
    g.ellipse(0, 0, R * 0.82, R * 0.74, 0, Math.PI * 1.1, Math.PI * 1.36);
    g.lineWidth = R * w;
    g.strokeStyle = `rgba(255,255,255,${a * k})`;
    g.stroke();
  }
  gloss(g, -R * 0.32, -R * 0.36, R * 0.42, R * 0.17, -0.65, a * 0.5);
  gloss(g, R * 0.5, R * 0.52, R * 0.26, R * 0.04, -0.75, a * 0.6);
}

// Pinhole or pit in a batter.
function pit(g, x, y, r, dark, light) {
  ellipse(g, x, y, r, r);
  g.fillStyle = rad(g, x - r * 0.2, y - r * 0.2, 0, x, y, r, [0, col(dark, 0.55)], [0.7, col(dark, 0.25)], [1, col(dark, 0)]);
  g.fill();
  g.lineWidth = Math.max(0.4, r * 0.3);
  g.strokeStyle = col(light, 0.8);
  g.beginPath();
  g.arc(x, y, r * 0.95, 0.1, Math.PI * 0.75);
  g.stroke();
}

// Domed air bubble: thin film ring, clear middle, one sharp glint.
function bubble(g, x, y, r, dark, light) {
  ellipse(g, x, y, r, r);
  g.fillStyle = rad(g, x, y, r * 0.3, x, y, r, [0, col(light, 0.25)], [0.8, col(light, 0.1)], [1, col(dark, 0.3)]);
  g.fill();
  g.lineWidth = Math.max(0.35, r * 0.14);
  g.strokeStyle = col(dark, 0.45);
  g.stroke();
  g.strokeStyle = col(light, 0.9);
  g.beginPath();
  g.arc(x, y, r * 0.8, 0.2, 1.4);
  g.stroke();
  gloss(g, x - r * 0.35, y - r * 0.4, r * 0.4, r * 0.28, -0.7, 1);
}

// Leaf growing along +x from (0,0). tooth > 0 gives a serrated edge. rot = its turn, for the light.
function leaf(g, s, len, wid, c, rot, { tooth = 0, veins = 7, peak = 0.8, crinkle = 0, full = 0.85 } = {}) {
  const N = tooth ? 44 : 22, up = [], dn = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, w = wid * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, peak))), full) * (1 + (tooth && i % 4 === 0 ? tooth : 0));
    up.push([t * len, -w || 0]);
    dn.push([t * len, w || 0]);
  }
  const half = (e) => {
    g.beginPath();
    g.moveTo(0, 0);
    e.forEach((p) => g.lineTo(p[0], p[1]));
    g.closePath();
  };
  g.beginPath();
  up.concat([...dn].reverse()).forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
  g.closePath();
  castFill(g, s, col(c), 0.9);
  // The half whose slope faces the light is brighter.
  const f = Math.cos(rot) + Math.sin(rot) * -1;
  [[up, 1], [dn, -1]].forEach(([e, sd]) => {
    half(e);
    g.save();
    g.clip();
    const k = sd * f * 0.12;
    g.fillStyle = lin(g, 0, 0, 0, -sd * wid, [0, col(tone(c, k - 0.14))], [0.45, col(tone(c, k + 0.1))], [1, col(tone(c, k - 0.12))]);
    g.fillRect(0, -wid * 1.3, len, wid * 2.6);
    for (let v = 1; v <= veins; v++) {
      const x = (v / (veins + 1)) * len * 0.92;
      if (crinkle) {
        g.fillStyle = lin(g, x, 0, x + len / veins, 0, [0, `rgba(255,255,230,${crinkle})`], [1, `rgba(0,25,0,${crinkle})`]);
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x + len * 0.2, -sd * wid * 1.2);
        g.lineTo(x + len * 0.2 + len / veins, -sd * wid * 1.2);
        g.lineTo(x + len / veins, 0);
        g.fill();
      }
      g.strokeStyle = col(tone(c, 0.35), 0.4);
      g.lineWidth = len * 0.012;
      g.beginPath();
      g.moveTo(x, 0);
      g.quadraticCurveTo(x + len * 0.08, -sd * wid * 0.45, x + len * 0.2, -sd * wid * 1.05);
      g.stroke();
    }
    g.restore();
  });
  g.strokeStyle = col(tone(c, 0.42), 0.85);
  g.lineWidth = len * 0.022;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(len * 0.95, 0);
  g.stroke();
  gloss(g, len * 0.4, -wid * 0.4 * Math.sign(f || 1), len * 0.22, wid * 0.2, 0, 0.3);
}

// Slice of shallot: one to three rings, or an open curl when open > 0.
function shallot(g, x, y, r, rot, skin, flesh, rnd, open = 0) {
  at(g, x, y, rot, () => {
    const layers = r > 0 ? 1 + Math.floor(rnd() * 2.6) : 1, squash = 0.68 + rnd() * 0.3;
    const a0 = open ? open : 0, a1 = open ? TAU - open : TAU, w = r * 0.2;
    g.lineCap = 'round';
    const arc = (rr, dx, dy) => {
      g.beginPath();
      g.ellipse(dx, dy, rr, rr * squash, 0, a0, a1);
      g.stroke();
    };
    const c = Math.cos(-rot), d = Math.sin(-rot);
    const off = (k) => [c * k - d * k, d * k + c * k];
    for (let i = 0; i < layers; i++) {
      const rr = r * (1 - i * 0.31);
      g.strokeStyle = 'rgba(40,5,25,0.36)';
      g.lineWidth = w * 1.25;
      arc(rr, ...off(w * 0.45));
      g.strokeStyle = col(skin);
      g.lineWidth = w;
      arc(rr, 0, 0);
      g.strokeStyle = col(flesh, 0.92);
      g.lineWidth = w * 0.7;
      arc(rr - w * 0.22, 0, 0);
      g.strokeStyle = 'rgba(255,255,255,0.5)';
      g.lineWidth = w * 0.18;
      const h = -Math.PI * 0.75 - rot;
      g.beginPath();
      g.ellipse(0, 0, rr, rr * squash, 0, h - 0.6, h + 0.6);
      if (!open) g.stroke();
    }
  });
}

// Cut ring of a chilli: skin, hollow middle, a few seeds.
function chilliRing(g, s, x, y, r, rot, c, rnd) {
  at(g, x, y, rot, () => {
    ellipse(g, 0, 0, r, r * 0.82);
    castFill(g, s, lit(g, r, rot, c, 0.25, 0.3), 0.6);
    ellipse(g, 0, 0, r * 0.7, r * 0.55);
    g.fillStyle = col(mix(c, [250, 226, 170], 0.45));
    g.fill();
    ellipse(g, 0, 0, r * 0.52, r * 0.4);
    g.fillStyle = col(tone(c, -0.45), 0.75);
    g.fill();
    for (let i = 0; i < 3; i++) {
      const a = rnd() * TAU;
      ellipse(g, Math.cos(a) * r * 0.32, Math.sin(a) * r * 0.26, r * 0.17, r * 0.12, a);
      g.fillStyle = '#efdcaa';
      g.fill();
    }
  });
}

// ---------- onions and garlic ----------
tray('acar_bawang', (ctx, s, o) => food(ctx, s, (g) => {
  const R = s * 0.36, rnd = o.rnd;
  puddle(g, R * 0.98, R * 0.88, rnd);
  g.fillStyle = rad(g, 0, 0, 0, 0, 0, R, [0, 'rgba(150,30,82,0.9)'], [0.8, 'rgba(196,62,116,0.75)'], [1, 'rgba(226,120,158,0.5)']);
  g.fill();
  for (let pass = 0; pass < 3; pass++) {
    scatter(28, rnd, R * 0.88, R * 0.78, (x, y, rot, i, edge) => {
      const skin = vary(tone([200, 48, 112], -0.32 + pass * 0.15 - edge * 0.05), rnd, 0.14);
      shallot(g, x, y, s * (0.042 + rnd() * 0.035), rot, skin, mix(skin, [255, 214, 226], 0.35 + rnd() * 0.35), rnd, i % 3 === 0 ? 0.6 + rnd() * 0.8 : 0);
    }, 0.6);
    if (pass > 0) scatter(4, rnd, R * 0.72, R * 0.64, (x, y, rot) => chilliRing(g, s, x, y, s * 0.028, rot, vary([92, 142, 52], rnd, 0.12), rnd));
  }
  dome(g, 0, 0, R, 0.1, 0.24);
  scatter(16, rnd, R * 0.8, R * 0.7, (x, y) => gloss(g, x - s * 0.02, y - s * 0.02, s * 0.018, s * 0.007, -0.6, 0.85));
}));

tray('bawang_merah', (ctx, s, o) => food(ctx, s, (g) => {
  const R = s * 0.34, rnd = o.rnd;
  shade(g, 0, 0, R, R * 0.9, 0.4);
  for (let pass = 0; pass < 3; pass++) {
    scatter(26, rnd, R * 0.92, R * 0.82, (x, y, rot, i) => {
      const skin = vary([138, 50, 98], rnd, 0.18);
      shallot(g, x, y, s * (0.038 + rnd() * 0.044), rot, skin, vary(mix([240, 224, 234], skin, rnd() * 0.22), rnd, 0.05), rnd, i % 4 === 0 ? 0.5 + rnd() : 0);
    }, 0.62);
  }
  dome(g, 0, 0, R, 0.08, 0.26);
  scatter(8, rnd, R * 0.7, R * 0.6, (x, y) => gloss(g, x, y, s * 0.014, s * 0.006, -0.6, 0.7));
}, { blur: 0.02, dx: 0.008, dy: 0.012, a: 0.4 }));

tray('bawang_goreng', (ctx, s, o) => food(ctx, s, (g) => {
  const R = s * 0.35, rnd = o.rnd;
  puddle(g, R * 0.78, R * 0.7, rnd);
  g.fillStyle = 'rgba(104,54,16,0.95)';
  g.fill();
  for (let pass = 0; pass < 3; pass++) {
    scatter(120, rnd, R * 0.92, R * 0.84, (x, y, rot, _i, edge) => {
      const brown = rnd();
      const c = tone(mix([226, 160, 76], [142, 74, 28], brown * brown), -0.2 + pass * 0.13 - edge * 0.05);
      const len = s * (0.05 + rnd() * 0.075), w = s * (0.0055 + rnd() * 0.0065);
      const p = arcPts(x, y, rot, len, (rnd() - 0.5) * 1.5);
      p.push((rnd() - 0.5) * len * 0.22);
      // Crisp flat shred: thin ends, uneven width
      tube(g, s, p, (t) => w * Math.pow(Math.max(0, Math.sin(Math.PI * t)), 0.4) * (0.8 + 0.35 * Math.sin(t * 7 + x)), c, { hi: 0.3, lo: 0.42, steps: 4, cast: 0.6 });
    }, 0.6);
  }
  dome(g, 0, 0, R, 0.14, 0.32);
}, { blur: 0.022, dx: 0.009, dy: 0.014, a: 0.42 }));

function clove(g, s, x, y, rot, len, rnd) {
  const c = vary([240, 229, 200], rnd, 0.03);
  const p = arcPts(x, y, rot, len, 0.14);
  tube(g, s, p, (t) => len * 0.27 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.72)), 0.7) + len * 0.012, c, { hi: 0.6, lo: 0.3, steps: 9, cast: 1.3 });
  // Faint ridges along the clove and the brown root end.
  g.lineWidth = len * 0.012;
  for (const k of [-0.1, 0.07]) {
    g.strokeStyle = 'rgba(170,140,80,0.35)';
    g.beginPath();
    for (let i = 3; i <= 24; i++) {
      const t = i / 26, [px, py, nx, ny] = along(p, t), w = len * k * Math.sin(Math.PI * t);
      if (i === 3) g.moveTo(px + nx * w, py + ny * w);
      else g.lineTo(px + nx * w, py + ny * w);
    }
    g.stroke();
  }
  const [ex, ey] = along(p, 0.035);
  ellipse(g, ex, ey, len * 0.035, len * 0.07, rot);
  g.fillStyle = 'rgba(158,116,62,0.85)';
  g.fill();
  gloss(g, x - len * 0.1, y - len * 0.12, len * 0.2, len * 0.055, rot, 0.75);
}

tray('bawang_putih', (ctx, s, o) => food(ctx, s, (g) => {
  const R = s * 0.32, rnd = o.rnd;
  shade(g, s * 0.03, s * 0.04, R, R * 0.85, 0.35);
  at(g, s * 0.03, s * 0.045, 0, () => {
    puddle(g, R * 0.8, R * 0.68, rnd);
    g.fillStyle = '#b39d6c';
    g.fill();
  });
  for (let pass = 0; pass < 2; pass++) {
    scatter(210, rnd, R * (1 - pass * 0.2), R * (0.86 - pass * 0.16), (x, y, _r, _i, edge) => {
      const c = vary(mix([244, 233, 204], [226, 204, 150], rnd() * 0.6), rnd, 0.05);
      crumb(g, s, x + s * 0.03, y + s * 0.045, s * (0.012 + rnd() * 0.015), tone(c, -0.08 + pass * 0.12 - edge * 0.04), rnd, 0.72, 5);
    }, 0.65);
  }
  dome(g, s * 0.03, s * 0.045, R * 1.15, 0.1, 0.14);
  clove(g, s, -s * 0.17, -s * 0.14, -0.75, s * 0.24, rnd);
  clove(g, s, s * 0.07, -s * 0.19, 0.35, s * 0.22, rnd);
}));

// ---------- batters and liquids ----------
// Thick batter: soft folds left by the ladle.
function folds(g, R, rnd, n, a) {
  g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const r = R * (0.16 + (i / n) * 0.62), a0 = i * 2.6 + rnd(), sweep = 2 + rnd() * 1.4, cx = R * (rnd() - 0.5) * 0.24;
    for (const [w, d, c] of [[0.09, 0.018, `rgba(120,92,40,${a})`], [0.05, 0.026, `rgba(120,92,40,${a})`], [0.06, -0.018, `rgba(255,255,255,${a * 2.2})`], [0.025, -0.02, `rgba(255,255,255,${a * 2.4})`]]) {
      g.beginPath();
      g.ellipse(cx + R * d, R * d, r, r * 0.88, 0, a0, a0 + sweep);
      g.lineWidth = R * w;
      g.strokeStyle = c;
      g.stroke();
    }
  }
}

tray('adunan_apam', (ctx, s, o) => food(ctx, s, (g) => {
  const R = s * 0.38, rnd = o.rnd, dark = [150, 116, 52], light = [255, 252, 236];
  pool(g, R, rnd, [243, 226, 176], { deep: 0.06, edge: 0.35 });
  folds(g, R, rnd, 3, 0.05);
  scatter(110, rnd, R * 0.88, R * 0.8, (x, y) => {
    const k = rnd();
    bubble(g, x, y, s * (0.004 + k * k * k * 0.014), dark, light);
  }, 0.4);
  // Foam clusters where the batter ferments
  for (let k = 0; k < 5; k++) {
    const a = rnd() * TAU, d = R * (0.4 + rnd() * 0.4);
    scatter(18, rnd, s * 0.05, s * 0.035, (x, y) => bubble(g, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.9, s * (0.005 + rnd() * 0.008), dark, light));
  }
  dome(g, 0, 0, R, 0.05, 0.14);
  wetLight(g, R, 0.9);
}));

tray('adunan_tosai', (ctx, s, o) => food(ctx, s, (g) => {
  const R = s * 0.38, rnd = o.rnd;
  pool(g, R, rnd, [236, 231, 214], { deep: 0.05, edge: 0.45 });
  folds(g, R, rnd, 4, 0.055);
  // Ground rice and urad grain
  scatter(900, rnd, R * 0.93, R * 0.85, (x, y) => {
    const k = rnd();
    ellipse(g, x, y, s * (0.0018 + rnd() * 0.0025), s * 0.002);
    g.fillStyle = k > 0.5 ? 'rgba(255,255,252,0.75)' : k > 0.03 ? 'rgba(150,132,96,0.24)' : 'rgba(96,74,50,0.45)';
    g.fill();
  }, 0.5);
  scatter(110, rnd, R * 0.87, R * 0.8, (x, y) => pit(g, x, y, s * (0.003 + rnd() * rnd() * 0.008), [122, 104, 72], [255, 255, 250]));
  dome(g, 0, 0, R, 0.05, 0.16);
  wetLight(g, R, 0.8);
}));

// Caustic net: light bent by ripples onto the bottom, drawn as a jittered honeycomb.
function caustics(g, s, R, rnd, a) {
  const d = R * 0.15, pts = new Map();
  const v = (i, j) => {
    const k = i + ',' + j;
    if (!pts.has(k)) pts.set(k, [(i * 0.866 + (rnd() - 0.5) * 0.75) * d, (j * 1.5 + (((i + j) & 1) ? 0.25 : -0.25) + (rnd() - 0.5) * 0.75) * d]);
    return pts.get(k);
  };
  g.lineCap = 'round';
  for (let i = -8; i <= 8; i++) {
    for (let j = -5; j <= 5; j++) {
      const links = [[i + 1, j]];
      if ((i + j) & 1) links.push([i, j + 1]);
      for (const [q, r] of links) {
        const A = v(i, j), B = v(q, r), k = 0.4 + rnd() * 0.6;
        const mx = (A[0] + B[0]) / 2 + (rnd() - 0.5) * d * 0.5, my = (A[1] + B[1]) / 2 + (rnd() - 0.5) * d * 0.5;
        for (const [w, al] of [[0.034, 0.07], [0.02, 0.09], [0.009, 0.1]]) {
          g.beginPath();
          g.moveTo(A[0], A[1]);
          g.quadraticCurveTo(mx, my, B[0], B[1]);
          g.lineWidth = s * w * k;
          g.strokeStyle = `rgba(255,255,255,${al * a * k})`;
          g.stroke();
        }
      }
    }
  }
}

function water(g, s, R, rnd, c, crisp) {
  pool(g, R, rnd, c, { deep: 0.3, edge: 0.55, a: 0.6 });
  g.save();
  ellipse(g, 0, 0, R * 0.9, R * 0.82);
  g.clip();
  caustics(g, s, R, rnd, crisp);
  g.restore();
  // Darker wall side, so the pool has depth
  g.save();
  g.globalCompositeOperation = 'source-atop';
  shade(g, -R * 0.5, -R * 0.55, R * 0.9, R * 0.6, 0.22, -0.75);
  g.restore();
  wetLight(g, R, crisp);
}

tray('air_panas', (ctx, s, o) => {
  const rnd = o.rnd, R = s * 0.38;
  food(ctx, s, (g) => {
    water(g, s, R, rnd, [146, 164, 176], 0.8);
    // Small rising bubbles
    scatter(40, rnd, R * 0.75, R * 0.7, (x, y) => bubble(g, x, y, s * (0.004 + rnd() * 0.009), [60, 80, 94], [255, 255, 255]));
  }, { blur: 0.03, dx: 0.01, dy: 0.015, a: 0.35 });
  // Steam: overlapping soft puffs along rising curls
  for (let i = 0; i < 4; i++) {
    const x0 = (i - 1.5) * R * 0.42, ph = rnd() * TAU;
    for (let k = 0; k < 40; k++) {
      const t = k / 39, r = R * (0.05 + t * 0.12);
      gloss(ctx, x0 + Math.sin(ph + t * 5) * R * 0.16, lerp(R * 0.3, -R, t), r, r * 1.3, 0, 0.2 * Math.sin(Math.PI * t));
    }
  }
});

tray('air_sejuk', (ctx, s, o) => food(ctx, s, (g) => {
  const rnd = o.rnd, R = s * 0.38;
  water(g, s, R, rnd, [132, 176, 200], 1);
  // Stray drops around the pool
  for (let i = 0; i < 9; i++) {
    const rot = rnd() * TAU, x = Math.cos(rot) * R * 1.1, y = Math.sin(rot) * R * 1.04, r = s * (0.007 + rnd() * 0.01);
    ellipse(g, x, y, r, r * 0.9);
    g.fillStyle = lin(g, x - r, y - r, x + r, y + r, [0, 'rgba(60,96,118,0.6)'], [1, 'rgba(225,244,252,0.85)']);
    g.fill();
    gloss(g, x - r * 0.3, y - r * 0.3, r * 0.4, r * 0.3, 0, 1);
  }
}, { blur: 0.03, dx: 0.01, dy: 0.015, a: 0.35 }));

tray('gula_melaka', (ctx, s, o) => food(ctx, s, (g) => {
  const R = s * 0.37, rnd = o.rnd;
  puddle(g, R, R * 0.9, rnd, 0.07);
  g.fillStyle = rad(g, 0, 0, R * 0.15, 0, 0, R * 1.03, [0, '#200c04'], [0.55, '#371405'], [0.8, '#6b2c0a'], [0.93, '#b0601c'], [1, '#cf8a3a']);
  g.fill();
  g.save();
  g.clip();
  bevel(g, R * 0.05, R, 0.55, 0.4, true);
  // Light passing through and glowing on the far side
  gloss(g, R * 0.5, R * 0.55, R * 0.5, R * 0.16, -0.75, 0.2);
  g.restore();
  wetLight(g, R, 1);
  gloss(g, R * 0.4, -R * 0.58, R * 0.2, R * 0.03, 0.55, 0.7);
  scatter(5, rnd, R * 0.7, R * 0.6, (x, y) => bubble(g, x, y, s * 0.007, [20, 6, 2], [236, 160, 84]));
}));

// ---------- ice ----------
function iceBlock(g, s, x, y, rot, w, h, rnd, tubular) {
  at(g, x, y, rot, () => {
    const J = [0, 0, 0, 0, 0, 0, 0, 0].map(() => (rnd() - 0.5) * w * 0.14);
    const path = () => {
      if (tubular) return roundRect(g, -w / 2, -h / 2, w, h, h * 0.26);
      // Cube with melted corners
      const P = [[-w / 2 + J[0], -h / 2 + J[1]], [w / 2 + J[2], -h / 2 + J[3]], [w / 2 + J[4], h / 2 + J[5]], [-w / 2 + J[6], h / 2 + J[7]]];
      g.beginPath();
      g.moveTo((P[3][0] + P[0][0]) / 2, (P[3][1] + P[0][1]) / 2);
      for (let i = 0; i < 4; i++) g.arcTo(P[i][0], P[i][1], P[(i + 1) % 4][0], P[(i + 1) % 4][1], w * 0.16);
      g.closePath();
    };
    path();
    castFill(g, s, 'rgba(176,192,200,0.55)', 1, 0.45);
    g.save();
    g.clip();
    g.globalAlpha = 0.6;
    g.fillStyle = lit(g, w * 0.7, rot, [222, 233, 239], 0.8, 0.22);
    g.fillRect(-w, -h, w * 2, h * 2);
    g.globalAlpha = 1;
    if (tubular) {
      // Hollow core running the length of the tube, bright line of the clear wall on each side
      g.fillStyle = lin(g, 0, -h * 0.26, 0, h * 0.26, [0, 'rgba(104,134,150,0.4)'], [0.35, 'rgba(214,228,236,0.5)'], [0.6, 'rgba(255,255,255,0.85)'], [1, 'rgba(180,202,214,0.3)']);
      g.fillRect(-w * 0.5, -h * 0.2, w, h * 0.4);
      gloss(g, 0, -h * 0.33, w * 0.5, h * 0.07, 0, 1);
      // Frost patches
      for (let i = 0; i < 6; i++) gloss(g, (rnd() - 0.5) * w * 0.8, (rnd() - 0.5) * h * 0.7, w * (0.08 + rnd() * 0.12), h * 0.14, rnd() * 3, 0.7);
    } else {
      // Clear walls bend the tray into dark wedges; the core is milky
      for (let i = 0; i < 4; i++) {
        const a = rnd() * TAU;
        g.beginPath();
        g.moveTo(Math.cos(a) * w * 0.7, Math.sin(a) * h * 0.7);
        g.lineTo(Math.cos(a + 0.5) * w * 0.7, Math.sin(a + 0.5) * h * 0.7);
        g.lineTo(Math.cos(a + 0.3) * w * 0.2, Math.sin(a + 0.3) * h * 0.2);
        g.fillStyle = i % 2 ? 'rgba(74,98,112,0.35)' : 'rgba(255,255,255,0.6)';
        g.fill();
      }
      gloss(g, 0, 0, w * 0.46, h * 0.38, 0.3, 1);
      gloss(g, w * 0.05, h * 0.05, w * 0.3, h * 0.26, 0, 0.8);
      for (let i = 0; i < 9; i++) {
        // Trapped air streaks around the core
        const a = rnd() * TAU, q = w * 0.12, r = w * (0.24 + rnd() * 0.12);
        g.strokeStyle = `rgba(255,255,255,${0.35 + rnd() * 0.4})`;
        g.lineWidth = s * 0.0025;
        g.beginPath();
        g.moveTo(Math.cos(a) * q, Math.sin(a) * q);
        g.lineTo(Math.cos(a + 0.15) * r, Math.sin(a + 0.15) * r);
        g.stroke();
      }
    }
    g.restore();
    path();
    g.strokeStyle = lit(g, w * 0.6, rot, [158, 176, 186], 1, 0.4);
    g.lineWidth = s * 0.0045;
    g.stroke();
  });
  gloss(g, x - w * 0.2, y - h * 0.24, w * 0.17, w * 0.045, rot, 1);
}

// Tube ice standing on end: a clear ring with a hole.
function iceRing(g, s, x, y, r) {
  ellipse(g, x, y, r, r * 0.95);
  castFill(g, s, rad(g, x, y, r * 0.3, x, y, r, [0, 'rgba(196,212,220,0.9)'], [0.35, 'rgba(248,252,253,0.95)'], [0.6, 'rgba(226,236,241,0.85)'], [0.85, 'rgba(142,164,176,0.75)'], [1, 'rgba(226,238,243,0.9)']), 1, 0.42);
  ellipse(g, x, y, r * 0.36, r * 0.33);
  g.fillStyle = lin(g, x - r * 0.3, y - r * 0.3, x + r * 0.3, y + r * 0.3, [0, '#4d6a79'], [1, '#a9c3cf']);
  g.fill();
  g.lineWidth = r * 0.07;
  g.strokeStyle = 'rgba(255,255,255,0.95)';
  g.beginPath();
  g.arc(x, y, r * 0.88, Math.PI * 1.02, Math.PI * 1.5);
  g.stroke();
  g.strokeStyle = 'rgba(84,124,144,0.5)';
  g.beginPath();
  g.arc(x, y, r * 0.92, 0, Math.PI * 0.55);
  g.stroke();
}

tray('ais', (ctx, s, o) => food(ctx, s, (g) => {
  const R = s * 0.31, rnd = o.rnd;
  // Meltwater
  puddle(g, R * 1.12, R * 1.04, rnd);
  g.fillStyle = 'rgba(196,212,220,0.3)';
  g.fill();
  bevel(g, s * 0.005, R, 0.4, 0.12, true);
  scatter(38, rnd, R, R * 0.9, (x, y, rot, i) => {
    const k = 0.85 + rnd() * 0.35;
    if (i % 3 === 0) iceRing(g, s, x, y, s * 0.066 * k);
    else if (i % 3 === 1) iceBlock(g, s, x, y, rot, s * 0.17 * k, s * 0.105 * k, rnd, true);
    else iceBlock(g, s, x, y, rot, s * 0.125 * k, s * 0.12 * k, rnd, false);
  }, 0.6);
  scatter(12, rnd, R, R * 0.9, (x, y) => gloss(g, x, y, s * 0.012, s * 0.005, -0.7, 1));
}, { blur: 0.03, dx: 0.012, dy: 0.018, a: 0.38 }));

tray('ais_kisar', (ctx, s, o) => food(ctx, s, (g) => {
  const R = s * 0.36, rnd = o.rnd;
  puddle(g, R * 0.92, R * 0.85, rnd, 0.06);
  g.fillStyle = '#c9d9e4';
  g.fill();
  const flakes = (n, rx, ry, base) => scatter(n, rnd, rx, ry, (x, y, rot, _i, edge) => {
    const r = s * (0.007 + rnd() * 0.017);
    at(g, x, y, rot, () => {
      g.beginPath();
      g.moveTo(-r, 0);
      g.lineTo(-r * 0.2, -r * (0.3 + rnd() * 0.4));
      g.lineTo(r, -r * 0.15);
      g.lineTo(r * 0.3, r * (0.3 + rnd() * 0.3));
      g.closePath();
    });
    const c = mix(base, [176, 200, 216], clamp(edge * 0.22 + ((x + y) / R) * 0.2 + rnd() * 0.2));
    g.save();
    g.shadowColor = 'rgba(70,104,132,0.42)';
    g.shadowBlur = s * 0.012;
    g.shadowOffsetX = s * 0.006;
    g.shadowOffsetY = s * 0.008;
    g.fillStyle = col(c);
    g.fill();
    g.restore();
  }, 0.55);
  flakes(1500, R, R * 0.93, [244, 249, 252]);
  // Loose lumps so the mound is not a smooth disc
  for (let i = 0; i < 9; i++) {
    const a = rnd() * TAU, d = R * 0.6 * Math.sqrt(rnd()), x = Math.cos(a) * d, y = Math.sin(a) * d;
    g.fillStyle = rad(g, x + s * 0.02, y + s * 0.03, 0, x + s * 0.02, y + s * 0.03, s * 0.09, [0, 'rgba(110,146,172,0.26)'], [1, 'rgba(90,135,168,0)']);
    g.fillRect(x - s * 0.1, y - s * 0.1, s * 0.24, s * 0.24);
    g.save();
    g.translate(x - s * 0.012, y - s * 0.016);
    flakes(46, s * 0.075, s * 0.065, [255, 255, 255]);
    g.restore();
  }
  dome(g, 0, 0, R, 0.3, 0.1);
  scatter(40, rnd, R * 0.85, R * 0.8, (x, y) => gloss(g, x, y, s * 0.006, s * 0.004, 0, 1));
}, { blur: 0.035, dx: 0.014, dy: 0.02, a: 0.38 }));

// ---------- fruit, roots, chillies ----------
tray('asam_boi', (ctx, s, o) => food(ctx, s, (g) => {
  const rnd = o.rnd;
  [[-0.15, -0.11, 0.155], [0.16, -0.06, 0.148], [-0.01, 0.17, 0.16]].forEach(([px, py, pr], n) => {
    const x = px * s, y = py * s, r = pr * s, c = vary([178, 78, 58], rnd, 0.1);
    blobPath(g, x, y, r, r * 0.9, rnd, 0.1, 15);
    castFill(g, s, rad(g, x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r * 1.05, [0, col(tone(c, 0.2))], [0.55, col(c)], [1, col(tone(c, -0.62))]), 2);
    g.save();
    g.clip();
    // Wrinkles run pole to pole and branch: dark valley, lit crest beside it.
    const ax = 0.5 + n * 1.1, ca = Math.cos(ax), sa = Math.sin(ax);
    const P = (u, v) => [x + (ca * u - sa * v) * r, y + (sa * u + ca * v) * r * 0.92];
    for (let i = 0; i < 60; i++) {
      const v0 = (rnd() - 0.5) * 1.9, u0 = -1.1 + rnd() * 1.6, len = 0.25 + rnd() * 0.65, tilt = (rnd() - 0.5) * 0.9;
      const pts = [];
      for (let k = 0; k <= 7; k++) {
        const u = u0 + (len * k) / 7;
        pts.push(P(u, v0 * Math.sqrt(Math.max(0.12, 1 - u * u * 0.8)) + tilt * (k / 7) + (rnd() - 0.5) * 0.09));
      }
      const w = r * (0.03 + rnd() * 0.055);
      for (const [d, style, lw] of [[w * 0.5, 'rgba(66,18,10,0.45)', w * 1.2], [-w * 0.55, 'rgba(240,178,150,0.3)', w * 0.8]]) {
        g.beginPath();
        pts.forEach((p, k) => (k ? g.lineTo(p[0] + d, p[1] + d) : g.moveTo(p[0] + d, p[1] + d)));
        g.lineJoin = g.lineCap = 'round';
        g.lineWidth = lw;
        g.strokeStyle = style;
        g.stroke();
      }
    }
    // Salt bloom: thick on the lit side
    gloss(g, x - r * 0.2, y - r * 0.22, r * 1.05, r * 0.85, -0.7, 0.45);
    scatter(420, rnd, r, r * 0.9, (dx, dy) => {
      const z = rnd() * rnd();
      ellipse(g, x + dx - r * 0.1, y + dy - r * 0.1, r * (0.012 + z * 0.045), r * (0.01 + z * 0.032), rnd() * 3);
      g.fillStyle = `rgba(250,240,232,${0.25 + rnd() * 0.55})`;
      g.fill();
    });
    gloss(g, x - r * 0.35, y - r * 0.4, r * 0.55, r * 0.42, -0.6, 0.28);
    g.restore();
  });
  // Loose salt
  scatter(46, rnd, s * 0.36, s * 0.34, (x, y) => {
    ellipse(g, x, y, s * 0.004, s * 0.003, rnd() * 3);
    g.fillStyle = 'rgba(255,250,244,0.85)';
    g.fill();
  });
}));

function chilliPod(g, s, x, y, rot, len, c, rnd) {
  const p = arcPts(x, y, rot, len, (rnd() - 0.5) * 0.34), w = s * (0.02 + rnd() * 0.006);
  const [hx, hy] = [p[0], p[1]], a = Math.atan2(p[3] - p[1], p[2] - p[0]);
  strand(g, hx, hy, hx - Math.cos(a + 0.25) * len * 0.3, hy - Math.sin(a + 0.25) * len * 0.3, 0.14, s * 0.0085, vary([108, 140, 58], rnd, 0.1), 0.35);
  tube(g, s, p, (t) => w * Math.pow(Math.min(1, t * 9), 0.5) * Math.pow(1 - t, 0.42) + s * 0.0015, c, { hi: 0.24, lo: 0.5, steps: 7, cast: 0.9 });
  ellipse(g, hx + Math.cos(a) * w * 0.25, hy + Math.sin(a) * w * 0.25, w * 0.5, w * 0.98, a);
  g.fillStyle = lit(g, w, 0, [100, 134, 54], 0.3, 0.3);
  g.fill();
  // One long wet-looking glint on the lit side
  g.lineCap = 'round';
  for (const [lw, al] of [[0.42, 0.22], [0.17, 0.85]]) {
    g.beginPath();
    for (let i = 0; i <= 8; i++) {
      const [q, r] = along(p, 0.16 + i * 0.045);
      g.lineTo(q - w * 0.32, r - w * 0.42);
    }
    g.strokeStyle = `rgba(255,255,255,${al})`;
    g.lineWidth = w * lw;
    g.stroke();
  }
}

tray('cili_padi', (ctx, s, o) => food(ctx, s, (g) => {
  const rnd = o.rnd, R = s * 0.23;
  const red = [188, 28, 22], green = [74, 122, 40], amber = [214, 100, 30];
  scatter(17, rnd, R, R * 0.95, (x, y, rot, i) => {
    const c = i % 7 === 3 ? amber : i % 5 < 3 ? red : green;
    chilliPod(g, s, x, y, rot, s * (0.21 + rnd() * 0.08), vary(c, rnd, 0.1), rnd);
  }, 0.6);
  scatter(8, rnd, s * 0.28, s * 0.27, (x, y, rot, i) => chilliRing(g, s, x, y, s * 0.021, rot, vary(i % 3 ? red : green, rnd, 0.08), rnd), 0.35);
  scatter(14, rnd, s * 0.32, s * 0.3, (x, y, rot) => {
    ellipse(g, x, y, s * 0.007, s * 0.0055, rot);
    castFill(g, s, '#ead7a2', 0.3);
  }, 0.35);
}, { blur: 0.02, dx: 0.008, dy: 0.013, a: 0.42 }));

tray('cili_giling', (ctx, s, o) => food(ctx, s, (g) => {
  const R = s * 0.36, rnd = o.rnd;
  puddle(g, R * 0.95, R * 0.87, rnd, 0.04);
  g.fillStyle = 'rgba(196,52,30,0.7)';
  g.fill();
  blobPath(g, 0, 0, R * 0.97, R * 0.88, rnd, 0.06, 26);
  g.fillStyle = rad(g, -R * 0.2, -R * 0.2, 0, 0, 0, R, [0, '#d8402a'], [0.7, '#c02c1c'], [1, '#972015']);
  g.fill();
  g.save();
  g.clip();
  // Wet pulp: lumps of skin and flesh
  scatter(800, rnd, R, R * 0.92, (x, y) => {
    const c = mix([176, 26, 18], [232, 92, 52], rnd());
    const r = s * (0.006 + rnd() * 0.015), rot = rnd() * TAU;
    at(g, x, y, rot, () => {
      blobPath(g, 0, 0, r, r * 0.66, rnd, 0.3, 6);
      castFill(g, s, lit(g, r, rot, c, 0.2, 0.28), 0.4, 0.35);
    });
  }, 0.5);
  scatter(85, rnd, R * 0.9, R * 0.82, (x, y, rot) => {
    ellipse(g, x, y, s * 0.0095, s * 0.0075, rot);
    castFill(g, s, lit(g, s * 0.009, 0, vary([240, 212, 142], rnd, 0.08), 0.35, 0.25), 0.35);
  });
  g.restore();
  dome(g, 0, 0, R, 0.1, 0.24);
  scatter(26, rnd, R * 0.8, R * 0.72, (x, y) => gloss(g, x - s * 0.02, y - s * 0.02, s * (0.01 + rnd() * 0.016), s * 0.007, -0.6, 0.75));
}));

tray('halia', (ctx, s, o) => food(ctx, s, (g) => {
  const rnd = o.rnd, skin = [198, 160, 104];
  // Root: a main limb with knobs
  const limbs = [
    [[-0.06, -0.2, 0.02, -0.32, 0.03, -0.38], 0.052],
    [[0.08, -0.21, 0.2, -0.1, 0.29, 0.0], 0.062],
    [[-0.34, -0.12, -0.02, -0.27, 0.32, -0.19], 0.085],
    [[-0.22, -0.16, -0.27, -0.04, -0.33, 0.05], 0.058],
  ];
  for (const [q, w] of limbs) {
    const p = q.map((v) => v * s);
    const wob = rnd() * 6;
    const wf = (t) => w * s * Math.pow(Math.sin(Math.PI * clamp(t)), 0.42) * (1 + Math.sin(t * 9 + wob) * 0.13);
    tube(g, s, p, wf, skin, { hi: 0.32, lo: 0.42, steps: 10, cast: 1.4 });
    // Growth rings and scuffed skin
    for (let i = 1; i < 8; i++) {
      const t = i / 8 + (rnd() - 0.5) * 0.08, [x, y, nx, ny] = along(p, t), h = wf(t) * 0.94, f = 0.4 + rnd() * 0.6;
      for (const [d, c] of [[0, `rgba(92,58,24,${0.42 * f})`], [s * 0.004, `rgba(255,234,190,${0.3 * f})`]]) {
        g.strokeStyle = c;
        g.lineWidth = s * 0.0035;
        g.beginPath();
        g.moveTo(x + nx * h + d, y + ny * h);
        g.quadraticCurveTo(x + ny * h * 0.35 + d, y - nx * h * 0.35, x - nx * h + d, y - ny * h);
        g.stroke();
      }
    }
    for (let i = 0; i < 60; i++) {
      const [x, y, nx, ny] = along(p, rnd()), h = (rnd() - 0.5) * w * s * 1.3;
      ellipse(g, x + nx * h, y + ny * h, s * (0.002 + rnd() * 0.004), s * 0.002, rnd() * 3);
      g.fillStyle = rnd() > 0.5 ? 'rgba(104,68,30,0.35)' : 'rgba(255,240,206,0.35)';
      g.fill();
    }
  }
  // Slices
  [[-0.22, 0.2, 0.5], [0.24, 0.17, -0.3], [-0.06, 0.26, 1.2], [0.12, 0.28, 0.2], [0.02, 0.14, 2.2]].forEach(([px, py, rot]) => {
    at(g, px * s, py * s, rot, () => {
      const rx = s * (0.105 + rnd() * 0.02), ry = rx * (0.72 + rnd() * 0.12), c = vary([234, 206, 112], rnd, 0.05);
      blobPath(g, 0, 0, rx, ry, rnd, 0.09, 13);
      castFill(g, s, col([176, 134, 78]), 1.2);
      blobPath(g, 0, 0, rx * 0.93, ry * 0.92, rnd, 0.06, 13);
      g.fillStyle = rad(g, -rx * 0.2, -ry * 0.2, 0, 0, 0, rx, [0, col(tone(c, 0.25))], [0.65, col(c)], [1, col(tone(c, -0.1))]);
      g.fill();
      g.save();
      g.clip();
      // Fibres: dots in the core, short radial threads outside, the darker ring between them
      ellipse(g, 0, 0, rx * 0.66, ry * 0.64);
      g.strokeStyle = 'rgba(172,126,40,0.55)';
      g.lineWidth = s * 0.004;
      g.stroke();
      for (let i = 0; i < 70; i++) {
        const a = rnd() * TAU, d = 0.72 + rnd() * 0.2, e = d + 0.1;
        g.strokeStyle = rnd() > 0.5 ? 'rgba(168,122,42,0.35)' : 'rgba(255,248,206,0.55)';
        g.lineWidth = s * 0.0022;
        g.beginPath();
        g.moveTo(Math.cos(a) * rx * d, Math.sin(a) * ry * d);
        g.lineTo(Math.cos(a) * rx * e, Math.sin(a) * ry * e);
        g.stroke();
        const k = Math.sqrt(rnd()) * 0.6;
        ellipse(g, Math.cos(a * 3) * rx * k, Math.sin(a * 3) * ry * k, s * 0.0026, s * 0.002, a);
        g.fillStyle = rnd() > 0.4 ? 'rgba(178,130,44,0.45)' : 'rgba(255,250,214,0.7)';
        g.fill();
      }
      g.restore();
      gloss(g, 0, 0, rx * 0.4, ry * 0.16, -0.6 - rot, 0.45);
    });
  });
}));

tray('bunga_kantan', (ctx, s, o) => food(ctx, s, (g) => {
  const rnd = o.rnd;
  // Shredded petals: pink at one end, white at the other
  scatter(120, rnd, s * 0.36, s * 0.3, (x, y, rot) => {
    const len = s * (0.06 + rnd() * 0.07), p = arcPts(x, y + s * 0.08, rot, len, (rnd() - 0.5) * 0.7);
    const c = vary([216, 82, 122], rnd, 0.12), w = s * (0.007 + rnd() * 0.006);
    g.lineCap = 'round';
    const line = (d, style) => {
      g.beginPath();
      g.moveTo(p[0] + d, p[1] + d);
      g.quadraticCurveTo(p[2] + d, p[3] + d, p[4] + d, p[5] + d);
      g.strokeStyle = style;
      g.stroke();
    };
    g.lineWidth = w * 1.2;
    line(w * 0.4, 'rgba(80,15,40,0.35)');
    g.lineWidth = w;
    line(0, lin(g, p[0], p[1], p[4], p[5], [0, col(c)], [0.55, col(mix(c, [255, 236, 236], 0.6))], [1, '#fbf1ea']));
    g.lineWidth = w * 0.25;
    line(-w * 0.2, 'rgba(255,255,255,0.45)');
  }, 0.5);
  // Pointed bud: waxy bracts overlap from the tip back to the stem
  at(g, -s * 0.03, -s * 0.1, -0.42, () => {
    const L = s * 0.52, W = s * 0.125, turn = -0.42;
    tube(g, s, [-L * 0.62, W * 0.05, -L * 0.5, 0, -L * 0.3, 0], () => W * 0.3, [168, 178, 104], { cast: 1.5 });
    const bract = (x, y, r, len, wid, c) => at(g, x, y, r, () => {
      const path = () => {
        g.beginPath();
        g.moveTo(0, -wid * 0.35);
        g.bezierCurveTo(len * 0.2, -wid * 1.25, len * 0.62, -wid * 0.95, len, 0);
        g.bezierCurveTo(len * 0.62, wid * 0.95, len * 0.2, wid * 1.25, 0, wid * 0.35);
        g.closePath();
      };
      path();
      castFill(g, s, lin(g, 0, 0, len, 0, [0, col(mix(c, [250, 222, 214], 0.65))], [0.45, col(c)], [1, col(tone(c, -0.14))]), 1.1, 0.42);
      g.save();
      g.clip();
      for (let i = 0; i < 16; i++) {
        const v = (rnd() - 0.5) * 2;
        g.strokeStyle = rnd() > 0.5 ? 'rgba(255,232,236,0.28)' : 'rgba(140,16,62,0.2)';
        g.lineWidth = s * 0.0022;
        g.beginPath();
        g.moveTo(0, v * wid * 0.35);
        g.quadraticCurveTo(len * 0.35, v * wid * 1.15, len, 0);
        g.stroke();
      }
      g.globalCompositeOperation = 'soft-light';
      g.fillStyle = lit(g, wid * 1.1, r + turn, [128, 128, 128], 0.75, 0.65);
      g.fillRect(0, -wid * 1.5, len, wid * 3);
      g.restore();
      path();
      g.lineWidth = s * 0.004;
      g.strokeStyle = 'rgba(255,226,230,0.6)';
      g.stroke();
      gloss(g, len * 0.45, -wid * 0.45, len * 0.24, wid * 0.13, 0.08, 0.5);
    });
    const pink = [212, 62, 108];
    // Rows run from the tip to the base; each row sits on the one before
    [[0.06, 0.44, 0.42, 1], [-0.08, 0.47, 0.62, 3], [-0.22, 0.48, 0.74, 2], [-0.34, 0.46, 0.7, 3], [-0.43, 0.36, 0.62, 2]].forEach(([x, len, wid, n], row) => {
      for (let i = 0; i < n; i++) {
        const k = n === 1 ? 0 : (i / (n - 1)) * 2 - 1, side = n === 3 ? [-1, 1, 0][i] : k * 0.6;
        bract(L * x, side * W * 0.42, side * 0.15, L * len, W * wid, vary(mix(pink, [226, 104, 134], row * 0.12), rnd, 0.06));
      }
    });
  });
}));

tray('bendi', (ctx, s, o) => food(ctx, s, (g) => {
  const rnd = o.rnd;
  const pod = (x, y, rot, len) => {
    const c = vary([112, 146, 62], rnd, 0.1), w = s * 0.043, p = arcPts(x, y, rot, len, (rnd() - 0.5) * 0.2);
    const a = Math.atan2(p[3] - p[1], p[2] - p[0]);
    strand(g, p[0], p[1], p[0] - Math.cos(a) * s * 0.05, p[1] - Math.sin(a) * s * 0.05, 0.1, s * 0.022, [150, 172, 96], 0.3);
    const wf = (t) => w * Math.pow(Math.min(1, t * 7), 0.4) * Math.pow(1 - t, 0.6) * (1.12 - t * 0.1) + s * 0.001;
    tube(g, s, p, wf, c, { hi: 0.18, lo: 0.42, steps: 7, cast: 1.2 });
    // Ridges, each a dark groove with a pale crest
    for (const k of [-0.62, -0.1, 0.45]) {
      for (const [d, style, lw] of [[s * 0.004, 'rgba(38,62,14,0.55)', 0.006], [0, 'rgba(222,238,164,0.6)', 0.0045]]) {
        g.beginPath();
        for (let i = 2; i <= 24; i++) {
          const t = i / 25, [q, r, nx, ny] = along(p, t);
          g.lineTo(q + nx * wf(t) * k + d, r + ny * wf(t) * k + d);
        }
        g.lineWidth = s * lw;
        g.strokeStyle = style;
        g.stroke();
      }
    }
    // Cap
    ellipse(g, p[0] + Math.cos(a) * s * 0.012, p[1] + Math.sin(a) * s * 0.012, s * 0.016, w * 0.98, a);
    g.fillStyle = lit(g, w, a, [142, 168, 86], 0.3, 0.35);
    g.fill();
    // Fine fuzz
    for (let i = 0; i < 26; i++) {
      const t = 0.1 + rnd() * 0.75, [q, r, nx, ny] = along(p, t), k = (rnd() - 0.5) * 1.5 * wf(t);
      ellipse(g, q + nx * k, r + ny * k, s * 0.002, s * 0.0015);
      g.fillStyle = 'rgba(240,250,206,0.5)';
      g.fill();
    }
  };
  [[-0.1, -0.24, 0.25, 0.42], [0.12, -0.13, 0.05, 0.44], [-0.14, -0.05, -0.2, 0.42], [0.1, 0.03, 0.42, 0.4], [-0.16, 0.12, 0.12, 0.36]].forEach(([x, y, r, l]) => pod(x * s, y * s, r, l * s));
  // Cut rounds: five-sided star with seeds
  [[0.27, 0.2, 0.066], [0.12, 0.25, 0.06], [-0.03, 0.29, 0.064], [-0.2, 0.28, 0.058], [0.24, 0.07, 0.056]].forEach(([px, py, pr]) => {
    const rot = rnd() * TAU, r = pr * s;
    const star = (k, dip) => {
      g.beginPath();
      for (let i = 0; i <= 10; i++) {
        const a = (i / 10) * TAU, q = r * k * (i % 2 ? dip : 1);
        const b = a - TAU / 20, m = r * k * (1 + dip) * 0.52;
        if (!i) g.moveTo(Math.cos(a) * q, Math.sin(a) * q);
        else g.quadraticCurveTo(Math.cos(b) * m, Math.sin(b) * m, Math.cos(a) * q, Math.sin(a) * q);
      }
      g.closePath();
    };
    at(g, px * s, py * s, rot, () => {
      star(1, 0.86);
      castFill(g, s, lit(g, r, rot, [98, 134, 50], 0.25, 0.35), 1.2);
      star(0.88, 0.87);
      g.fillStyle = '#d3e0a0';
      g.fill();
      for (let i = 0; i < 5; i++) {
        at(g, 0, 0, (i / 5) * TAU, () => {
          // Seed chamber with its seed
          blobPath(g, r * 0.47, 0, r * 0.27, r * 0.19, rnd, 0.08, 8);
          g.fillStyle = '#8ea65a';
          g.fill();
          ellipse(g, r * 0.48, 0, r * 0.17, r * 0.14);
          g.fillStyle = rad(g, r * 0.45, -r * 0.04, 0, r * 0.48, 0, r * 0.18, [0, '#fffdf0'], [1, '#d9d6b4']);
          g.fill();
        });
      }
      ellipse(g, 0, 0, r * 0.13, r * 0.13);
      g.fillStyle = '#eef3cf';
      g.fill();
    });
    gloss(g, px * s - r * 0.3, py * s - r * 0.35, r * 0.4, r * 0.13, -0.6, 0.6);
  });
}, { blur: 0.022, dx: 0.009, dy: 0.014, a: 0.42 }));

// ---------- meat ----------
// Raw patty: coarse mince pressed into a disc.
function patty(g, s, rnd, tones, fat, nFat, depth) {
  const R = s * 0.36;
  blobPath(g, 0, 0, R, R * 0.97, rnd, 0.035, 18);
  g.fillStyle = col(tone(tones[0], -0.3 * depth));
  g.fill();
  g.save();
  g.clip();
  scatter(900, rnd, R, R * 0.97, (x, y) => {
    const c = vary(mix(tones[0], tones[1], rnd()), rnd, 0.09 * depth), r = s * (0.008 + rnd() * 0.018), rot = rnd() * TAU;
    at(g, x, y, rot, () => {
      blobPath(g, 0, 0, r * 1.3, r * 0.75, rnd, 0.35, 8);
      castFill(g, s, lit(g, r, rot, c, 0.12 * depth, 0.2 * depth), 0.5, 0.34 * depth);
    });
  }, 0.5);
  scatter(nFat, rnd, R * 0.95, R * 0.92, (x, y, rot) => {
    blobPath(g, x, y, s * (0.005 + rnd() * 0.013), s * (0.004 + rnd() * 0.006), rnd, 0.35, 7, rot);
    g.fillStyle = col(vary(fat, rnd, 0.05), 0.6 + rnd() * 0.35);
    g.fill();
  });
  texture(g, -R, -R, R * 2, R * 2, noiseTex(256, 72, 22, 18, 1.5), 0.4, 'soft-light');
  texture(g, -R, -R, R * 2, R * 2, noiseTex(256, 73, 5, 5, 1.5), 0.25, 'soft-light');
  g.restore();
  // Flat top, rolled edge
  blobPath(g, 0, 0, R * 0.985, R * 0.955, rnd, 0.015, 18);
  g.save();
  g.clip();
  bevel(g, R * 0.12, R, 0.16, 0.26);
  bevel(g, R * 0.05, R, 0.16, 0.22);
  g.restore();
  dome(g, 0, 0, R, 0.08, 0.16);
}

tray('ayam_burger', (ctx, s, o) => food(ctx, s, (g) => {
  patty(g, s, o.rnd, [[226, 168, 152], [238, 194, 174]], [250, 236, 220], 90, 0.45);
  scatter(22, o.rnd, s * 0.32, s * 0.31, (x, y, rot) => {
    ellipse(g, x, y, s * 0.004, s * 0.003, rot);
    g.fillStyle = 'rgba(92,64,44,0.5)';
    g.fill();
  });
}));

tray('daging_burger', (ctx, s, o) => food(ctx, s, (g) => {
  patty(g, s, o.rnd, [[126, 34, 32], [166, 58, 50]], [236, 212, 200], 130, 0.85);
  for (let i = 0; i < 9; i++) gloss(g, (o.rnd() - 0.6) * s * 0.5, (o.rnd() - 0.6) * s * 0.5, s * 0.022, s * 0.009, -0.6, 0.3);
}));

tray('daging_cincang', (ctx, s, o) => food(ctx, s, (g) => {
  const R = s * 0.35, rnd = o.rnd;
  puddle(g, R * 0.98, R * 0.88, rnd);
  g.fillStyle = rad(g, 0, 0, R * 0.4, 0, 0, R * 1.08, [0, 'rgba(110,56,14,0.95)'], [0.85, 'rgba(176,106,24,0.85)'], [1, 'rgba(206,144,44,0.5)']);
  g.fill();
  bevel(g, s * 0.006, R, 0.5, 0.2, true);
  for (let pass = 0; pass < 2; pass++) {
    scatter(330, rnd, R * 0.98, R * 0.88, (x, y, _r, _i, edge) => {
      const c = vary(mix([126, 74, 40], [176, 118, 62], rnd()), rnd, 0.12);
      crumb(g, s, x, y, s * (0.009 + rnd() * rnd() * 0.026), tone(c, -0.2 + pass * 0.2 - edge * 0.06), rnd, 0.78, 8);
    }, 0.6);
    scatter(20, rnd, R * 0.88, R * 0.78, (x, y, rot) => {
      strand(g, x, y, x + Math.cos(rot) * s * 0.034, y + Math.sin(rot) * s * 0.034, 0.4, s * 0.012, vary([232, 200, 128], rnd, 0.08), 0.45);
    });
    scatter(9, rnd, R * 0.85, R * 0.75, (x, y, rot) => {
      ellipse(g, x, y, s * 0.011, s * 0.006, rot);
      g.fillStyle = rnd() > 0.4 ? '#5f7a30' : '#a83820';
      g.fill();
    });
  }
  dome(g, 0, 0, R, 0.12, 0.28);
  scatter(20, rnd, R * 0.85, R * 0.75, (x, y) => gloss(g, x - s * 0.015, y - s * 0.015, s * 0.014, s * 0.007, -0.6, 0.6));
}));

tray('ayam_mentah', (ctx, s, o) => food(ctx, s, (g) => {
  const rnd = o.rnd;
  const skin = [238, 202, 170], flesh = [214, 122, 112];
  const pimples = (path, x, y, rx, ry) => {
    path();
    g.save();
    g.clip();
    // Skin folds and pores
    texture(g, x - rx, y - ry, rx * 2, ry * 2, noiseTex(256, 71, 40, 26, 1.4), 0.35, 'soft-light');
    scatter(130, rnd, rx, ry, (dx, dy) => {
      const r = s * (0.0025 + rnd() * 0.003);
      ellipse(g, x + dx + r * 0.5, y + dy + r * 0.5, r, r);
      g.fillStyle = 'rgba(156,96,62,0.28)';
      g.fill();
      ellipse(g, x + dx, y + dy, r, r);
      g.fillStyle = 'rgba(255,244,220,0.55)';
      g.fill();
    });
    g.restore();
  };
  // Thigh: skin on top, pink meat showing along the cut side
  const tx = -s * 0.1, ty = -s * 0.1;
  const seedPath = (x, y, rx, ry, rot, wob) => {
    const k = Array.from({ length: 13 }, () => rnd());
    return () => {
      let i = 0;
      blobPath(g, x, y, rx, ry, () => k[i++ % 13], wob, 13, rot);
    };
  };
  const meat = seedPath(tx + s * 0.015, ty + s * 0.02, s * 0.285, s * 0.215, 0.2, 0.08);
  meat();
  castFill(g, s, rad(g, tx - s * 0.1, ty - s * 0.1, 0, tx, ty, s * 0.3, [0, col(tone(flesh, 0.2))], [0.7, col(flesh)], [1, col(tone(flesh, -0.3))]), 2);
  g.save();
  g.clip();
  for (let i = 0; i < 70; i++) {
    // Muscle grain and fat threads
    const y = ty + (rnd() - 0.3) * s * 0.4, x = tx + (rnd() - 0.5) * s * 0.5;
    g.strokeStyle = rnd() > 0.5 ? 'rgba(255,222,208,0.4)' : 'rgba(160,56,54,0.25)';
    g.lineWidth = s * 0.004;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + s * 0.05, y + s * 0.02, x + s * 0.1, y - s * 0.01);
    g.stroke();
  }
  g.restore();
  const flap = seedPath(tx - s * 0.02, ty - s * 0.03, s * 0.25, s * 0.165, 0.1, 0.13);
  flap();
  castFill(g, s, rad(g, tx - s * 0.12, ty - s * 0.12, 0, tx, ty, s * 0.27, [0, col(tone(skin, 0.4))], [0.6, col(skin)], [1, col(tone(mix(skin, flesh, 0.4), -0.1))]), 0.8, 0.4);
  flap();
  g.save();
  g.clip();
  // Meat showing pink through thin skin, yellow fat, then loose folds
  [[-0.16, 0.05, 0.1, [214, 116, 108]], [0.1, -0.06, 0.11, [214, 116, 108]], [-0.02, -0.12, 0.08, [238, 196, 116]], [0.02, 0.07, 0.1, [238, 196, 116]], [-0.2, -0.06, 0.07, [222, 140, 126]]].forEach(([x, y, r, c]) => {
    g.fillStyle = rad(g, tx + x * s, ty + y * s, 0, tx + x * s, ty + y * s, r * s, [0, col(c, 0.55)], [1, col(c, 0)]);
    g.fillRect(-s, -s, s * 2, s * 2);
  });
  g.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const y = ty + (i / 8 - 0.5) * s * 0.26, x0 = tx - s * (0.22 - rnd() * 0.12), x1 = x0 + s * (0.1 + rnd() * 0.18), b = (rnd() - 0.5) * s * 0.16;
    for (const [d, w, c] of [[0.004, 0.026, 'rgba(176,96,76,0.07)'], [0.003, 0.015, 'rgba(168,88,68,0.09)'], [0.002, 0.006, 'rgba(150,74,58,0.12)'], [-0.012, 0.014, 'rgba(255,246,228,0.14)']]) {
      g.beginPath();
      g.moveTo(x0, y + d * s);
      g.quadraticCurveTo((x0 + x1) / 2, y + b + d * s, x1, y + d * s);
      g.lineWidth = s * w;
      g.strokeStyle = c;
      g.stroke();
    }
  }
  g.restore();
  pimples(flap, tx - s * 0.02, ty - s * 0.03, s * 0.25, s * 0.17);
  // Drumstick across the front
  const p = [-0.2, 0.22, 0.06, 0.2, 0.37, 0.03].map((v) => v * s);
  const wf = (t) => s * (t < 0.62 ? 0.118 * Math.pow(Math.sin(Math.PI * clamp((t + 0.02) / 1.05)), 0.55) : lerp(0.108, 0.036, Math.pow((t - 0.62) / 0.38, 0.7)));
  // Bone knuckle
  const [bx, by] = along(p, 1);
  for (const [dx, dy] of [[0.012, -0.022], [0.026, 0.014]]) {
    ellipse(g, bx + dx * s, by + dy * s, s * 0.034, s * 0.03);
    castFill(g, s, rad(g, bx + dx * s - s * 0.01, by + dy * s - s * 0.012, 0, bx + dx * s, by + dy * s, s * 0.036, [0, '#fdf3e6'], [0.7, '#ecd2c0'], [1, '#c99a8a']), 1);
  }
  tube(g, s, p, wf, skin, { hi: 0.38, lo: 0.32, steps: 12, cast: 1.8, colour: (k) => col(tone(mix(flesh, skin, clamp((k + 0.32) * 2.2)), k * 0.8)) });
  g.save();
  g.beginPath();
  for (let i = 0; i <= 24; i++) {
    const [x, y, nx, ny] = along(p, i / 24);
    g.lineTo(x + nx * wf(i / 24) * 0.92, y + ny * wf(i / 24) * 0.92);
  }
  for (let i = 24; i >= 0; i--) {
    const [x, y, nx, ny] = along(p, i / 24);
    g.lineTo(x - nx * wf(i / 24) * 0.92, y - ny * wf(i / 24) * 0.92);
  }
  g.clip();
  // Pink meat where the skin pulls back at the ankle
  g.fillStyle = rad(g, bx, by, 0, bx, by, s * 0.13, [0, 'rgba(206,92,88,0.75)'], [0.6, 'rgba(214,120,108,0.45)'], [1, 'rgba(214,120,108,0)']);
  g.fillRect(-s, -s, s * 2, s * 2);
  pimples(() => ellipse(g, -s * 0.03, s * 0.17, s * 0.22, s * 0.12, -0.2), -s * 0.03, s * 0.17, s * 0.2, s * 0.11);
  g.restore();
  // Moist sheen
  [[-0.24, -0.2, 0.07, 0.02], [-0.1, -0.23, 0.045, 0.014], [-0.1, 0.13, 0.085, 0.018], [0.09, 0.09, 0.05, 0.012], [0.06, -0.12, 0.03, 0.01], [0.13, 0.0, 0.025, 0.008]].forEach(([x, y, a, b]) => gloss(g, x * s, y * s, a * s, b * s, -0.35, 0.8));
}));

tray('belacan', (ctx, s, o) => food(ctx, s, (g) => {
  const rnd = o.rnd, c = [108, 70, 70];
  // Rough stack of offsets gives the block its thickness on the shaded side.
  const slab = (x, y, w, h, rot, cutRight) => {
    const jag = Array.from({ length: 12 }, () => rnd());
    const path = () => {
      const r = s * 0.018;
      g.beginPath();
      g.moveTo(-w / 2 + r, -h / 2);
      g.lineTo(w / 2, -h / 2 + (cutRight ? jag[0] * s * 0.01 : 0));
      for (let i = 1; i < 12; i++) g.lineTo(w / 2 + (cutRight ? (jag[i] - 0.5) * s * 0.035 : (jag[i] - 0.5) * s * 0.006), -h / 2 + (h * i) / 12);
      g.lineTo(w / 2 - r, h / 2);
      g.lineTo(-w / 2 + r, h / 2);
      g.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
      g.lineTo(-w / 2, -h / 2 + r);
      g.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
      g.closePath();
    };
    const N = 8;
    for (let i = N; i >= 0; i--) {
      const d = (i / N) * s * 0.035;
      at(g, x + d * 0.8, y + d, rot, () => {
        path();
        const f = col(i ? tone(c, -0.5 + (N - i) * 0.02) : c);
        if (i === N) castFill(g, s, f, 2.2);
        else {
          g.fillStyle = i ? f : lit(g, w * 0.6, rot, c, 0.16, 0.16);
          g.fill();
        }
      });
    }
    at(g, x, y, rot, () => {
      path();
      g.save();
      g.clip();
      texture(g, -w, -h, w * 2, h * 2, noiseTex(256, 81, 26, 20, 1.5), 0.3, 'soft-light');
      // Dense paste: ground shrimp specks, tiny pits
      scatter(420, rnd, w * 0.72, h * 0.72, (px, py, q) => {
        const k = rnd();
        ellipse(g, px, py, s * (0.002 + rnd() * 0.004), s * (0.0015 + rnd() * 0.002), q);
        g.fillStyle = k > 0.62 ? 'rgba(204,150,142,0.42)' : k > 0.14 ? 'rgba(46,20,26,0.4)' : 'rgba(236,196,176,0.55)';
        g.fill();
      }, 0.5);
      if (cutRight) {
        // Fresh, crumbly cut: lighter and rougher
        for (let i = 0; i < 90; i++) {
          const px = w / 2 - rnd() * rnd() * w * 0.24, py = (rnd() - 0.5) * h;
          crumb(g, s, px, py, s * (0.006 + rnd() * 0.012), vary([146, 92, 90], rnd, 0.16), rnd, 0.75, 6);
        }
      }
      bevel(g, s * 0.012, w * 0.5, 0.3, 0.3);
      g.restore();
    });
  };
  slab(-s * 0.08, -s * 0.03, s * 0.44, s * 0.42, -0.14, true);
  slab(s * 0.245, s * 0.05, s * 0.09, s * 0.36, 0.1, true);
  scatter(46, rnd, s * 0.12, s * 0.2, (x, y) => crumb(g, s, x + s * 0.22, y + s * 0.15, s * (0.004 + rnd() * 0.013), vary([138, 84, 84], rnd, 0.16), rnd, 0.75, 6), 0.8);
}));

// ---------- jelly, chocolate, sugar ----------
tray('cendol_hijau', (ctx, s, o) => food(ctx, s, (g) => {
  const R = s * 0.34, rnd = o.rnd;
  puddle(g, R * 0.85, R * 0.78, rnd);
  g.fillStyle = '#29520f';
  g.fill();
  for (let pass = 0; pass < 2; pass++) {
    scatter(64, rnd, R * 0.9, R * 0.82, (x, y, rot, _i, edge) => {
      const len = s * (0.11 + rnd() * 0.12), w = s * (0.016 + rnd() * 0.004), p = arcPts(x, y, rot, len, (rnd() - 0.5) * 0.9);
      p.push((rnd() - 0.5) * len * 0.32);
      const c = vary(tone([112, 172, 62], -0.2 + pass * 0.18 - edge * 0.05), rnd, 0.1);
      // One blunt end, one drawn-out tail, like dough pushed through a sieve
      tube(g, s, p, (t) => w * Math.pow(Math.min(1, t * 6), 0.5) * Math.pow(1 - t, 0.22), c, { hi: 0.34, lo: 0.36, steps: 7, cast: 0.8 });
      const [q, r] = along(p, 0.3), [q2, r2] = along(p, 0.42);
      gloss(g, (q + q2) / 2 - w * 0.35, (r + r2) / 2 - w * 0.45, len * 0.13, w * 0.24, Math.atan2(r2 - r, q2 - q), 0.95);
    }, 0.62);
  }
  dome(g, 0, 0, R, 0.08, 0.24);
}));

tray('cincau', (ctx, s, o) => food(ctx, s, (g) => {
  const rnd = o.rnd, R = s * 0.27;
  scatter(20, rnd, R, R * 0.94, (x, y) => {
    const rot = rnd() * 1.5, a = s * (0.118 + rnd() * 0.018), b = a * (0.9 + rnd() * 0.15), h = s * 0.03;
    // Wall on the shaded side, then the top face
    for (let k = 6; k >= 0; k--) {
      at(g, x + (h * k) / 6, y + (h * k * 1.1) / 6, rot, () => {
        roundRect(g, -a / 2, -b / 2, a, b, s * 0.009);
        if (k === 6) return castFill(g, s, '#050404', 1.5, 0.55);
        g.fillStyle = k ? col([15 + (6 - k) * 2, 12 + (6 - k) * 2, 11 + (6 - k) * 2]) : lit(g, a * 0.75, rot, vary([41, 31, 26], rnd, 0.04), 0.14, 0.45);
        g.fill();
        if (k) return;
        g.clip();
        // Jelly face is slightly dished: a broken, wavy reflection of the light, not a flat sheen
        const q = -Math.PI * 0.75 - rot;
        at(g, Math.cos(q) * a * 0.24, Math.sin(q) * a * 0.24, -0.75 - rot, () => {
          blobPath(g, 0, 0, a * 0.34, a * 0.12, rnd, 0.35, 9);
          g.fillStyle = lin(g, 0, -a * 0.12, 0, a * 0.12, [0, 'rgba(236,244,248,0.85)'], [1, 'rgba(170,186,196,0.12)']);
          g.fill();
          blobPath(g, a * 0.05, a * 0.2, a * 0.2, a * 0.035, rnd, 0.35, 8);
          g.fillStyle = 'rgba(214,226,232,0.3)';
          g.fill();
        });
        // Light leaking out of the far corner
        gloss(g, -Math.cos(q) * a * 0.5, -Math.sin(q) * a * 0.5, a * 0.4, a * 0.16, 0.8 - rot, 0.1);
        roundRect(g, -a / 2, -b / 2, a, b, s * 0.009);
        g.lineWidth = s * 0.006;
        g.strokeStyle = lit(g, a * 0.6, rot, [70, 66, 66], 0.55, 0.7);
        g.stroke();
      });
    }
  }, 0.62);
}));

tray('coklat', (ctx, s, o) => food(ctx, s, (g) => {
  const R = s * 0.33, rnd = o.rnd;
  puddle(g, R * 0.8, R * 0.72, rnd);
  g.fillStyle = '#1b0c06';
  g.fill();
  g.lineCap = 'round';
  scatter(900, rnd, R * 1.02, R * 0.92, (x, y, rot, _i, edge) => {
    const len = s * (0.026 + rnd() * 0.016), w = s * 0.0115, dx = (Math.cos(rot) * len) / 2, dy = (Math.sin(rot) * len) / 2;
    const c = vary(tone([84, 44, 26], -edge * 0.1), rnd, 0.16);
    const line = (d, lw, style) => {
      g.beginPath();
      g.moveTo(x - dx + d, y - dy + d);
      g.lineTo(x + dx + d, y + dy + d);
      g.lineWidth = lw;
      g.strokeStyle = style;
      g.stroke();
    };
    line(w * 0.45, w * 1.15, 'rgba(12,4,0,0.55)');
    line(0, w, col(tone(c, -0.25)));
    line(-w * 0.12, w * 0.62, col(tone(c, 0.06)));
    line(-w * 0.2, w * 0.2, 'rgba(255,226,200,0.42)');
  }, 0.6);
  dome(g, 0, 0, R, 0.12, 0.34);
}, { blur: 0.022, dx: 0.009, dy: 0.014, a: 0.42 }));

tray('gula', (ctx, s, o) => food(ctx, s, (g) => {
  const R = s * 0.35, rnd = o.rnd;
  puddle(g, R * 0.93, R * 0.86, rnd);
  g.fillStyle = '#e8e7e3';
  g.fill();
  // Slopes of the mound: soft slides of sugar
  const slides = Array.from({ length: 8 }, () => [rnd() * TAU, 0.35 + rnd() * 0.4]);
  // Crystals: each a tiny box with a bright and a dark side
  scatter(3800, rnd, R, R * 0.92, (x, y, rot) => {
    const r = s * (0.0028 + rnd() * 0.0032), k = rnd();
    g.save();
    g.translate(x, y);
    g.fillStyle = 'rgba(104,108,120,0.34)';
    g.fillRect(-r * 0.4, -r * 0.3, r * 1.9, r * 1.9);
    g.rotate(rot);
    g.fillStyle = k > 0.86 ? '#ffffff' : k > 0.4 ? '#f6f5f1' : k > 0.12 ? '#e6e6e4' : '#cfd3d8';
    g.fillRect(-r, -r * 0.8, r * 2, r * 1.6);
    g.restore();
  }, 0.58);
  slides.forEach(([a, d]) => {
    const x = Math.cos(a) * R * d, y = Math.sin(a) * R * d;
    shade(g, x + s * 0.015, y + s * 0.02, s * 0.1, s * 0.035, 0.13, a);
    gloss(g, x - s * 0.015, y - s * 0.02, s * 0.1, s * 0.035, a, 0.45);
  });
  dome(g, 0, 0, R * 1.05, 0.25, 0.2);
  // Sparkles
  scatter(60, rnd, R * 0.9, R * 0.82, (x, y) => {
    gloss(g, x, y, s * 0.008, s * 0.008, 0, 0.9);
    g.fillStyle = '#fff';
    g.fillRect(x - s * 0.002, y - s * 0.002, s * 0.004, s * 0.004);
  });
}, { blur: 0.03, dx: 0.012, dy: 0.018, a: 0.38 }));

// ---------- leaves ----------
const LEAF = [44, 88, 36];

tray('daun_kari', (ctx, s, o) => food(ctx, s, (g) => {
  const rnd = o.rnd;
  const sprig = (p, n, size) => {
    const pt = p.map((v) => v * s);
    const leaves = [];
    for (let i = 0; i < n; i++) {
      const t = 0.12 + (i / n) * 0.84, [x, y, nx, ny] = along(pt, t), sd = i % 2 ? 1 : -1;
      const fwd = Math.atan2(-nx, ny);
      leaves.push([x, y, fwd + sd * (1.05 - t * 0.35 + (rnd() - 0.5) * 0.2), size * (0.75 + Math.sin(Math.PI * t) * 0.35)]);
    }
    const [ex, ey, ox, oy] = along(pt, 0.98);
    leaves.push([ex, ey, Math.atan2(-ox, oy), size * 0.95]);
    leaves.forEach(([x, y, r, k]) => at(g, x, y, r, () => leaf(g, s, s * k, s * k * 0.21, vary(mix(LEAF, [84, 116, 44], rnd() * 0.45), rnd, 0.1), r, { veins: 8, peak: 0.72 })));
    // Stem over the leaf bases
    for (const [d, lw, c] of [[s * 0.004, 0.012, 'rgba(20,30,10,0.4)'], [0, 0.0095, '#74833f'], [-s * 0.002, 0.003, 'rgba(230,236,180,0.6)']]) {
      g.beginPath();
      g.moveTo(pt[0] + d, pt[1] + d);
      g.quadraticCurveTo(pt[2] + d, pt[3] + d, pt[4] + d, pt[5] + d);
      g.lineCap = 'round';
      g.lineWidth = s * lw;
      g.strokeStyle = c;
      g.stroke();
    }
  };
  sprig([-0.32, 0.12, -0.1, -0.2, 0.2, -0.24], 11, 0.17);
  sprig([-0.22, 0.32, 0.06, 0.24, 0.26, 0.06], 10, 0.165);
}, { blur: 0.02, dx: 0.009, dy: 0.014, a: 0.42 }));

tray('daun_pudina', (ctx, s, o) => food(ctx, s, (g) => {
  const rnd = o.rnd, base = [86, 146, 58];
  const sprig = (x, y, size, turn) => {
    // Pairs of leaves, each pair crossed and smaller than the one below
    for (let tier = 0; tier < 4; tier++) {
      const n = tier < 2 ? 4 : 3, k = size * (1 - tier * 0.23);
      for (let i = 0; i < n; i++) {
        const r = turn + tier * 0.75 + (i / n) * TAU + (rnd() - 0.5) * 0.3;
        const c = vary(tone(mix(base, [128, 172, 74], tier * 0.2), -0.14 + tier * 0.07), rnd, 0.08);
        at(g, x + Math.cos(r) * s * 0.008, y + Math.sin(r) * s * 0.008, r, () => leaf(g, s, s * k, s * k * 0.36, c, r, { tooth: 0.11, veins: 6, peak: 0.74, crinkle: 0.2, full: 0.62 }));
      }
    }
  };
  strand(g, -s * 0.05, s * 0.05, s * 0.24, s * 0.36, 0.12, s * 0.018, [110, 130, 70], 0.3);
  strand(g, s * 0.1, s * 0.02, s * 0.3, s * 0.32, 0.1, s * 0.015, [122, 104, 78], 0.3);
  sprig(s * 0.15, s * 0.1, 0.21, 0.4);
  sprig(-s * 0.16, s * 0.14, 0.2, 1.3);
  sprig(-s * 0.02, -s * 0.13, 0.25, 0.1);
}, { blur: 0.022, dx: 0.01, dy: 0.015, a: 0.42 }));

tray('daun_pisang', (ctx, s, o) => food(ctx, s, (g) => {
  const rnd = o.rnd;
  // One folded panel: veins run across it, a waxy band of light lies along it.
  const panel = (x, y, w, h, rot, c, k) => at(g, x, y, rot, () => {
    const path = () => {
      g.beginPath();
      g.moveTo(-w / 2, -h / 2);
      g.quadraticCurveTo(0, -h / 2 - s * 0.012, w / 2, -h / 2 + s * 0.004);
      g.quadraticCurveTo(w / 2 + s * 0.014, 0, w / 2 - s * 0.004, h / 2);
      g.quadraticCurveTo(0, h / 2 + s * 0.008, -w / 2 + s * 0.004, h / 2 - s * 0.004);
      g.quadraticCurveTo(-w / 2 - s * 0.01, 0, -w / 2, -h / 2);
      g.closePath();
    };
    path();
    castFill(g, s, lin(g, -w / 2, -h / 2, w / 2, h / 2, [0, col(tone(c, 0.14))], [0.5, col(c)], [1, col(tone(c, -0.3))]), 1.6);
    g.save();
    g.clip();
    texture(g, -w, -h, w * 2, h * 2, noiseTex(256, 91, 9, 128, 1.3), 0.2, 'soft-light');
    const n = Math.round(w / (s * 0.0125));
    for (let i = 0; i <= n; i++) {
      const vx = -w / 2 + (i / n) * w + (rnd() - 0.5) * s * 0.003, major = i % 4 === 0;
      for (const [d, style] of [[0, `rgba(8,40,12,${major ? 0.24 : 0.13})`], [s * 0.004, `rgba(190,226,132,${major ? 0.26 : 0.12})`]]) {
        g.strokeStyle = style;
        g.lineWidth = s * (major ? 0.0035 : 0.002);
        g.beginPath();
        g.moveTo(vx + d, -h / 2 - s * 0.02);
        g.quadraticCurveTo(vx + s * 0.018 + d, 0, vx + d, h / 2 + s * 0.02);
        g.stroke();
      }
    }
    gloss(g, -w * 0.1, -h * 0.2, w * 0.6, h * 0.17, -0.06, 0.34 * k);
    gloss(g, w * 0.2, h * 0.22, w * 0.36, h * 0.07, -0.06, 0.18 * k);
    path();
    g.lineWidth = s * 0.008;
    g.strokeStyle = lin(g, -w / 2, -h / 2, w / 2, h / 2, [0, 'rgba(210,240,160,0.6)'], [0.5, 'rgba(210,240,160,0.1)'], [1, 'rgba(0,20,5,0.45)']);
    g.stroke();
    g.restore();
  });
  panel(s * 0.025, s * 0.05, s * 0.7, s * 0.54, 0.09, [92, 138, 74], 0.5);
  panel(-s * 0.005, s * 0.005, s * 0.7, s * 0.53, -0.05, [46, 104, 42], 1);
  // Flap folded back over the top: paler underside, a rolled crease along its top edge
  panel(-s * 0.01, -s * 0.135, s * 0.69, s * 0.24, -0.05, [98, 146, 78], 0.8);
  at(g, -s * 0.01, -s * 0.255, -0.05, () => {
    roundRect(g, -s * 0.345, -s * 0.014, s * 0.69, s * 0.028, s * 0.014);
    g.fillStyle = lin(g, 0, -s * 0.014, 0, s * 0.014, [0, 'rgba(40,84,34,0.6)'], [0.35, 'rgba(200,228,150,0.75)'], [1, 'rgba(70,120,50,0)']);
    g.fill();
  });
}));

// ---------- dough and chutney ----------
tray('doh_pau', (ctx, s, o) => food(ctx, s, (g) => {
  const rnd = o.rnd;
  // Flour on the tray
  scatter(420, rnd, s * 0.4, s * 0.37, (x, y) => {
    ellipse(g, x, y, s * (0.002 + rnd() * 0.005), s * 0.003, rnd() * 3);
    g.fillStyle = `rgba(252,248,240,${0.2 + rnd() * 0.45})`;
    g.fill();
  }, 0.6);
  [[-0.16, -0.13, 0.165], [0.17, -0.09, 0.158], [-0.01, 0.16, 0.17]].forEach(([px, py, pr]) => {
    const x = px * s, y = py * s, r = pr * s;
    blobPath(g, x, y, r, r * 0.96, rnd, 0.025, 14);
    castFill(g, s, rad(g, x - r * 0.35, y - r * 0.4, r * 0.05, x - r * 0.05, y - r * 0.05, r * 1.12, [0, '#fffdf8'], [0.45, '#f6f0e4'], [0.78, '#e2d8c6'], [1, '#b5a68e']), 2.4, 0.45);
    g.save();
    g.clip();
    texture(g, x - r, y - r, r * 2, r * 2, noiseTex(256, 95, 34, 34, 1.2), 0.16, 'soft-light');
    // Bounce light from the tray, under the shaded side
    g.strokeStyle = 'rgba(255,248,232,0.4)';
    g.lineWidth = r * 0.05;
    g.beginPath();
    g.arc(x, y, r * 0.95, 0.3, 1.3);
    g.stroke();
    // Flour dust
    scatter(130, rnd, r * 0.8, r * 0.75, (dx, dy) => {
      ellipse(g, x + dx, y + dy, r * (0.008 + rnd() * 0.022), r * 0.012, rnd() * 3);
      g.fillStyle = `rgba(255,255,255,${0.35 + rnd() * 0.5})`;
      g.fill();
    });
    g.restore();
  });
}));

tray('chutney_kelapa', (ctx, s, o) => food(ctx, s, (g) => {
  const R = s * 0.35, rnd = o.rnd;
  puddle(g, R * 0.96, R * 0.88, rnd);
  g.fillStyle = rad(g, 0, 0, R * 0.6, 0, 0, R * 1.05, [0, '#e4dfcc'], [1, 'rgba(236,232,214,0.75)']);
  g.fill();
  // Ground coconut
  scatter(1100, rnd, R * 0.98, R * 0.9, (x, y, _r, _i, edge) => {
    const r = s * (0.004 + rnd() * 0.0085), rot = rnd() * TAU, c = vary(tone([244, 241, 228], -edge * 0.07), rnd, 0.05);
    ellipse(g, x + r * 0.45, y + r * 0.6, r, r * 0.6, rot);
    g.fillStyle = 'rgba(120,108,72,0.32)';
    g.fill();
    ellipse(g, x, y, r, r * 0.6, rot);
    g.fillStyle = col(c);
    g.fill();
  }, 0.55);
  dome(g, 0, 0, R, 0.2, 0.26);
  // Tempering: spoon hollow with oil, mustard seeds, dried chilli, curry leaf
  shade(g, R * 0.06, R * 0.02, R * 0.52, R * 0.4, 0.13);
  blobPath(g, R * 0.05, R * 0.04, R * 0.46, R * 0.34, rnd, 0.22, 10);
  g.fillStyle = 'rgba(214,160,42,0.28)';
  g.fill();
  at(g, -R * 0.28, R * 0.26, -0.55, () => leaf(g, s, s * 0.22, s * 0.045, [50, 88, 36], -0.55, { veins: 8, peak: 0.72 }));
  tube(g, s, arcPts(R * 0.25, -R * 0.28, 0.5, s * 0.13, 0.2), (t) => s * 0.015 * Math.pow(Math.sin(Math.PI * clamp(t * 0.95 + 0.03)), 0.4), [134, 26, 18], { hi: 0.2, lo: 0.4 });
  scatter(44, rnd, R * 0.68, R * 0.58, (x, y) => {
    const r = s * (0.0085 + rnd() * 0.003);
    ellipse(g, x, y, r, r);
    castFill(g, s, rad(g, x - r * 0.3, y - r * 0.4, 0, x, y, r, [0, '#7d6656'], [0.4, '#3a281f'], [1, '#170d09']), 0.5);
  }, 0.8);
  scatter(9, rnd, R * 0.5, R * 0.42, (x, y) => gloss(g, x, y, s * 0.014, s * 0.006, -0.6, 0.75));
}));
