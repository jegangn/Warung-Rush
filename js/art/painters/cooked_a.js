// Cooked results (apam to mi celur) and batch foods (ayam kukus to rendang).
// Shapes never depend on o.d: anything drawn only at some doneness goes last, so o.rnd stays in step.
import { register } from '../registry.js';
import { TAU, rng, col, mix, tone, vary, clamp, lerp, cooked, blobPath, roundRect, ellipse, gloss, shade, dome, layer, scatter, noiseTex, texture, strand, curl, lin, rad, bevel } from '../paint.js';

const SOFT = { blur: 0.04, dx: 0.015, dy: 0.022, a: 0.45 };
const FLAT = { blur: 0.025, dx: 0.008, dy: 0.012, a: 0.35 };
const STEPS = { group: 'cooked', steps: [{ amount: 0.2 }, { amount: 0.6 }, { amount: 1 }] };

// ---------- helpers ----------
// Wet shine: some when raw, full when perfect, none when burnt.
const wet = (d) => (d <= 1 ? 0.55 + 0.45 * d : clamp(1 - (d - 1) * 1.35));
// Dome highlight fades on dry burnt food.
const volume = (g, r, d, light, dark) => dome(g, 0, 0, r, light * (0.35 + 0.65 * wet(d)), dark);

const fillEl = (g, x, y, rx, ry, rot, c) => {
  ellipse(g, x, y, rx, ry, rot);
  g.fillStyle = c;
  g.fill();
};

// Same as draw(), but the first fill gets a small drop shadow inside the layer.
function lift(g, r, a, draw) {
  g.save();
  g.shadowColor = `rgba(0,0,0,${a})`;
  g.shadowBlur = r;
  g.shadowOffsetX = r * 0.4;
  g.shadowOffsetY = r * 0.6;
  draw();
  g.restore();
}

function glints(g, rnd, n, rx, ry, r, a) {
  g.save();
  g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < n; i++) {
    const x = (rnd() - 0.62) * rx * 1.4, y = (rnd() - 0.62) * ry * 1.4, k = 0.6 + rnd() * 0.8, rot = -0.6 + (rnd() - 0.5);
    if (a > 0.02) gloss(g, x, y, r * k, r * k * 0.42, rot, a);
  }
  g.restore();
}

// Black patches that spread once food is past perfect. Only marks existing pixels.
function scorch(g, rnd, rx, ry, d) {
  const k = clamp(d - 1);
  if (!k) return;
  g.save();
  g.globalCompositeOperation = 'source-atop';
  // Everything goes brown before it goes black
  g.fillStyle = `rgba(104,56,16,${0.2 * Math.sin(k * Math.PI)})`;
  g.fillRect(-rx * 2, -ry * 2, rx * 4, ry * 4);
  scatter(26, rnd, rx, ry, (x, y, rot) => {
    const r = rx * (0.1 + rnd() * 0.2);
    shade(g, x, y, r, r * 0.7, 0.75 * k, rot);
  });
  g.fillStyle = `rgba(12,8,6,${0.5 * k * k})`;
  g.fillRect(-rx * 2, -ry * 2, rx * 4, ry * 4);
  g.restore();
}

// Sauce pool: thin oily rim, thick body, raised lit edge. inside() draws clipped to the body.
function pool(g, R, seed, { rim, light, mid, deep }, inside, wob = 0.045) {
  blobPath(g, 0, 0, R, R * 0.95, rng(seed), wob, 15);
  g.fillStyle = rim;
  g.fill();
  const body = () => blobPath(g, 0, 0, R * 0.95, R * 0.9, rng(seed), wob, 15);
  body();
  g.fillStyle = rad(g, -R * 0.3, -R * 0.35, R * 0.05, 0, 0, R, [0, light], [0.6, mid], [1, deep]);
  g.fill();
  g.save();
  g.clip();
  texture(g, -R, -R, R * 2, R * 2, noiseTex(256, 71, 46, 34, 1.4), 0.35, 'soft-light');
  inside();
  g.restore();
  body();
  bevel(g, R * 0.045, R, 0.38, 0.32);
}

// Free oil on a sauce: a clear coloured disc with a bright lip.
function oilDrop(g, x, y, r, c, a = 0.6) {
  fillEl(g, x, y, r, r * 0.85, 0.3, col(c, a));
  g.lineWidth = Math.max(0.4, r * 0.14);
  g.strokeStyle = col(tone(c, -0.45), 0.4);
  g.stroke();
  gloss(g, x - r * 0.35, y - r * 0.35, r * 0.45, r * 0.25, -0.6, 0.8);
}

// Small broken bit (nut, crumb, crust) with a lit facet.
function crumb(g, x, y, r, rot, c, rnd) {
  const n = 5, pts = [];
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * TAU, k = r * (0.65 + rnd() * 0.55);
    pts.push([Math.cos(a) * k, Math.sin(a) * k * 0.85]);
  }
  const path = (dx, dy, k) => {
    g.beginPath();
    pts.forEach(([a, b]) => g.lineTo(x + a * k + dx, y + b * k + dy));
    g.closePath();
  };
  path(r * 0.3, r * 0.45, 1.05);
  g.fillStyle = 'rgba(40,18,4,0.4)';
  g.fill();
  path(0, 0, 1);
  g.fillStyle = col(c);
  g.fill();
  path(-r * 0.14, -r * 0.18, 0.55);
  g.fillStyle = col(tone(c, 0.32), 0.75);
  g.fill();
}

// Pointed leaf growing from (x,y) along rot. The half facing the light is brighter.
function leaf(g, x, y, len, wid, rot, c, shine = 0.35, bend = 0.12) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  const b = len * bend;
  const half = (sd) => {
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(len * 0.2, sd * wid + b * 0.5, len * 0.65, sd * wid * 0.8 + b, len, 0);
    g.quadraticCurveTo(len * 0.5, b, 0, 0);
  };
  const lit = Math.cos(rot) * -0.7 + Math.sin(rot) * 0.3 < 0 ? -1 : 1;
  g.save();
  g.translate(wid * 0.12, wid * 0.22);
  g.fillStyle = 'rgba(0,0,0,0.3)';
  for (const sd of [-1, 1]) { half(sd); g.fill(); }
  g.restore();
  for (const sd of [-1, 1]) {
    half(sd);
    g.fillStyle = lin(g, 0, 0, len, 0, [0, col(tone(c, sd === lit ? 0.16 : -0.22))], [1, col(tone(c, sd === lit ? -0.02 : -0.4))]);
    g.fill();
    g.strokeStyle = col(tone(c, -0.35), 0.45);
    g.lineWidth = Math.max(0.4, wid * 0.06);
    g.beginPath();
    for (let i = 1; i < 6; i++) {
      const t = i / 6.5;
      g.moveTo(len * t, b * 0.9 * Math.sin(t * Math.PI));
      g.lineTo(len * (t + 0.12), sd * wid * 0.62 * Math.sin(t * Math.PI) + b * 0.8);
    }
    g.stroke();
  }
  g.strokeStyle = col(tone(c, 0.4), 0.7);
  g.lineWidth = Math.max(0.5, wid * 0.1);
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(len * 0.5, b, len, 0);
  g.stroke();
  if (shine > 0.02) gloss(g, len * 0.4, lit * wid * 0.35 + b * 0.6, len * 0.24, wid * 0.14, 0, shine);
  g.restore();
}

// Curled peeled prawn, tail on. r = half its width.
function prawn(g, x, y, r, rot, c, stripe, shine, flip = 1) {
  g.save();
  g.translate(x, y);
  shade(g, r * 0.15, r * 0.22, r * 1.15, r * 1.05, 0.45);
  g.rotate(rot);
  g.scale(1, flip);
  const lx = Math.cos(-rot) * -0.4 - Math.sin(-rot) * -0.45, ly = (Math.sin(-rot) * -0.4 + Math.cos(-rot) * -0.45) * flip;
  const at = (t) => { const a = -0.7 + t * 4.1, q = r * lerp(0.7, 0.55, t); return [Math.cos(a) * q, Math.sin(a) * q, a]; };
  const [tx, ty] = at(0);
  for (const k of [-0.45, 0.05, 0.5]) fillEl(g, tx + Math.cos(-1.9 + k) * r * 0.3, ty + Math.sin(-1.9 + k) * r * 0.3, r * 0.3, r * 0.1, -1.9 + k, col(tone(stripe, -0.15)));
  const N = 13;
  for (let i = 0; i <= N; i++) {
    const t = i / N, [px, py, a] = at(t);
    const w = r * (0.17 + 0.24 * Math.sin(Math.min(1, t * 1.1) * 2.1));
    const band = i % 2;
    ellipse(g, px, py, w, w * 0.8, a);
    g.fillStyle = rad(g, px + lx * w, py + ly * w, w * 0.05, px, py, w * 1.05, [0, col(tone(c, 0.4))], [0.5, col(band ? c : mix(c, stripe, 0.55))], [1, col(tone(stripe, -0.18))]);
    g.fill();
  }
  if (shine > 0.02) {
    for (const t of [0.35, 0.55, 0.78]) {
      const [px, py] = at(t);
      gloss(g, px + lx * r * 0.28, py + ly * r * 0.28, r * 0.15, r * 0.08, at(t)[2] + 1.57, shine);
    }
  }
  g.restore();
}

// Noodle lying in a loop: an arc of an ellipse, shaded like strand().
function coil(g, x, y, r, sq, rot, a0, sweep, w, c, hi) {
  g.lineCap = 'round';
  const pass = (dx, dy, k, style) => {
    g.beginPath();
    g.ellipse(x + dx * w, y + dy * w, r, r * sq, rot, a0, a0 + sweep);
    g.lineWidth = w * k;
    g.strokeStyle = style;
    g.stroke();
  };
  pass(0.22, 0.34, 1.25, col(tone(c, -0.62), 0.5));
  pass(0, 0, 1, col(tone(c, -0.14)));
  pass(-0.07, -0.09, 0.72, col(c));
  if (hi > 0.02) pass(-0.17, -0.22, 0.2, `rgba(255,255,255,${hi})`);
}

// Flat rice ribbon that twists: the width swings along its length and the sheen follows it.
// wrap: bends round the middle of the pile.
function ribbon(g, x, y, rot, len, w, c, rnd, shine, char, wrap) {
  const n = 20, k1 = (wrap ? -0.25 - rnd() * 0.4 : (rnd() - 0.5) * 1.3) * len, k2 = (rnd() - 0.5) * len * 0.45, ph = rnd() * TAU, tw = 1.5 + rnd() * 3.5;
  const cx = Math.cos(rot), sy = Math.sin(rot), L = [], R = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = (t - 0.5) * len;
    const v = k1 * (4 * t * (1 - t) - 0.6) + k2 * Math.sin(t * TAU);
    const dv = k1 * 4 * (1 - 2 * t) / len + (k2 * TAU * Math.cos(t * TAU)) / len;
    const m = Math.hypot(1, dv), h = w * 0.5 * (0.72 + 0.28 * Math.cos(ph + t * tw)) * Math.min(1, 0.45 + 5 * Math.min(t, 1 - t));
    for (const [arr, sd] of [[L, -1], [R, 1]]) {
      const a = u - (dv / m) * h * sd, b = v + (1 / m) * h * sd;
      arr.push([x + a * cx - b * sy, y + a * sy + b * cx]);
    }
  }
  const outline = (dx, dy) => {
    g.beginPath();
    L.forEach(([a, b]) => g.lineTo(a + dx, b + dy));
    for (let i = n; i >= 0; i--) g.lineTo(R[i][0] + dx, R[i][1] + dy);
    g.closePath();
  };
  g.lineJoin = 'round';
  outline(w * 0.1, w * 0.17);
  g.fillStyle = 'rgba(10,4,0,0.55)';
  g.fill();
  outline(0, 0);
  // Shadows go warm brown, so white rice never turns to grey metal
  const dim = (q) => col(mix(c, mix(tone(c, -0.75), [70, 38, 16], 0.4), q));
  const s = L[0], e = L[n], k = 0.12 + rnd() * 0.12, i0 = 3 + Math.floor(rnd() * 6);
  g.fillStyle = lin(g, s[0], s[1], e[0], e[1], [0, dim(0.3 + char * 0.5)], [0.2, col(tone(c, k))], [0.45, dim(0.14)], [0.68, col(tone(c, k * 1.4))], [1, dim(0.26 + char * 0.5)]);
  g.fill();
  // The edge facing the light catches it, the other one is dark
  const edge = (pts, style, lw) => {
    g.strokeStyle = style;
    g.lineWidth = lw;
    g.beginPath();
    pts.forEach(([a, b]) => g.lineTo(a, b));
    g.stroke();
  };
  const litL = L[10][0] + L[10][1] < R[10][0] + R[10][1];
  edge(litL ? R : L, dim(0.75), w * 0.08);
  edge(litL ? L : R, `rgba(255,226,190,${0.08 + 0.24 * shine})`, w * 0.09);
  if (shine > 0.05) {
    const mid = (i, q) => [lerp(L[i][0], R[i][0], litL ? q : 1 - q), lerp(L[i][1], R[i][1], litL ? q : 1 - q)];
    g.lineCap = 'round';
    const run = Array.from({ length: 9 }, (_, i) => mid(i0 + i, 0.36));
    edge(run, `rgba(255,226,196,${0.16 * shine})`, w * 0.42);
    edge(run.slice(1, 8), `rgba(255,236,214,${0.2 * shine})`, w * 0.24);
    edge(run.slice(2, 6), `rgba(255,250,240,${0.6 * shine})`, w * 0.09);
  }
}

const sprout = (g, x, y, rot, s, d, rnd) => {
  const len = s * (0.09 + rnd() * 0.04), x1 = x + Math.cos(rot) * len, y1 = y + Math.sin(rot) * len;
  strand(g, x, y, x1, y1, 0.25 + rnd() * 0.2, s * 0.015, cooked([248, 247, 236], [238, 228, 200], [66, 50, 36], d), 0.45 * wet(d));
  fillEl(g, x1, y1, s * 0.014, s * 0.01, rot, col(cooked([236, 214, 110], [222, 190, 90], [60, 44, 26], d)));
};

// Butter, sugar, peanuts and corn on apam. mask(x,y) keeps them where they belong.
function apamFilling(g, s, rnd, d, n, place) {
  for (let i = 0; i < n; i++) {
    const [x, y] = place(), rot = rnd() * TAU, kind = i % 9;
    if (kind === 0) {
      const r = s * 0.024;
      const c = vary(cooked([250, 222, 84], [250, 200, 48], [70, 46, 18], d), rnd, 0.06);
      fillEl(g, x + r * 0.25, y + r * 0.4, r, r * 0.8, rot, 'rgba(70,35,0,0.4)');
      ellipse(g, x, y, r, r * 0.78, rot);
      g.fillStyle = rad(g, x - r * 0.4, y - r * 0.4, 0, x, y, r, [0, col(tone(c, 0.45))], [0.5, col(c)], [1, col(tone(c, -0.25))]);
      g.fill();
      gloss(g, x - r * 0.3, y - r * 0.3, r * 0.4, r * 0.22, -0.6, 0.8 * wet(d));
    } else {
      const c = rnd() > 0.8 ? [140, 74, 38] : [214, 170, 108];
      crumb(g, x, y, s * (0.007 + rnd() * 0.013), rot, vary(cooked(tone(c, 0.12), c, [44, 28, 18], d), rnd, 0.14), rnd);
    }
  }
}

// ---------- cooked results ----------
register('apam_terbuka', (ctx, s, o) => {
  const { rnd, d } = o;
  const crumbC = cooked([250, 236, 192], [240, 190, 96], [58, 38, 22], d);
  const crust = cooked([246, 230, 182], [170, 92, 30], [26, 17, 12], d);
  layer(ctx, s, (g) => {
    const R = s * 0.41, seed = 5;
    // Lacy crisp rim, then the soft honeycombed middle
    blobPath(g, 0, 0, R, R * 0.98, rng(seed), 0.022, 46);
    g.fillStyle = rad(g, 0, 0, R * 0.72, 0, 0, R, [0, col(crumbC)], [0.55, col(mix(crumbC, crust, 0.6))], [1, col(crust)]);
    g.fill();
    g.save();
    g.clip();
    texture(g, -R, -R, R * 2, R * 2, noiseTex(256, 31, 30, 30, 1.6), 0.35, 'soft-light');
    // Pores: a dark hole with a lit lower lip. Batter has only a few faint bubbles.
    const open = clamp(d * 1.3, 0.12, 1);
    scatter(620, rnd, R * 0.98, R * 0.96, (x, y, _r, _i, e) => {
      const r = s * (0.005 + rnd() * 0.0105) * (e > 0.88 ? 0.7 : 1);
      if (rnd() > open + 0.1) return;
      fillEl(g, x + r * 0.35, y + r * 0.4, r * 1.15, r * 1.05, 0, col(tone(crumbC, 0.3), 0.6 * open));
      fillEl(g, x, y, r, r * 0.9, 0, col(mix(tone(crumbC, -0.5), crust, 0.35), 0.75 * open));
    }, 0.55);
    g.restore();
    // Fallen toppings, thickest in the middle; melted butter soaks in below them
    const f = rng(77);
    for (const [x, y] of [[-0.12, -0.1], [0.13, 0.06], [-0.05, 0.17]]) {
      const melt = clamp(d);
      blobPath(g, x * s, y * s, s * 0.08 * (0.6 + 0.6 * melt), s * 0.06 * (0.6 + 0.6 * melt), f, 0.2, 9);
      g.fillStyle = col(cooked([255, 236, 150], [226, 150, 34], [30, 18, 10], d), 0.45);
      g.fill();
    }
    apamFilling(g, s, f, d, 400, () => { const a = f() * TAU, r = Math.sqrt(f()) * R * 0.76; return [Math.cos(a) * r, Math.sin(a) * r]; });
    // Sugar
    for (let i = 0; i < 260; i++) {
      const a = f() * TAU, r = Math.sqrt(f()) * R * 0.82;
      g.fillStyle = col(cooked([255, 255, 255], [255, 246, 222], [60, 40, 24], d), 0.85);
      g.fillRect(Math.cos(a) * r, Math.sin(a) * r, s * 0.0065, s * 0.0065);
    }
    // Butter pats soften, then vanish
    [[-0.12, -0.1, 0.4], [0.13, 0.06, -0.5], [-0.05, 0.17, 1.1]].forEach(([x, y, rot]) => {
      if (d > 1.3) return;
      const k = s * lerp(0.055, 0.044, d);
      g.save();
      g.translate(x * s, y * s);
      g.rotate(rot);
      lift(g, s * 0.012, 0.35, () => {
        roundRect(g, -k, -k * 0.7, k * 2, k * 1.4, k * lerp(0.25, 0.6, clamp(d)));
        g.fillStyle = lin(g, -k, -k, k, k, [0, '#fff3b4'], [1, '#f3cc58']);
        g.fill();
      });
      gloss(g, -k * 0.3, -k * 0.25, k * 0.6, k * 0.2, 0, 0.7);
      g.restore();
    });
    volume(g, R, d, 0.12, 0.2);
    scorch(g, rng(9), R, R, d);
  }, FLAT);
}, { group: 'cooked', cook: true });

register('apam_balik', (ctx, s, o) => {
  const { rnd } = o;
  layer(ctx, s, (g) => {
    g.rotate(-0.28);
    g.translate(0, -s * 0.17);
    const R = s * 0.41;
    // Half disc: straight fold on top, open curved side below. k = extra reach of the lower flap.
    const half = (r, sq, seed, wob) => {
      const q = rng(seed);
      g.beginPath();
      g.moveTo(-r, r * 0.05);
      g.quadraticCurveTo(-r * 0.98, -r * 0.05, -r * 0.8, -r * 0.055);
      g.quadraticCurveTo(0, -r * 0.1, r * 0.8, -r * 0.055);
      g.quadraticCurveTo(r * 0.98, -r * 0.05, r, r * 0.05);
      for (let i = 1; i < 60; i++) {
        const a = (i / 60) * Math.PI, k = 1 + (q() - 0.5) * wob;
        g.lineTo(Math.cos(a) * r * k, Math.sin(a) * r * sq * k + r * 0.05);
      }
      g.closePath();
    };
    // Lower flap, honeycombed side up
    half(R, 0.98, 3, 0.035);
    g.fillStyle = rad(g, 0, 0, R * 0.8, 0, 0, R, [0, '#e9b45c'], [0.6, '#cf8a36'], [1, '#8a4a18']);
    g.fill();
    g.save();
    g.clip();
    for (let i = 0; i < 260; i++) {
      const a = rnd() * Math.PI, r = R * (0.8 + rnd() * 0.18), k = s * (0.003 + rnd() * 0.006);
      fillEl(g, Math.cos(a) * r, Math.sin(a) * r, k, k * 0.85, 0, 'rgba(110,55,15,0.65)');
    }
    g.restore();
    // Filling pushed out along the open side
    apamFilling(g, s, rnd, 1, 300, () => { const a = 0.12 + rnd() * (Math.PI - 0.24), r = R * (0.72 + rnd() * 0.24); return [Math.cos(a) * r, Math.sin(a) * r * 0.97 + R * 0.04]; });
    // Upper flap: smooth griddled skin
    lift(g, s * 0.028, 0.6, () => {
      half(R * 0.985, 0.8, 8, 0.02);
      g.fillStyle = lin(g, 0, -R * 0.1, 0, R * 0.85, [0, '#b9702a'], [0.12, '#dc9a48'], [0.5, '#cf8436'], [0.85, '#b4682a'], [1, '#7a3f14']);
      g.fill();
    });
    g.save();
    half(R * 0.985, 0.8, 8, 0.02);
    g.clip();
    texture(g, -R, -R * 0.2, R * 2, R * 1.2, noiseTex(256, 41, 26, 20, 2.2), 0.7, 'soft-light');
    texture(g, -R, -R * 0.2, R * 2, R * 1.2, noiseTex(256, 42, 7, 7, 1.8), 0.4, 'soft-light');
    // Browning rings where the batter touched the steel
    for (let i = 0; i < 150; i++) {
      const a = rnd() * Math.PI, r = Math.sqrt(rnd()) * R, k = s * (0.004 + rnd() * 0.009);
      g.lineWidth = s * 0.0025;
      ellipse(g, Math.cos(a) * r, Math.sin(a) * r * 0.8, k, k * 0.8);
      g.fillStyle = 'rgba(110,52,14,0.22)';
      g.fill();
      g.strokeStyle = 'rgba(255,214,150,0.25)';
      g.stroke();
    }
    shade(g, 0, R * 0.92, R * 0.95, R * 0.16, 0.35);
    gloss(g, -R * 0.3, R * 0.1, R * 0.65, R * 0.16, 0.02, 0.32);
    g.restore();
    half(R * 0.985, 0.8, 8, 0.02);
    g.strokeStyle = lin(g, 0, 0, 0, R * 0.8, [0, 'rgba(255,220,160,0.5)'], [0.4, 'rgba(90,40,10,0.2)'], [1, 'rgba(70,30,8,0.75)']);
    g.lineWidth = s * 0.008;
    g.stroke();
    // A few bits that fell on the skin
    apamFilling(g, s, rnd, 1, 14, () => [(rnd() - 0.5) * R * 1.3, R * (0.15 + rnd() * 0.5)]);
  }, SOFT);
}, { group: 'cooked' });

register('ayam_potong', (ctx, s, o) => {
  const { rnd } = o;
  layer(ctx, s, (g) => {
    g.rotate(-0.22);
    // Juice under the meat
    blobPath(g, s * 0.01, s * 0.03, s * 0.41, s * 0.27, rnd, 0.1, 14);
    g.fillStyle = 'rgba(246,220,150,0.2)';
    g.fill();
    const n = 7, W = s * 0.66, gap = s * 0.022, fw = s * 0.03;
    // Outline of the uncut breast, u = 0..1 along it
    const top = (u) => -s * 0.27 * Math.pow(Math.sin(Math.PI * clamp(0.07 + u * 0.86)), 0.62) * (1 - 0.16 * u);
    const bot = (u) => s * 0.25 * Math.pow(Math.sin(Math.PI * clamp(0.09 + u * 0.8)), 0.7) * (0.86 + 0.2 * u);
    for (let i = n - 1; i >= 0; i--) {
      const u0 = i / n, u1 = (i + 1) / n, lean = s * 0.03, sq = (rnd() - 0.5) * s * 0.012;
      const at = (u) => (u - 0.5) * W;
      // Strip of the breast between two cuts, dx/k shift and shrink it for the cut face
      const strip = (dx, k) => {
        g.beginPath();
        for (let j = 0; j <= 8; j++) { const u = lerp(u0, u1, j / 8); g.lineTo(at(u) + dx + lean, top(u) * k); }
        g.quadraticCurveTo(at(u1) + dx + s * 0.007, 0, at(u1) + dx - lean, bot(u1) * k);
        for (let j = 8; j >= 0; j--) { const u = lerp(u0, u1, j / 8); g.lineTo(at(u) + dx - lean, bot(u) * k); }
        g.quadraticCurveTo(at(u0) + dx + s * 0.007, 0, at(u0) + dx + lean, top(u0) * k);
        g.closePath();
      };
      g.save();
      g.translate((i - (n - 1) / 2) * gap, sq);
      g.rotate((u0 - 0.43) * 0.16);
      g.lineJoin = 'round';
      // Cut face: moist white meat
      const x1 = at(u1);
      lift(g, s * 0.022, 0.5, () => {
        strip(fw, 0.965);
        g.fillStyle = lin(g, x1 - s * 0.01, 0, x1 + fw + s * 0.01, 0, [0, '#cdb48e'], [0.4, '#f1e4cc'], [1, '#fcf6ea']);
        g.fill();
      });
      g.save();
      g.clip();
      for (let k = 0; k < 60; k++) {
        const y = lerp(top(u1), bot(u1), rnd()), x = x1 - lean * (y / (s * 0.25)) + rnd() * fw;
        g.strokeStyle = k % 2 ? 'rgba(255,255,255,0.7)' : 'rgba(176,136,96,0.3)';
        g.lineWidth = s * 0.003;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + fw * (0.3 + rnd() * 0.4), y + (rnd() - 0.5) * s * 0.012);
        g.stroke();
      }
      g.restore();
      // Skin, with the light running over the whole breast
      lift(g, s * 0.008, 0.3, () => {
        strip(0, 1);
        g.fillStyle = lin(g, 0, -s * 0.27, 0, s * 0.27, [0, '#ecd29a'], [0.2, '#fbf0d0'], [0.55, '#f2dfb0'], [0.85, '#dfc084'], [1, '#bb9150']);
        g.fill();
      });
      g.save();
      strip(0, 1);
      g.clip();
      texture(g, -s * 0.4, -s * 0.3, s * 0.8, s * 0.6, noiseTex(256, 91, 24, 18, 1.8), 0.4, 'soft-light');
      const xm = at((u0 + u1) / 2);
      for (let k = 0; k < 40; k++) {
        const px = xm + (rnd() - 0.5) * s * 0.14, py = (rnd() - 0.5) * s * 0.54;
        fillEl(g, px + s * 0.0015, py + s * 0.002, s * 0.0036, s * 0.003, 0, 'rgba(150,104,48,0.3)');
        fillEl(g, px, py, s * 0.0028, s * 0.0022, 0, 'rgba(255,250,228,0.6)');
      }
      gloss(g, xm + lean * 0.4, -s * (0.11 + rnd() * 0.03), s * 0.035, s * 0.075, 0.1, 0.85);
      gloss(g, xm - lean * 0.3, s * (0.06 + rnd() * 0.05), s * 0.016, s * 0.035, 0.1, 0.45);
      g.restore();
      strip(0, 1);
      g.strokeStyle = 'rgba(158,110,52,0.35)';
      g.lineWidth = s * 0.0035;
      g.stroke();
      g.restore();
    }
    dome(g, 0, 0, s * 0.44, 0.02, 0.22);
    // Spring onion and sesame oil
    scatter(9, rnd, s * 0.26, s * 0.12, (x, y, rot) => {
      const r = s * 0.013;
      fillEl(g, x + r * 0.3, y + r * 0.4, r, r * 0.8, rot, 'rgba(50,40,10,0.35)');
      ellipse(g, x, y, r * 0.8, r * 0.62, rot);
      g.lineWidth = r * 0.6;
      g.strokeStyle = col(vary([88, 150, 58], rnd, 0.15));
      g.stroke();
    });
  }, SOFT);
}, { group: 'cooked' });

register('burger_telur', (ctx, s, o) => {
  const { rnd, d } = o;
  const egg = cooked([252, 214, 92], [246, 192, 74], [54, 36, 20], d);
  const brown = cooked([250, 206, 90], [172, 92, 26], [22, 14, 9], d);
  const meat = cooked([190, 92, 80], [94, 48, 26], [28, 18, 13], d);
  layer(ctx, s, (g) => {
    g.rotate(0.14);
    // Patty pokes out past the egg
    const P = s * 0.375;
    blobPath(g, s * 0.005, s * 0.012, P, P * 0.97, rnd, 0.03, 20);
    g.fillStyle = col(tone(meat, -0.3));
    g.fill();
    scatter(420, rnd, P * 0.97, P * 0.95, (x, y, rot, _i, e) => {
      const r = s * (0.006 + rnd() * 0.01), v = rnd();
      if (e < 0.6 || e > 0.985) return;
      fillEl(g, x + r * 0.35, y + r * 0.45, r, r * 0.8, rot, col(tone(meat, -0.6), 0.55));
      fillEl(g, x, y, r, r * 0.75, rot, col(tone(meat, (v - 0.45) * 0.45)));
    }, 0.3);
    dome(g, 0, 0, P, 0.05, 0.3);
    // Omelette folded in from four sides
    const H = s * 0.3;
    const flap = (rot, reach, seed) => {
      const q = rng(seed);
      const path = () => {
        const z = rng(seed + 1);
        const j = () => (z() - 0.5) * s * 0.06;
        g.beginPath();
        g.moveTo(-H + j() * 0.3, reach);
        g.quadraticCurveTo(-H * 1.08, -H * 0.3, -H * 0.99, -H * 0.66);
        g.quadraticCurveTo(-H * 0.93, -H * 0.99, -H * 0.62, -H * 0.99);
        g.quadraticCurveTo(-H * 0.1, -H * 1.12 + j() * 0.4, H * 0.58, -H * 1.0);
        g.quadraticCurveTo(H * 0.95, -H * 0.97, H * 0.98, -H * 0.62);
        g.quadraticCurveTo(H * 1.09, -H * 0.1, H + j() * 0.3, reach);
        for (let i = 1; i <= 16; i++) {
          const u = lerp(H, -H, i / 16);
          g.quadraticCurveTo(u + H / 16, reach + j() * 1.1 + H * 0.08 * Math.sin(u * 9 / H), u, reach + j() * 0.5);
        }
        g.closePath();
      };
      g.save();
      g.rotate(rot);
      lift(g, s * 0.018, 0.42, () => {
        path();
        g.fillStyle = lin(g, 0, -H, 0, reach, [0, col(tone(egg, -0.14))], [0.14, col(tone(egg, 0.16))], [0.5, col(egg)], [1, col(mix(egg, brown, 0.22))]);
        g.fill();
      });
      g.save();
      path();
      g.clip();
      texture(g, -H * 1.2, -H * 1.2, H * 2.4, H * 2.4, noiseTex(256, 60 + seed, 24, 18, 2), 0.45, 'soft-light');
      // Pan browning: soft toasted patches with lacy freckles, and small blisters
      for (let c = 0; c < 13; c++) {
        const cx = (q() - 0.5) * 1.9 * H, cy = lerp(-H, reach, q()), cr = s * (0.035 + q() * 0.06);
        g.save();
        g.translate(cx, cy);
        g.rotate(q() * 3);
        g.scale(1, 0.6);
        g.fillStyle = rad(g, 0, 0, 0, 0, 0, cr * 1.2, [0, col(brown, 0.6)], [0.6, col(brown, 0.28)], [1, col(brown, 0)]);
        ellipse(g, 0, 0, cr * 1.2, cr * 1.2);
        g.fill();
        g.restore();
        for (let i = 0; i < 30; i++) {
          const a = q() * TAU, r = cr * Math.sqrt(q()), k = s * (0.0015 + q() * 0.0045);
          fillEl(g, cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.7, k * 1.4, k, a, col(tone(brown, -0.15), 0.25 + q() * 0.35));
        }
      }
      for (let i = 0; i < 22; i++) {
        const bx = (q() - 0.5) * 1.8 * H, by = lerp(-H, reach, q()), br = s * (0.006 + q() * 0.012);
        fillEl(g, bx + br * 0.25, by + br * 0.35, br, br * 0.8, 0, col(tone(brown, -0.3), 0.3));
        fillEl(g, bx, by, br, br * 0.8, 0, col(tone(egg, 0.22), 0.75));
      }
      g.restore();
      path();
      g.strokeStyle = col(mix(egg, brown, 0.8), 0.55);
      g.lineWidth = s * 0.006;
      g.stroke();
      g.restore();
    };
        flap(Math.PI / 2, H * 0.1, 4);
    flap(-Math.PI / 2, H * 0.24, 1);
    volume(g, s * 0.42, d, 0.16, 0.26);
    glints(g, rnd, 7, s * 0.3, s * 0.3, s * 0.035, 0.5 * wet(d));
    scorch(g, rng(9), s * 0.4, s * 0.4, d);
  }, SOFT);
}, { group: 'cooked', cook: true });

register('char_kuey_teow', (ctx, s, o) => {
  const { rnd, d } = o;
  const rice = cooked([250, 244, 228], [150, 76, 24], [32, 20, 14], d);
  const k = wet(d), charred = clamp((d - 0.5) * 0.7);
  layer(ctx, s, (g) => {
    const R = s * 0.38;
    blobPath(g, 0, 0, R * 0.94, R * 0.86, rnd, 0.12, 13);
    g.fillStyle = col(tone(rice, -0.5));
    g.fill();
    const w = s * 0.076;
    const chive = (x, y, rot) => {
      const len = s * (0.08 + rnd() * 0.05);
      strand(g, x, y, x + Math.cos(rot) * len, y + Math.sin(rot) * len, (rnd() - 0.5) * 0.5, s * 0.015, vary(cooked([92, 168, 66], [50, 112, 40], [26, 28, 18], d), rnd, 0.12), 0.35 * k);
    };
    const curd = (x, y, rot) => {
      const r = s * (0.03 + rnd() * 0.02), c = vary(cooked([252, 222, 110], [238, 186, 78], [66, 46, 26], d), rnd, 0.07);
      blobPath(g, x + r * 0.15, y + r * 0.25, r * 1.1, r * 0.8, rnd, 0.3, 8, rot);
      g.fillStyle = 'rgba(20,8,0,0.45)';
      g.fill();
      blobPath(g, x, y, r, r * 0.7, rnd, 0.32, 8, rot);
      g.fillStyle = rad(g, x - r * 0.4, y - r * 0.4, 0, x, y, r * 1.1, [0, col(tone(c, 0.35))], [0.6, col(c)], [1, col(tone(c, -0.25))]);
      g.fill();
    };
    const cockle = (x, y, rot) => {
      const r = s * 0.031, c = cooked([170, 88, 62], [176, 66, 30], [38, 20, 14], d);
      blobPath(g, x + r * 0.2, y + r * 0.3, r * 1.15, r * 0.9, rnd, 0.12, 9, rot);
      g.fillStyle = col(cooked([70, 46, 42], [46, 24, 18], [16, 10, 8], d));
      g.fill();
      blobPath(g, x, y, r * 0.95, r * 0.66, rnd, 0.14, 9, rot);
      g.fillStyle = rad(g, x - r * 0.3, y - r * 0.3, 0, x, y, r, [0, col(tone(c, 0.35))], [0.6, col(c)], [1, col(tone(c, -0.45))]);
      g.fill();
      gloss(g, x - r * 0.3, y - r * 0.28, r * 0.36, r * 0.18, -0.6, 0.85 * k);
    };
    for (let pass = 0; pass < 3; pass++) {
      scatter(pass ? 22 : 36, rnd, R * 0.74, R * 0.66, (x, y, rot, _i, e) => {
        const c = vary(mix(rice, tone([84, 44, 18], -0.3 * clamp(d - 1)), 0.34 - pass * 0.16 + e * 0.04), rnd, 0.07);
        ribbon(g, x, y, e > 0.5 ? Math.atan2(y, x) + Math.PI / 2 + (rot - Math.PI) * 0.13 : rot, R * (0.95 + rnd() * 0.55), w * (0.8 + rnd() * 0.35), c, rnd, k * (0.3 + pass * 0.35), charred * rnd(), e > 0.5);
      }, 0.75);
      if (pass === 1) {
        scatter(12, rnd, R * 0.68, R * 0.62, (x, y, rot) => sprout(g, x, y, rot, s, d, rnd));
        scatter(9, rnd, R * 0.85, R * 0.78, chive);
        scatter(6, rnd, R * 0.8, R * 0.7, curd);
      }
    }
    scatter(9, rnd, R * 0.72, R * 0.68, (x, y, rot) => sprout(g, x, y, rot, s, d, rnd));
    scatter(9, rnd, R * 0.72, R * 0.66, chive);
    [[-0.45, 0.42], [0.5, -0.5], [0.05, 0.62], [0.62, 0.2]].forEach(([x, y]) => curd(x * R, y * R, rnd() * 3));
    [[0.12, -0.62], [-0.68, 0.05], [0.3, 0.42], [-0.1, 0.2], [0.68, -0.12]].forEach(([x, y]) => cockle(x * R, y * R, rnd() * 3));
    const pc = cooked([176, 184, 186], [244, 154, 96], [62, 32, 20], d), ps = cooked([120, 134, 142], [222, 90, 36], [34, 18, 12], d);
    [[-0.36, -0.36, 0.4, 1], [0.34, -0.12, 2.6, -1], [-0.28, 0.62, -1, 1]].forEach(([x, y, rot, f]) => prawn(g, x * R, y * R, s * 0.082, rot, pc, ps, 0.8 * k, f));
    volume(g, R, d, 0.1, 0.32);
    glints(g, rnd, 9, R, R, s * 0.022, 0.45 * k * clamp(d * 2));
    scorch(g, rng(9), R, R, d);
  }, SOFT);
}, { group: 'cooked', cook: true });

register('cucur_udang', (ctx, s, o) => {
  const { rnd, d } = o;
  const crust = cooked([244, 226, 176], [226, 150, 58], [44, 25, 14], d);
  const dark = cooked([226, 204, 150], [164, 86, 24], [22, 13, 8], d);
  const k = wet(d);
  layer(ctx, s, (g) => {
    const R = s * 0.35;
    // Lace: thin crisp batter around the rim, full of holes
    blobPath(g, 0, 0, R * 1.12, R * 1.08, rnd, 0.075, 44);
    g.fillStyle = rad(g, 0, 0, R * 0.9, 0, 0, R * 1.15, [0, col(dark)], [1, col(mix(crust, dark, 0.45))]);
    g.fill();
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 60; i++) {
      const a = rnd() * TAU, r = R * (1.0 + rnd() * 0.08), q = s * (0.003 + rnd() * 0.007);
      fillEl(g, Math.cos(a) * r, Math.sin(a) * r * 0.97, q * 1.3, q, a, '#000');
    }
    g.globalCompositeOperation = 'source-over';
    blobPath(g, 0, 0, R, R * 0.96, rnd, 0.06, 18);
    g.fillStyle = col(mix(crust, dark, 0.7));
    g.fill();
    // Craggy crust: big lumps first, then crumbs
    scatter(130, rnd, R * 0.97, R * 0.93, (x, y, rot, _i, e) => {
      const r = s * (0.022 + rnd() * 0.03), c = vary(mix(crust, dark, clamp(e * 0.75 - 0.2 + rnd() * 0.25)), rnd, 0.1);
      blobPath(g, x + r * 0.2, y + r * 0.3, r * 1.05, r * 0.85, rnd, 0.25, 8, rot);
      g.fillStyle = col(tone(dark, -0.35), 0.32);
      g.fill();
      blobPath(g, x, y, r, r * 0.8, rnd, 0.42, 9, rot);
      g.fillStyle = rad(g, x - r * 0.4, y - r * 0.45, 0, x, y, r * 1.1, [0, col(tone(c, 0.2))], [0.55, col(c, 0.95)], [1, col(tone(c, -0.12), 0.75)]);
      g.fill();
    }, 0.6);
    scatter(330, rnd, R, R * 0.97, (x, y, rot) => {
      const r = s * (0.004 + rnd() * 0.009);
      if (rnd() > 0.35) crumb(g, x, y, r, rot, vary(mix(crust, dark, rnd() * 0.8), rnd, 0.16), rnd);
      else fillEl(g, x, y, r * 0.8, r * 0.6, rot, col(tone(dark, -0.5), 0.6));
    }, 0.55);
    // Chives and sprouts half sunk in the batter
    scatter(24, rnd, R * 0.88, R * 0.84, (x, y, rot, i) => {
      if (i % 4 === 0) return sprout(g, x, y, rot, s * 0.9, d, rnd);
      const len = s * (0.045 + rnd() * 0.05);
      strand(g, x, y, x + Math.cos(rot) * len, y + Math.sin(rot) * len, (rnd() - 0.5) * 0.4, s * 0.017, vary(cooked([104, 176, 70], [62, 112, 34], [26, 26, 16], d), rnd, 0.14), 0.25 * k);
    });
    scatter(9, rnd, R * 0.8, R * 0.75, (x, y, rot) => strand(g, x, y, x + Math.cos(rot) * s * 0.025, y + Math.sin(rot) * s * 0.025, 0.3, s * 0.011, cooked([214, 50, 34], [188, 40, 22], [44, 18, 12], d), 0.3 * k));
    volume(g, R * 1.05, d, 0.2, 0.36);
    prawn(g, -s * 0.01, -s * 0.015, s * 0.165, 0.5, cooked([186, 188, 184], [240, 160, 104], [70, 36, 22], d), cooked([138, 142, 144], [212, 92, 44], [36, 18, 12], d), 0.75 * k);
    // Batter creeping over the prawn
    const q = rng(6);
    for (let i = 0; i < 34; i++) {
      const a = 2.2 + q() * 2.6, r = s * (0.13 + q() * 0.05);
      crumb(g, Math.cos(a) * r, Math.sin(a) * r, s * (0.008 + q() * 0.014), q() * 6, vary(crust, q, 0.14), q);
    }
    glints(g, rnd, 9, R, R, s * 0.022, 0.42 * k * clamp(d * 1.5));
    scorch(g, rng(9), R * 1.1, R * 1.1, d);
  }, SOFT);
}, { group: 'cooked', cook: true });

register('gunung_ais', (ctx, s, o) => {
  const { rnd } = o;
  layer(ctx, s, (g) => {
    const R = s * 0.4, px = -R * 0.16, py = -R * 0.2; // peak
    blobPath(g, -R * 0.03, -R * 0.03, R * 0.9, R * 0.86, rnd, 0.05, 20);
    g.fillStyle = '#cfdce8';
    g.fill();
    // Clumps from the rim up to the peak, each lit on its top-left
    const lit = (x, y) => clamp(0.62 - ((x - px) * 0.55 + (y - py) * 0.75) / (R * 1.9) + (rnd() - 0.5) * 0.3);
    scatter(1000, rnd, R * 0.97, R * 0.94, (x0, y0, rot, _i, e) => {
      const t = 1 - e * e, x = x0 + px * t, y = y0 + py * t;
      const r = s * (0.01 + rnd() * rnd() * 0.034), l = lit(x, y);
      const c = mix([178, 200, 222], [255, 255, 255], clamp(l * 1.25));
      blobPath(g, x + r * 0.25, y + r * 0.35, r * 1.05, r * 0.9, rnd, 0.35, 7, rot);
      g.fillStyle = 'rgba(80,115,155,0.22)';
      g.fill();
      blobPath(g, x, y, r, r * 0.8, rnd, 0.4, 7, rot);
      g.fillStyle = lin(g, x - r, y - r, x + r, y + r, [0, col(tone(c, 0.7))], [0.5, col(c)], [1, col(mix(c, [160, 186, 214], 0.45))]);
      g.fill();
    }, 0.62);
    // Shaved flakes: thin slivers, some clear, some bright
    scatter(2000, rnd, R * 1.02, R * 0.98, (x0, y0, rot, _i, e) => {
      const x = x0 + px * (1 - e * e), y = y0 + py * (1 - e * e), len = s * (0.003 + rnd() * 0.009), v = rnd();
      g.save();
      g.translate(x, y);
      g.rotate(rot);
      g.beginPath();
      g.moveTo(-len, 0);
      g.lineTo(0, -len * 0.45);
      g.lineTo(len, len * 0.1);
      g.lineTo(-len * 0.1, len * 0.4);
      g.closePath();
      g.fillStyle = v > 0.3 ? `rgba(255,255,255,${0.45 + v * 0.45})` : `rgba(110,148,188,${0.18 + v * 0.5})`;
      g.fill();
      g.restore();
    }, 0.62);
    dome(g, 0, 0, R, 0.3, 0.14);
    shade(g, R * 0.42, R * 0.46, R * 0.5, R * 0.4, 0.09, 0.7);
    gloss(g, px, py, R * 0.36, R * 0.3, -0.6, 0.65);
    // Crystal sparkle: four-point glints
    scatter(26, rnd, R * 0.85, R * 0.82, (x, y) => {
      const r = s * (0.008 + rnd() * 0.014);
      gloss(g, x, y, r * 1.6, r * 0.22, 0, 1);
      gloss(g, x, y, r * 1.6, r * 0.22, Math.PI / 2, 1);
      gloss(g, x, y, r * 0.6, r * 0.6, 0, 1);
    });
  }, { blur: 0.05, dx: 0.02, dy: 0.03, a: 0.4 });
}, { group: 'cooked' });

register('ikan_bakar', (ctx, s, o) => {
  const { rnd, d } = o;
  const k = wet(d), grilled = clamp(d);
  layer(ctx, s, (g) => {
    g.rotate(-0.1);
    // Banana leaf, scorched along the edges
    const lw = s * 0.4, lh = s * 0.215;
    const leafC = cooked([66, 146, 56], [74, 104, 40], [40, 32, 20], d);
    const leafPath = () => {
      const q = rng(12), e = () => (q() - 0.5) * s * 0.014;
      g.beginPath();
      for (let i = 0; i <= 22; i++) g.lineTo(lerp(-lw, lw, i / 22), -lh + e());
      for (let i = 0; i <= 12; i++) g.lineTo(lw + e(), lerp(-lh, lh, i / 12));
      for (let i = 0; i <= 22; i++) g.lineTo(lerp(lw, -lw, i / 22), lh + e());
      for (let i = 0; i <= 12; i++) g.lineTo(-lw + e(), lerp(lh, -lh, i / 12));
      g.closePath();
    };
    leafPath();
    g.fillStyle = lin(g, -lw, -lh, lw, lh, [0, col(tone(leafC, 0.14))], [0.5, col(leafC)], [1, col(tone(leafC, -0.32))]);
    g.fill();
    g.save();
    g.clip();
    for (let i = -34; i <= 34; i++) {
      const x = (i / 34) * lw * 1.15;
      g.strokeStyle = i % 2 ? 'rgba(210,235,150,0.22)' : 'rgba(10,30,5,0.25)';
      g.lineWidth = s * 0.004;
      g.beginPath();
      g.moveTo(x, -lh * 1.2);
      g.lineTo(x + s * 0.03, lh * 1.2);
      g.stroke();
    }
    for (let i = 0; i < 44; i++) {
      const a = rnd() * TAU, r = s * (0.03 + rnd() * 0.045);
      shade(g, clamp(Math.cos(a) * 1.5, -1, 1) * lw, clamp(Math.sin(a) * 1.5, -1, 1) * lh, r, r * 0.7, 0.85 * grilled, a);
    }
    g.restore();

    // Fish. Unit = half its length; nose at -1, tail tips at +1.
    const L = s * 0.4;
    const P = (x, y) => [x * L, y * L];
    const back = cooked([62, 92, 110], [112, 58, 24], [22, 15, 11], d);
    const side = cooked([182, 196, 202], [196, 122, 52], [48, 30, 20], d);
    const belly = cooked([236, 240, 238], [226, 172, 98], [66, 44, 30], d);
    const fin = cooked([128, 136, 128], [120, 66, 28], [22, 15, 11], d);
    const body = () => {
      g.beginPath();
      g.moveTo(...P(-0.98, 0.03));
      g.bezierCurveTo(...P(-0.86, -0.17), ...P(-0.62, -0.37), ...P(-0.26, -0.38));
      g.bezierCurveTo(...P(0.14, -0.38), ...P(0.42, -0.17), ...P(0.7, -0.075));
      g.lineTo(...P(0.72, 0.075));
      g.bezierCurveTo(...P(0.4, 0.2), ...P(0.14, 0.36), ...P(-0.22, 0.36));
      g.bezierCurveTo(...P(-0.6, 0.35), ...P(-0.86, 0.2), ...P(-0.98, 0.03));
      g.closePath();
    };
    const finShape = (pts, rays) => {
      g.beginPath();
      g.moveTo(...P(...pts[0]));
      for (let i = 1; i < pts.length; i += 2) g.quadraticCurveTo(...P(...pts[i]), ...P(...pts[i + 1]));
      g.closePath();
      g.fillStyle = col(fin);
      g.fill();
      g.save();
      g.clip();
      g.lineWidth = s * 0.0035;
      for (const [a, b, c, e] of rays) {
        g.strokeStyle = col(tone(fin, -0.4), 0.7);
        g.beginPath();
        g.moveTo(...P(a, b));
        g.lineTo(...P(c, e));
        g.stroke();
      }
      g.restore();
    };
    const ray = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));
    lift(g, s * 0.03, 0.55, () => {
      finShape([[0.64, -0.06], [0.84, -0.12], [1.03, -0.3], [0.94, -0.06], [0.9, 0.0], [0.94, 0.08], [1.02, 0.3], [0.82, 0.12], [0.64, 0.06]], ray(15, (t) => [0.66, lerp(-0.04, 0.04, t), 1.04, lerp(-0.32, 0.32, t)]));
      finShape([[-0.4, -0.34], [-0.2, -0.52], [-0.06, -0.47], [0.1, -0.34], [0.34, -0.23]], ray(12, (t) => [lerp(-0.4, 0.3, t), -0.25, lerp(-0.2, 0.45, t), -0.55]));
      finShape([[0.08, 0.28], [0.2, 0.44], [0.32, 0.36], [0.36, 0.24], [0.4, 0.18]], ray(8, (t) => [lerp(0.08, 0.38, t), 0.2, lerp(0.2, 0.48, t), 0.46]));
      body();
      g.fillStyle = lin(g, 0, -0.38 * L, 0, 0.36 * L, [0, col(back)], [0.3, col(mix(back, side, 0.7))], [0.55, col(side)], [0.85, col(belly)], [1, col(tone(belly, -0.35))]);
      g.fill();
    });
    g.save();
    body();
    g.clip();
    texture(g, -L, -L * 0.5, L * 2, L, noiseTex(256, 51, 20, 14, 2.4), 0.55, 'soft-light');
    // Scales
    g.lineWidth = s * 0.002;
    for (let i = 0; i < 24; i++) for (let j = -7; j <= 7; j++) {
      const x = (-0.42 + i * 0.047 + (j & 1) * 0.023) * L, y = j * 0.046 * L;
      g.strokeStyle = j < 1 ? 'rgba(20,16,10,0.22)' : 'rgba(90,60,30,0.2)';
      g.beginPath();
      g.arc(x, y, L * 0.03, -1.3, 1.3);
      g.stroke();
    }
    // Blisters
    scatter(120, rnd, L * 0.95, L * 0.36, (x, y) => {
      const r = s * (0.004 + rnd() * 0.01);
      fillEl(g, x, y, r, r * 0.8, 0, col(tone(side, -0.6), 0.4 * grilled));
      fillEl(g, x - r * 0.25, y - r * 0.3, r * 0.6, r * 0.45, 0, col(tone(belly, 0.25), 0.45 * grilled));
    });
    // Sambal rubbed over the body: overlapping smears, thin at the edges so the skin shows
    const sam = cooked([206, 52, 28], [138, 30, 12], [34, 13, 9], d);
    const inBody = () => { const x = (rnd() - 0.42) * 1.05; return [x * L, (rnd() - 0.5) * L * (0.6 - Math.max(0, x) * 0.62)]; };
    for (let i = 0; i < 46; i++) {
      const [x, y] = inBody(), r = L * (0.06 + rnd() * 0.1), rot = (rnd() - 0.5) * 0.7;
      blobPath(g, x, y, r * 1.5, r * 0.62, rnd, 0.35, 10, rot);
      g.fillStyle = col(vary(sam, rnd, 0.12), 0.34);
      g.fill();
    }
    for (let i = 0; i < 520; i++) {
      const [x, y] = inBody(), v = rnd(), r = s * (0.003 + v * 0.0075), rot = rnd() * 3;
      if (v > 0.9) fillEl(g, x, y, s * 0.0055, s * 0.004, rot, col(cooked([250, 226, 150], [236, 190, 104], [60, 36, 20], d), 0.85));
      else {
        fillEl(g, x + r * 0.35, y + r * 0.45, r, r * 0.7, rot, col(tone(sam, -0.65), 0.5));
        fillEl(g, x, y, r, r * 0.7, rot, col(mix(sam, [226, 84, 24], rnd() * 0.5 * (2 - d) * 0.6), 0.9));
      }
    }
    // Char lines from the grill bars, both ways
    for (const [dir, a] of [[0.42, 0.95], [-0.42, 0.6]]) {
      for (let i = -6; i <= 6; i++) {
        const x = i * 0.17 * L + rnd() * L * 0.03;
        g.lineCap = 'round';
        for (const [w, al] of [[0.06, 0.3], [0.03, 0.75]]) {
          g.strokeStyle = `rgba(20,8,3,${al * a * clamp(d * 1.05)})`;
          g.lineWidth = L * w;
          g.beginPath();
          g.moveTo(x - dir * L * 0.42, -L * 0.42);
          g.lineTo(x + dir * L * 0.42, L * 0.42);
          g.stroke();
        }
      }
    }
    g.restore();
    // Three deep cuts; the flesh has opened up
    for (const x of [-0.26, 0.02, 0.28]) {
      const h = 0.24 - Math.abs(x) * 0.18, c = cooked([222, 178, 168], [240, 208, 160], [60, 42, 30], d);
      const cut = (w, q) => {
        g.beginPath();
        g.moveTo(...P(x - 0.08 * q, -h * q));
        g.quadraticCurveTo(...P(x + w, -0.03), ...P(x + 0.08 * q, h * q));
        g.quadraticCurveTo(...P(x - w, 0.03), ...P(x - 0.08 * q, -h * q));
      };
      cut(0.085, 1);
      g.fillStyle = col(cooked([120, 40, 32], [52, 16, 7], [12, 7, 6], d));
      g.fill();
      cut(0.04, 0.86);
      g.fillStyle = lin(g, (x - 0.04) * L, 0, (x + 0.05) * L, 0, [0, col(tone(c, -0.45))], [0.7, col(c)], [1, col(tone(c, -0.15))]);
      g.fill();
      for (let i = 0; i < 9; i++) fillEl(g, (x + (rnd() - 0.5) * 0.07) * L, (rnd() - 0.5) * h * 1.5 * L, s * 0.006, s * 0.004, rnd() * 3, col(sam, 0.85));
    }
    // Head: gill cover, mouth, eye
    g.strokeStyle = col(tone(back, -0.5), 0.75);
    g.lineCap = 'round';
    g.lineWidth = s * 0.007;
    g.beginPath();
    g.moveTo(...P(-0.56, -0.24));
    g.quadraticCurveTo(...P(-0.41, 0.02), ...P(-0.58, 0.25));
    g.stroke();
    g.strokeStyle = `rgba(255,240,210,${0.35 * k})`;
    g.lineWidth = s * 0.004;
    g.beginPath();
    g.moveTo(...P(-0.575, -0.2));
    g.quadraticCurveTo(...P(-0.44, 0.02), ...P(-0.595, 0.21));
    g.stroke();
    g.strokeStyle = col(tone(back, -0.6), 0.8);
    g.beginPath();
    g.moveTo(...P(-0.97, 0.04));
    g.lineTo(...P(-0.83, 0.075));
    g.stroke();
    const [ex, ey] = P(-0.755, -0.055), er = L * 0.052;
    fillEl(g, ex, ey, er * 1.25, er * 1.2, 0, col(tone(back, -0.45)));
    fillEl(g, ex, ey, er, er, 0, col(cooked([236, 226, 170], [246, 240, 226], [84, 70, 56], d)));
    fillEl(g, ex, ey, er * 0.55, er * 0.55, 0, col(cooked([14, 16, 20], [190, 180, 164], [30, 24, 20], d)));
    gloss(g, ex - er * 0.3, ey - er * 0.35, er * 0.4, er * 0.3, 0, k);
    // Pectoral fin
    finShape([[-0.5, 0.05], [-0.34, 0.03], [-0.24, 0.14], [-0.38, 0.16], [-0.5, 0.05]], ray(6, (t) => [-0.5, 0.05, -0.24, lerp(0.02, 0.2, t)]));
    gloss(g, -L * 0.5, -L * 0.24, L * 0.26, L * 0.04, -0.42, 0.6 * k);
    gloss(g, L * 0.45, -L * 0.1, L * 0.18, L * 0.025, 0.35, 0.5 * k);
    glints(g, rnd, 13, L * 0.6, L * 0.34, s * 0.018, 0.7 * k);
    scorch(g, rng(9), lw, lh, d);
  }, SOFT);
}, { group: 'cooked', cook: true });

register('jagung_bakar', (ctx, s, o) => {
  const { rnd, d } = o;
  const yellow = cooked([248, 228, 138], [246, 178, 34], [40, 24, 13], d);
  const k = wet(d);
  layer(ctx, s, (g) => {
    g.rotate(-0.32);
    const x0 = -s * 0.25, x1 = s * 0.41, H = s * 0.15;
    // Husk peeled back over the stalk
    const husk = cooked([150, 186, 92], [170, 150, 78], [40, 28, 18], d);
    strand(g, -s * 0.41, s * 0.0, x0, 0, 0.02, s * 0.055, tone(husk, 0.1), 0.25 * k);
    [[0.5, 0.17, 0.07], [-0.52, 0.18, 0.07], [0.24, 0.19, 0.06], [-0.22, 0.2, 0.062], [0.02, 0.19, 0.055]].forEach(([a, len, wd], i) =>
      leaf(g, x0 + s * 0.045, a * s * 0.05, s * len, s * wd, Math.PI + a, vary(tone(husk, i * 0.06), rnd, 0.06), 0.25 * k, 0.1));
    // Radius along the cob: full at the stalk, rounding off at the tip
    const rad1 = (t) => H * (1 - 0.3 * Math.pow(1 - clamp(t / 0.2), 2)) * Math.sqrt(1 - Math.pow(clamp((t - 0.45) / 0.57), 2.6)) ;
    g.beginPath();
    for (let i = 0; i <= 40; i++) g.lineTo(lerp(x0, x1, i / 40), -rad1(i / 40));
    for (let i = 40; i >= 0; i--) g.lineTo(lerp(x0, x1, i / 40), rad1(i / 40));
    g.closePath();
    g.fillStyle = col(tone(yellow, -0.5));
    g.fill();
    // Char spots: position along the cob and around it
    const spots = Array.from({ length: 19 }, () => [rnd(), (rnd() - 0.5) * 2.6, 0.022 + rnd() * 0.04, 0.4 + rnd() * 0.45]);
    const heat = clamp((d - 0.15) * 1.15) + clamp(d - 1) * 1.1;
    const rows = 9, cols = 25;
    for (let j = 0; j < rows; j++) {
      const th = ((j + 0.5) / rows - 0.5) * Math.PI * 0.98;
      for (let i = 0; i < cols; i++) {
        const t = (i + 0.5 + (j % 2) * 0.28) / (cols + 0.3), R = rad1(t);
        const x = lerp(x0, x1, t), y = Math.sin(th) * R, w = ((x1 - x0) / cols) * 0.53, h = Math.max(0.3, (R * Math.PI * Math.cos(th)) / rows * 0.56);
        let burn = 0;
        for (const [a, b, r, p] of spots) burn += p * Math.exp(-(((t - a) / r) ** 2 + ((th - b) / (r * 6)) ** 2));
        burn = clamp(burn * heat * (0.45 + rnd() * 1.0) + (heat > 0.5 ? 0.12 : 0));
        const c0 = vary(yellow, rnd, 0.1);
        const c = burn < 0.45 ? mix(c0, [198, 104, 20], burn / 0.45) : mix([198, 104, 20], [40, 20, 8], (burn - 0.45) / 0.55);
        roundRect(g, x - w, y - h, w * 2, h * 2, Math.min(w, h) * 0.75);
        g.fillStyle = rad(g, x - w * 0.35, y - h * 0.4, 0, x, y, Math.max(w, h) * 1.35, [0, col(tone(c, 0.42 * (1 - burn * 0.7)))], [0.45, col(c)], [1, col(tone(c, -0.42))]);
        g.fill();
        if (k > 0.1) gloss(g, x - w * 0.3, y - h * 0.4, w * 0.45, h * 0.28, 0, 0.75 * k * (1 - burn * 0.6));
      }
    }
    // Roundness of the cob: dark along the lower side
    g.save();
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = lin(g, 0, -H, 0, H, [0, 'rgba(60,25,0,0.22)'], [0.22, 'rgba(255,255,255,0.12)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(50,18,0,0.6)']);
    g.fillRect(x0, -H * 1.1, x1 - x0, H * 2.2);
    g.restore();
    // Husk collar in front of the first kernels
    [[2.6, 0.6], [3.14, 0], [-2.6, -0.6]].forEach(([a, y]) => leaf(g, x0 + s * 0.05, y * H, s * 0.13, s * 0.045, a, husk, 0.2 * k, 0.1));
    // Butter film
    const b = k * clamp(d * 1.4 - 0.2);
    gloss(g, -s * 0.06, -H * 0.5, s * 0.2, H * 0.13, 0, 0.55 * b);
    gloss(g, s * 0.2, -H * 0.42, s * 0.1, H * 0.1, 0.05, 0.5 * b);
    scorch(g, rng(9), s * 0.4, H, d);
  }, SOFT);
}, { group: 'cooked', cook: true });

register('kangkung_belacan', (ctx, s, o) => {
  const { rnd, d } = o;
  const green = cooked([142, 190, 104], [46, 104, 34], [24, 24, 15], d);
  const stem = cooked([190, 216, 140], [116, 156, 66], [48, 42, 26], d);
  const k = wet(d);
  layer(ctx, s, (g) => {
    const R = s * 0.38;
    // Thin sauce shows once it has cooked down
    blobPath(g, 0, 0, R * 0.96, R * 0.84, rnd, 0.07, 17);
    g.fillStyle = rad(g, 0, 0, 0, 0, 0, R * 1.05, [0, 'rgba(70,34,12,0.95)'], [0.85, col(cooked([120, 100, 50], [122, 62, 20], [20, 13, 9], d), 0.85)], [1, col(cooked([140, 120, 60], [176, 92, 26], [20, 13, 9], d), 0.45)]);
    g.fill();
    const stems = (n, q) => scatter(n, rnd, R * 0.62, R * 0.55, (x, y, rot) => {
      const len = R * (0.6 + rnd() * 0.6), c = vary(tone(stem, q), rnd, 0.08);
      curl(g, x, y, rot, len, s * (0.02 + rnd() * 0.01), c, rnd, 0.42 * k, 0.12);
      // Hollow cut end
      const ex = x + Math.cos(rot) * len * 0.5, ey = y + Math.sin(rot) * len * 0.5;
      if (rnd() > 0.6) { fillEl(g, ex, ey, s * 0.014, s * 0.011, rot, col(tone(c, 0.25))); fillEl(g, ex, ey, s * 0.007, s * 0.005, rot, col(tone(c, -0.6))); }
    }, 0.7);
    // Wilted leaf: long, limp, folded over itself, with a wet crease
    const wilt = (x, y, rot, c) => {
      const len = s * (0.17 + rnd() * 0.12), wid = s * (0.032 + rnd() * 0.026);
      leaf(g, x - Math.cos(rot) * len * 0.5, y - Math.sin(rot) * len * 0.5, len, wid, rot, c, 0.55 * k, (rnd() - 0.5) * 0.5);
      if (rnd() > 0.45) leaf(g, x, y, len * 0.5, wid * 0.8, rot + (rnd() - 0.5) * 1.8, tone(c, -0.2), 0.4 * k, 0.3);
    };
    for (let pass = 0; pass < 3; pass++) {
      stems(pass ? 7 : 14, -0.3 + pass * 0.16);
      scatter(pass ? 23 : 32, rnd, R * 0.8, R * 0.7, (x, y, rot) => wilt(x, y, rot, vary(tone(green, -0.32 + pass * 0.18), rnd, 0.1)), 0.7);
    }
    stems(4, 0.05);
    // Pounded chilli, belacan and garlic clinging on top
    scatter(70, rnd, R * 0.82, R * 0.72, (x, y, rot, i) => {
      const r = s * (0.005 + rnd() * 0.008);
      const c = i % 3 === 0 ? [240, 214, 150] : i % 3 === 1 ? [196, 34, 20] : [120, 58, 26];
      crumb(g, x, y, r, rot, vary(cooked(tone(c, 0.1), c, [34, 20, 14], d), rnd, 0.12), rnd);
    });
    scatter(15, rnd, R * 0.72, R * 0.62, (x, y, rot) => {
      const len = s * (0.03 + rnd() * 0.03);
      strand(g, x, y, x + Math.cos(rot) * len, y + Math.sin(rot) * len, 0.3, s * 0.016, cooked([222, 48, 32], [204, 32, 20], [48, 18, 13], d), 0.55 * k);
    });
    volume(g, R, d, 0.08, 0.32);
    glints(g, rnd, 14, R, R * 0.9, s * 0.02, 0.6 * k * clamp(d * 1.6));
    scorch(g, rng(9), R, R, d);
  }, SOFT);
}, { group: 'cooked', cook: true });

register('keropok_goreng', (ctx, s, o) => {
  const { rnd, d } = o;
  const skin = cooked([196, 182, 162], [200, 128, 56], [40, 24, 15], d);
  const inside = cooked([206, 196, 182], [214, 194, 164], [66, 48, 36], d);
  const k = wet(d);
  // One slanted chunk lying along x, cut face on the right.
  const chunk = (g, x, y, rot, len, r) => {
    const slant = 0.55;
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    const seed = (rnd() * 1e9) | 0;
    const body = () => {
      const q = rng(seed), j = () => 1 + (q() - 0.5) * 0.12;
      g.beginPath();
      g.moveTo(-len - r * slant, -r * 0.9);
      for (let i = 1; i <= 5; i++) g.quadraticCurveTo(lerp(-len, len, (i - 0.5) / 5) - r * slant, -r * 1.06 * j(), lerp(-len, len, i / 5) - r * slant, -r * j());
      g.lineTo(len + r * slant, r * 0.96);
      for (let i = 1; i <= 5; i++) g.quadraticCurveTo(lerp(len, -len, (i - 0.5) / 5) + r * slant, r * 1.06 * j(), lerp(len, -len, i / 5) + r * slant * (1 - i / 5), r * j());
      g.quadraticCurveTo(-len - r * 0.75, r * 0.3, -len - r * slant, -r * 0.9);
      g.closePath();
    };
    lift(g, s * 0.026, 0.5, () => {
      body();
      // Light comes from the top-left of the picture whatever way the chunk points
      const up = Math.cos(rot) + Math.sin(rot) * -0.6 > 0 ? 1 : -1;
      g.fillStyle = lin(g, 0, -r * up, 0, r * up, [0, col(tone(skin, -0.12))], [0.28, col(tone(skin, 0.2))], [0.6, col(skin)], [1, col(tone(skin, -0.5))]);
      g.fill();
    });
    g.save();
    body();
    g.clip();
    texture(g, -len * 1.6, -r * 1.2, len * 3.2, r * 2.4, noiseTex(256, 81, 14, 9, 2.4), 0.7, 'soft-light');
    // Fried wrinkles across the skin, plus blisters
    for (let i = 0; i < 30; i++) {
      const wx = lerp(-len * 1.2, len * 1.1, rnd()), wy = (rnd() - 0.5) * r * 1.6, h = r * (0.08 + rnd() * 0.26), b = (rnd() - 0.5) * r * 0.5;
      for (const [off, style] of [[0, col(tone(skin, -0.6), 0.34 * clamp(0.25 + d))], [r * 0.07, col(tone(skin, 0.4), 0.26 * clamp(0.25 + d * 0.6))]]) {
        g.strokeStyle = style;
        g.lineWidth = r * 0.055;
        g.beginPath();
        g.moveTo(wx + off, wy - h);
        g.quadraticCurveTo(wx + b + off, wy, wx + off + b * 0.3, wy + h);
        g.stroke();
      }
    }
    for (let i = 0; i < 26; i++) {
      const q = r * (0.05 + rnd() * 0.1), bx = (rnd() - 0.5) * 2.2 * len, by = (rnd() - 0.5) * 1.8 * r;
      fillEl(g, bx + q * 0.3, by + q * 0.4, q, q * 0.8, 0, col(tone(skin, -0.55), 0.4));
      fillEl(g, bx, by, q, q * 0.8, 0, col(tone(skin, 0.18), 0.5));
    }
    g.restore();
    // Cut face
    const fx = len + r * 0.02;
    ellipse(g, fx, 0, r * 0.46, r * 1.03, -slant * 0.9);
    g.fillStyle = col(tone(skin, -0.3));
    g.fill();
    ellipse(g, fx + r * 0.02, 0, r * 0.38, r * 0.9, -slant * 0.9);
    g.fillStyle = rad(g, fx - r * 0.1, -r * 0.3, 0, fx, 0, r, [0, col(tone(inside, 0.2))], [0.7, col(inside)], [1, col(mix(inside, skin, 0.5))]);
    g.fill();
    g.save();
    g.clip();
    for (let i = 0; i < 42; i++) {
      const q = r * (0.025 + rnd() * 0.06);
      fillEl(g, fx + (rnd() - 0.5) * r * 0.8, (rnd() - 0.5) * r * 1.8, q, q * 0.8, 0, rnd() > 0.45 ? col(tone(inside, -0.42), 0.6) : col(tone(inside, 0.4), 0.7));
    }
    g.restore();
    if (k > 0.05) {
      gloss(g, -len * 0.3, -r * 0.45, len * 0.6, r * 0.14, 0.02, 0.6 * k * clamp(d * 1.5));
      gloss(g, len * 0.4, -r * 0.35, len * 0.2, r * 0.1, 0.02, 0.5 * k * clamp(d * 1.5));
    }
    g.restore();
  };
  layer(ctx, s, (g) => {
    const r = s * 0.08;
    [[-0.17, -0.23, 0.3, 0.12], [0.17, -0.2, -0.3, 0.125], [0.23, 0.05, 0.95, 0.115], [-0.25, 0.04, -0.95, 0.12], [0.1, 0.25, 0.08, 0.125], [-0.17, 0.23, 0.45, 0.11], [-0.03, 0.0, -0.4, 0.13]].forEach(([x, y, rot, len]) =>
      chunk(g, x * s, y * s, rot, len * s, r * (0.94 + rnd() * 0.12)));
    volume(g, s * 0.42, d, 0.06, 0.18);
    scorch(g, rng(9), s * 0.4, s * 0.4, d);
  }, SOFT);
}, { group: 'cooked', cook: true });

// Loose nest: loops of noodle around several off-centre points, tightest on top.
function nest(g, s, o, R, w, c, loops, sheen) {
  const { rnd } = o;
  // First pass: long loops that make the round outline. Then tighter ones, off-centre, on top.
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < loops[pass]; i++) {
      const a = rnd() * TAU, r = R * (pass ? 0.2 + rnd() * 0.36 : 0.42 + rnd() * 0.3);
      const off = (R * 0.9 - r) * Math.sqrt(rnd());
      coil(g, Math.cos(a) * off, Math.sin(a) * off * 0.94, r, 0.6 + rnd() * 0.4, rnd() * TAU, rnd() * TAU, 1.4 + rnd() * 2.6, w * (0.92 + rnd() * 0.16),
        vary(tone(c, -0.26 + pass * 0.13), rnd, 0.035), sheen * (0.35 + pass * 0.32));
    }
  }
}

register('laksa_rebus', (ctx, s, o) => {
  const { rnd, d } = o;
  const c = cooked([228, 220, 200], [250, 245, 230], [58, 42, 28], d), k = wet(d);
  layer(ctx, s, (g) => {
    const R = s * 0.4;
    blobPath(g, 0, 0, R * 0.74, R * 0.7, rnd, 0.08, 14);
    g.fillStyle = col(cooked([150, 136, 112], [152, 142, 120], [18, 13, 10], d));
    g.fill();
    nest(g, s, o, R, s * lerp(0.032, 0.042, clamp(d)), c, [58, 40, 24], 0.75 * k * lerp(0.4, 1, clamp(d)));
    volume(g, R, d, 0.1, 0.26);
    glints(g, rnd, 12, R, R, s * 0.024, 0.8 * k * clamp(d * 1.4));
    scorch(g, rng(9), R, R, d);
  }, SOFT);
}, { group: 'cooked', cook: true });

register('mi_celur', (ctx, s, o) => {
  const { rnd, d } = o;
  const c = cooked([238, 206, 112], [250, 204, 72], [62, 42, 22], d), k = wet(d);
  layer(ctx, s, (g) => {
    const R = s * 0.4;
    blobPath(g, 0, 0, R * 0.74, R * 0.7, rnd, 0.08, 14);
    g.fillStyle = col(cooked([140, 104, 40], [134, 88, 18], [18, 12, 8], d));
    g.fill();
    nest(g, s, o, R, s * lerp(0.024, 0.03, clamp(d)), c, [80, 54, 30], 0.7 * k * lerp(0.4, 1, clamp(d)));
    scatter(17, rnd, R * 0.56, R * 0.52, (x, y, rot) => sprout(g, x, y, rot, s * 1.1, d, rnd));
    // Some noodles back over the sprouts
    for (let i = 0; i < 8; i++) coil(g, (rnd() - 0.5) * R * 0.7, (rnd() - 0.5) * R * 0.7, R * (0.25 + rnd() * 0.25), 0.7, rnd() * 6, rnd() * 6, 1.4 + rnd() * 1.6, s * 0.029, vary(c, rnd, 0.04), 0.7 * k);
    volume(g, R, d, 0.1, 0.26);
    glints(g, rnd, 12, R, R, s * 0.02, 0.8 * k * clamp(d * 1.4));
    scorch(g, rng(9), R, R, d);
  }, SOFT);
}, { group: 'cooked', cook: true });

// ---------- batch foods ----------
register('ayam_kukus', (ctx, s, o) => {
  const { rnd, amount } = o;
  const skinFill = (g, x, y, r) => rad(g, x - r * 0.4, y - r * 0.5, r * 0.05, x, y, r * 1.15, [0, '#fdf5dc'], [0.5, '#f4e3b8'], [0.85, '#e4c98f'], [1, '#c4a062']);
  // Pores and stretched skin sheen inside the current clip
  const detail = (g, x, y, rx, ry) => {
    texture(g, x - rx, y - ry, rx * 2, ry * 2, noiseTex(256, 91, 30, 24, 2), 0.55, 'soft-light');
    texture(g, x - rx, y - ry, rx * 2, ry * 2, noiseTex(256, 92, 6, 5, 1.6), 0.3, 'soft-light');
    scatter(6, rnd, rx * 0.8, ry * 0.7, (a, b, rot) => {
      g.save();
      g.translate(x + a, y + b);
      g.rotate(rot);
      g.scale(1, 0.5);
      g.fillStyle = rad(g, 0, 0, 0, 0, 0, s * 0.075, [0, 'rgba(232,176,72,0.38)'], [1, 'rgba(232,176,72,0)']);
      ellipse(g, 0, 0, s * 0.075, s * 0.075);
      g.fill();
      g.restore();
    });
    scatter(90, rnd, rx, ry, (a, b) => {
      fillEl(g, x + a + s * 0.002, y + b + s * 0.002, s * 0.0036, s * 0.003, 0, 'rgba(160,112,50,0.3)');
      fillEl(g, x + a, y + b, s * 0.003, s * 0.0025, 0, 'rgba(255,250,228,0.55)');
    });
  };
  const leg = (g) => {
    // Thigh running into a drumstick with the bone showing
    const path = () => {
      g.beginPath();
      g.moveTo(-s * 0.215, -s * 0.05);
      g.bezierCurveTo(-s * 0.2, -s * 0.13, -s * 0.13, -s * 0.15, -s * 0.05, -s * 0.135);
      g.bezierCurveTo(s * 0.0, -s * 0.13, s * 0.03, -s * 0.115, s * 0.06, -s * 0.09);
      g.bezierCurveTo(s * 0.12, -s * 0.05, s * 0.18, -s * 0.05, s * 0.235, -s * 0.032);
      g.quadraticCurveTo(s * 0.26, 0, s * 0.23, s * 0.03);
      g.bezierCurveTo(s * 0.14, s * 0.05, s * 0.1, s * 0.085, s * 0.03, s * 0.115);
      g.bezierCurveTo(-s * 0.06, s * 0.15, -s * 0.15, s * 0.135, -s * 0.19, s * 0.09);
      g.quadraticCurveTo(-s * 0.225, s * 0.02, -s * 0.215, -s * 0.05);
      g.closePath();
    };
    lift(g, s * 0.03, 0.45, () => {
      g.lineCap = 'round';
      g.lineWidth = s * 0.03;
      g.strokeStyle = '#e9dcc0';
      g.beginPath();
      g.moveTo(s * 0.2, 0);
      g.lineTo(s * 0.285, s * 0.004);
      g.stroke();
      path();
      g.fillStyle = skinFill(g, s * 0.0, 0, s * 0.27);
      g.fill();
    });
    fillEl(g, s * 0.292, -s * 0.009, s * 0.017, s * 0.014, 0, '#f3e9d2');
    fillEl(g, s * 0.29, s * 0.014, s * 0.016, s * 0.013, 0, '#d8c6a2');
    g.save();
    path();
    g.clip();
    detail(g, 0, 0, s * 0.24, s * 0.15);
    // Cut end where the thigh left the body: white meat, bone in the middle
    blobPath(g, -s * 0.205, s * 0.015, s * 0.034, s * 0.092, rng(4), 0.12, 11, 0.12);
    g.fillStyle = 'rgba(150,104,56,0.5)';
    g.fill();
    blobPath(g, -s * 0.21, s * 0.015, s * 0.031, s * 0.086, rng(4), 0.12, 11, 0.12);
    g.fillStyle = lin(g, -s * 0.23, 0, -s * 0.175, 0, [0, '#e2cba8'], [1, '#fbf2e2']);
    g.fill();
    for (let i = 0; i < 14; i++) strand(g, -s * 0.22, s * (-0.055 + i * 0.011), -s * (0.185 + rnd() * 0.01), s * (-0.055 + i * 0.011), 0.1, s * 0.003, [226, 200, 166], 0.3);
    fillEl(g, -s * 0.2, s * 0.012, s * 0.011, s * 0.017, 0.1, '#d9a58c');
    fillEl(g, -s * 0.201, s * 0.01, s * 0.007, s * 0.012, 0.1, '#f3e6d0');
    // Crease between thigh and drumstick, pink at the joint
    shade(g, s * 0.05, 0, s * 0.026, s * 0.12, 0.13, 0.1);
    g.strokeStyle = 'rgba(150,96,44,0.16)';
    g.lineWidth = s * 0.006;
    g.beginPath();
    g.moveTo(s * 0.055, -s * 0.12);
    g.quadraticCurveTo(s * 0.015, -s * 0.01, s * 0.07, s * 0.1);
    g.stroke();
    // Loose skin gathers in faint folds near the bone
    for (let i = 0; i < 4; i++) {
      const fx = s * (0.18 + i * 0.013 + rnd() * 0.006);
      g.strokeStyle = i % 2 ? 'rgba(255,250,226,0.4)' : 'rgba(150,104,48,0.2)';
      g.lineWidth = s * 0.004;
      g.beginPath();
      g.moveTo(fx, -s * 0.05);
      g.quadraticCurveTo(fx + s * 0.014, 0, fx - s * 0.004, s * 0.05);
      g.stroke();
    }
    gloss(g, -s * 0.1, -s * 0.07, s * 0.075, s * 0.026, -0.3, 0.95);
    gloss(g, s * 0.13, -s * 0.032, s * 0.055, s * 0.011, 0.2, 0.85);
    gloss(g, -s * 0.03, s * 0.03, s * 0.035, s * 0.012, -0.5, 0.5);
    g.restore();
  };
  const breast = (g) => {
    const path = () => {
      g.beginPath();
      g.moveTo(-s * 0.22, s * 0.02);
      g.bezierCurveTo(-s * 0.2, -s * 0.1, -s * 0.06, -s * 0.155, s * 0.06, -s * 0.13);
      g.bezierCurveTo(s * 0.17, -s * 0.105, s * 0.21, -s * 0.03, s * 0.195, s * 0.04);
      g.bezierCurveTo(s * 0.17, s * 0.125, s * 0.04, s * 0.14, -s * 0.05, s * 0.115);
      g.bezierCurveTo(-s * 0.13, s * 0.095, -s * 0.2, s * 0.08, -s * 0.22, s * 0.02);
      g.closePath();
    };
    lift(g, s * 0.03, 0.45, () => {
      path();
      g.fillStyle = skinFill(g, 0, 0, s * 0.22);
      g.fill();
    });
    g.save();
    path();
    g.clip();
    detail(g, 0, 0, s * 0.22, s * 0.15);
    // Breastbone ridge
    shade(g, -s * 0.02, -s * 0.03, s * 0.17, s * 0.022, 0.1, -0.12);
    gloss(g, -s * 0.06, -s * 0.075, s * 0.09, s * 0.02, -0.25, 0.9);
    g.restore();
    // Folded wing: two joints and a tip, each a tapered roll of skin
    const joint = (x0, y0, x1, y1, w0, w1) => {
      const a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a), ny = Math.cos(a);
      lift(g, s * 0.018, 0.4, () => {
        g.beginPath();
        g.arc(x0, y0, w0, a + Math.PI / 2, a - Math.PI / 2);
        g.quadraticCurveTo((x0 + x1) / 2 - nx * w1 * 0.9, (y0 + y1) / 2 - ny * w1 * 0.9, x1 - nx * w1, y1 - ny * w1);
        g.arc(x1, y1, w1, a - Math.PI / 2, a + Math.PI / 2);
        g.closePath();
        g.fillStyle = lin(g, x0 - w0, y0 - w0, x0 + w0, y0 + w0, [0, '#fdf4d8'], [0.5, '#f1dcaa'], [1, '#c9a462']);
        g.fill();
      });
      for (let i = 0; i < 16; i++) { const q = rnd(); fillEl(g, lerp(x0, x1, q) + (rnd() - 0.5) * w1, lerp(y0, y1, q) + (rnd() - 0.5) * w1, s * 0.0032, s * 0.0026, 0, 'rgba(150,104,48,0.35)'); }
      gloss(g, lerp(x0, x1, 0.4) - w0 * 0.35, lerp(y0, y1, 0.4) - w0 * 0.4, w0 * 0.9, w0 * 0.24, a, 0.75);
    };
    joint(s * 0.17, s * 0.09, s * 0.215, s * 0.13, s * 0.02, s * 0.012);
    joint(s * 0.02, s * 0.105, s * 0.165, s * 0.09, s * 0.034, s * 0.026);
    joint(s * 0.13, -s * 0.0, s * 0.03, s * 0.1, s * 0.046, s * 0.032);
  };
  layer(ctx, s, (g) => {
    const J = lerp(0.7, 1, amount);
    blobPath(g, s * 0.01, s * 0.02, s * 0.36 * J, s * 0.29 * J, rnd, 0.06, 15);
    g.fillStyle = 'rgba(246,220,150,0.16)';
    g.fill();
    bevel(g, s * 0.006, s * 0.35, 0.6, 0.25);
    const n = amount < 0.34 ? 1 : amount < 0.75 ? 2 : 3;
    const put = (x, y, rot, k, fn) => {
      g.save();
      g.translate(x * s, y * s);
      g.rotate(rot);
      g.scale(k, k);
      fn(g);
      g.restore();
    };
    if (n === 1) put(-0.03, 0, -0.35, 1.05, leg);
    else {
      if (n === 3) put(0.12, -0.15, 0.3, 0.95, leg);
      put(0.08, 0.14, -0.1, 0.98, leg);
      put(-0.1, -0.03, -0.3, 1.02, breast);
    }
    glints(g, rnd, 5, s * 0.3, s * 0.26, s * 0.016, 0.6);
  }, SOFT);
}, STEPS);

register('kuah_dal', (ctx, s, o) => {
  const { rnd } = o;
  layer(ctx, s, (g) => {
    const R = s * 0.41 * lerp(0.62, 1, o.amount);
    pool(g, R, 14, { rim: 'rgba(226,160,30,0.75)', light: '#f2bf48', mid: '#e0a02c', deep: '#b97514' }, () => {
      // Split lentils, soft and half dissolved
      scatter(420, rnd, R, R * 0.95, (x, y, rot) => {
        const r = s * (0.009 + rnd() * 0.008), c = vary(rnd() > 0.5 ? [250, 206, 96] : [226, 158, 44], rnd, 0.1);
        fillEl(g, x + r * 0.25, y + r * 0.4, r, r * 0.75, rot, 'rgba(120,66,0,0.35)');
        fillEl(g, x, y, r, r * 0.72, rot, col(c, 0.85));
        fillEl(g, x - r * 0.25, y - r * 0.25, r * 0.4, r * 0.25, rot, 'rgba(255,240,190,0.55)');
      }, 0.5);
      // Carrot and potato
      scatter(9, rnd, R * 0.78, R * 0.74, (x, y, rot, i) => {
        const r = s * 0.026, c = i % 3 ? [232, 112, 26] : [244, 214, 130];
        g.save();
        g.translate(x, y);
        g.rotate(rot);
        lift(g, s * 0.008, 0.4, () => { roundRect(g, -r, -r * 0.75, r * 2, r * 1.5, r * 0.4); g.fillStyle = lin(g, -r, -r, r, r, [0, col(tone(c, 0.25))], [1, col(tone(c, -0.18))]); g.fill(); });
        g.restore();
        gloss(g, x - r * 0.3, y - r * 0.3, r * 0.45, r * 0.2, -0.6, 0.6);
      });
      // Sauce runs back over the edges of the solids
      scatter(16, rnd, R * 0.8, R * 0.8, (x, y, rot) => { blobPath(g, x, y, s * 0.03, s * 0.014, rnd, 0.3, 8, rot); g.fillStyle = 'rgba(226,164,46,0.5)'; g.fill(); });
      scatter(16, rnd, R * 0.9, R * 0.85, (x, y) => oilDrop(g, x, y, s * (0.008 + rnd() * 0.016), [240, 150, 20], 0.55));
      scatter(34, rnd, R * 0.8, R * 0.75, (x, y) => {
        const r = s * 0.0068;
        fillEl(g, x + r * 0.3, y + r * 0.4, r * 1.1, r, 0, 'rgba(80,40,0,0.4)');
        fillEl(g, x, y, r, r, 0, '#2a1a12');
        gloss(g, x - r * 0.3, y - r * 0.3, r * 0.5, r * 0.4, 0, 0.7);
      });
    });
    const k = R / (s * 0.41);
    leaf(g, -s * 0.12 * k, s * 0.02, s * 0.15 * k, s * 0.04 * k, -0.7, [58, 98, 32], 0.6);
    leaf(g, -s * 0.1 * k, s * 0.05, s * 0.14 * k, s * 0.036 * k, 0.35, [48, 86, 28], 0.6);
    // Dried chilli: wrinkled dark red pod with its cap
    const cx = s * 0.08 * k, cy = -s * 0.1 * k, w = s * 0.032 * k;
    strand(g, cx, cy, cx + s * 0.13 * k, cy + s * 0.1 * k, -0.25, w, [128, 22, 14], 0.4);
    strand(g, cx + s * 0.02 * k, cy + s * 0.03 * k, cx + s * 0.11 * k, cy + s * 0.1 * k, -0.25, w * 0.16, [70, 8, 6], 0);
    strand(g, cx, cy, cx - s * 0.035 * k, cy - s * 0.012 * k, 0.2, w * 0.36, [96, 74, 34], 0.3);
    dome(g, 0, 0, R, 0.1, 0.14);
    glints(g, rnd, 9, R, R, s * 0.028, 0.75);
  }, FLAT);
}, STEPS);

register('kuah_kacang', (ctx, s, o) => {
  const { rnd } = o;
  layer(ctx, s, (g) => {
    const R = s * 0.41 * lerp(0.62, 1, o.amount);
    // Red oil has split out and sits around the thick sauce
    pool(g, R, 22, { rim: 'rgba(196,58,8,0.85)', light: '#d4501a', mid: '#c4400f', deep: '#a02c08' }, () => {
      const body = (dx, dy) => blobPath(g, -R * 0.02 + dx, -R * 0.02 + dy, R * 0.86, R * 0.8, rng(5), 0.13, 16);
      body(s * 0.008, s * 0.012);
      g.fillStyle = 'rgba(70,14,0,0.5)';
      g.fill();
      body(0, 0);
      g.fillStyle = rad(g, -R * 0.3, -R * 0.3, 0, 0, 0, R * 0.9, [0, '#cf8a48'], [0.6, '#b56c30'], [1, '#8f4a1a']);
      g.fill();
      g.save();
      g.clip();
      texture(g, -R, -R, R * 2, R * 2, noiseTex(256, 72, 12, 10, 2), 0.6, 'soft-light');
      scatter(520, rnd, R * 0.86, R * 0.8, (x, y, rot) => {
        const v = rnd(), c = v > 0.62 ? [226, 178, 112] : v > 0.25 ? [186, 112, 52] : [128, 58, 24];
        crumb(g, x, y, s * (0.006 + rnd() * rnd() * 0.02), rot, vary(c, rnd, 0.12), rnd);
      }, 0.52);
      // Sauce film over the nuts, chilli flecks
      scatter(26, rnd, R * 0.8, R * 0.75, (x, y, rot) => { blobPath(g, x, y, s * 0.04, s * 0.018, rnd, 0.35, 8, rot); g.fillStyle = 'rgba(178,98,40,0.5)'; g.fill(); });
      scatter(46, rnd, R * 0.8, R * 0.76, (x, y, rot) => fillEl(g, x, y, s * 0.007, s * 0.0035, rot, 'rgba(176,24,8,0.8)'));
      g.restore();
      scatter(24, rnd, R * 0.8, R * 0.76, (x, y) => oilDrop(g, x, y, s * (0.007 + rnd() * 0.017), [204, 62, 10], 0.6), 0.35);
      for (let i = 0; i < 9; i++) {
        const a = i * 0.7 + rnd() * 0.4;
        gloss(g, Math.cos(a) * R * 0.88, Math.sin(a) * R * 0.84, s * 0.03, s * 0.007, a + Math.PI / 2, 0.7);
      }
    });
    dome(g, 0, 0, R, 0.12, 0.2);
    glints(g, rnd, 10, R, R, s * 0.022, 0.65);
  }, FLAT);
}, STEPS);

register('kuah_kari', (ctx, s, o) => {
  const { rnd } = o;
  layer(ctx, s, (g) => {
    const R = s * 0.42 * lerp(0.62, 1, o.amount);
    pool(g, R, 33, { rim: 'rgba(212,82,10,0.85)', light: '#d9883a', mid: '#c06a22', deep: '#8e3f0e' }, () => {
      // Coconut milk swirls
      for (let i = 0; i < 11; i++) {
        const a = rnd() * TAU, r = R * (0.2 + rnd() * 0.65);
        g.lineCap = 'round';
        g.lineWidth = s * (0.012 + rnd() * 0.026);
        g.strokeStyle = i % 3 ? 'rgba(240,178,104,0.13)' : 'rgba(110,40,6,0.12)';
        g.beginPath();
        g.ellipse((rnd() - 0.5) * R * 0.3, (rnd() - 0.5) * R * 0.3, r, r * 0.85, rnd(), a, a + 1 + rnd() * 1.8);
        g.stroke();
      }
      // Ground spice
      scatter(420, rnd, R, R * 0.95, (x, y, rot) => {
        const v = rnd();
        fillEl(g, x, y, s * (0.002 + v * 0.004), s * 0.002, rot, v > 0.6 ? 'rgba(90,30,4,0.55)' : 'rgba(250,196,110,0.45)');
      });
      // Red oil: big islands near the rim, beads everywhere
      scatter(15, rnd, R * 0.92, R * 0.86, (x, y, rot) => {
        blobPath(g, x, y, s * (0.03 + rnd() * 0.035), s * (0.014 + rnd() * 0.018), rnd, 0.25, 9, rot);
        g.fillStyle = 'rgba(190,46,6,0.4)';
        g.fill();
        g.strokeStyle = 'rgba(255,190,110,0.28)';
        g.lineWidth = s * 0.0025;
        g.stroke();
        gloss(g, x - s * 0.01, y - s * 0.008, s * 0.018, s * 0.006, rot, 0.6);
      }, 0.3);
      scatter(80, rnd, R * 0.95, R * 0.9, (x, y) => oilDrop(g, x, y, s * (0.004 + rnd() * rnd() * 0.016), [216, 62, 8], 0.6), 0.4);
    });
    const k = R / (s * 0.42);
    leaf(g, s * 0.03 * k, -s * 0.03 * k, s * 0.17 * k, s * 0.044 * k, 0.5, [56, 92, 30], 0.65);
    leaf(g, s * 0.03 * k, -s * 0.02 * k, s * 0.15 * k, s * 0.04 * k, 1.75, [44, 78, 26], 0.55);
    // Star anise
    g.save();
    g.translate(-s * 0.16 * k, -s * 0.12 * k);
    g.scale(k, k);
    for (let i = 0; i < 8; i++) leaf(g, 0, 0, s * 0.046, s * 0.013, i * TAU / 8 + 0.2, [112, 54, 24], 0.3, 0);
    fillEl(g, 0, 0, s * 0.008, s * 0.008, 0, '#3c1a0a');
    g.restore();
    dome(g, 0, 0, R, 0.1, 0.16);
    gloss(g, -R * 0.4, -R * 0.52, R * 0.3, R * 0.07, -0.65, 0.55);
    glints(g, rnd, 8, R, R, s * 0.024, 0.7);
  }, FLAT);
}, STEPS);

register('kuah_laksa', (ctx, s, o) => {
  const { rnd } = o;
  layer(ctx, s, (g) => {
    const R = s * 0.42 * lerp(0.62, 1, o.amount);
    pool(g, R, 47, { rim: 'rgba(168,86,44,0.75)', light: '#b8673a', mid: '#9c4e28', deep: '#713017' }, () => {
      // Cloudy broth: pale billows of dissolved fish
      scatter(46, rnd, R * 0.95, R * 0.9, (x, y, rot, i) => {
        const r = s * (0.04 + rnd() * 0.07);
        g.save();
        g.translate(x, y);
        g.rotate(rot);
        g.scale(1, 0.55);
        g.fillStyle = rad(g, 0, 0, 0, 0, 0, r, [0, i % 3 ? 'rgba(222,158,112,0.3)' : 'rgba(84,30,12,0.3)'], [1, 'rgba(160,90,50,0)']);
        ellipse(g, 0, 0, r, r);
        g.fill();
        g.restore();
      });
      scatter(420, rnd, R, R * 0.95, (x, y, rot) => {
        const v = rnd();
        fillEl(g, x, y, s * (0.002 + v * 0.005), s * 0.0024, rot, v > 0.7 ? 'rgba(180,36,16,0.6)' : v > 0.35 ? 'rgba(236,190,146,0.55)' : 'rgba(70,26,10,0.5)');
      });
      // Flaked mackerel: short parallel fibres in loose tufts, stained by the broth
      scatter(30, rnd, R * 0.84, R * 0.8, (x, y, rot) => {
        const c = vary([190, 122, 80], rnd, 0.12), cx = Math.cos(rot), sy = Math.sin(rot);
        shade(g, x + s * 0.004, y + s * 0.007, s * 0.04, s * 0.022, 0.32, rot);
        for (let i = 0; i < 9; i++) {
          const v = (i / 8 - 0.5) * s * 0.028 + (rnd() - 0.5) * s * 0.01, u = (rnd() - 0.5) * s * 0.028, len = s * (0.007 + rnd() * 0.014);
          const px = x + cx * u - sy * v, py = y + sy * u + cx * v, q = rot + (rnd() - 0.5) * 1.1;
          strand(g, px - Math.cos(q) * len, py - Math.sin(q) * len, px + Math.cos(q) * len, py + Math.sin(q) * len, (rnd() - 0.5) * 0.5, s * (0.006 + rnd() * 0.006), vary(c, rnd, 0.18), 0.06);
        }
        blobPath(g, x, y + s * 0.006, s * 0.036, s * 0.02, rnd, 0.35, 9, rot);
        g.fillStyle = 'rgba(166,86,48,0.42)';
        g.fill();
      }, 0.6);
      scatter(12, rnd, R * 0.8, R * 0.8, (x, y, rot) => { blobPath(g, x, y, s * 0.045, s * 0.016, rnd, 0.3, 9, rot); g.fillStyle = 'rgba(158,82,44,0.5)'; g.fill(); });
      // Chilli skin and shallot shreds
      scatter(16, rnd, R * 0.85, R * 0.8, (x, y, rot, i) => strand(g, x, y, x + Math.cos(rot) * s * 0.035, y + Math.sin(rot) * s * 0.035, 0.4, s * 0.008, i % 2 ? [188, 34, 18] : [206, 128, 128], 0.25));
    });
    const k = R / (s * 0.42);
    leaf(g, -s * 0.15 * k, s * 0.12 * k, s * 0.14 * k, s * 0.034 * k, -0.25, [72, 104, 40], 0.25);
    dome(g, 0, 0, R, 0.1, 0.16);
    gloss(g, -R * 0.38, -R * 0.48, R * 0.34, R * 0.11, -0.65, 0.32);
  }, FLAT);
}, STEPS);

register('nasi_minyak', (ctx, s, o) => {
  const { rnd } = o;
  layer(ctx, s, (g) => {
    const k = lerp(0.58, 1, o.amount), R = s * 0.4 * k;
    blobPath(g, 0, 0, R * 0.95, R * 0.89, rnd, 0.09, 14);
    g.fillStyle = '#d2a650';
    g.fill();
    const base = [253, 218, 136];
    scatter(Math.round(1500 * (0.35 + 0.65 * k * k)), rnd, R, R * 0.94, (x, y, rot, _i, e) => {
      const len = s * 0.021 * (0.8 + rnd() * 0.5), w = len * 0.36, c = vary(tone(base, -e * 0.1), rnd, 0.1);
      fillEl(g, x + s * 0.003, y + s * 0.004, len, w * 1.05, rot, 'rgba(120,74,10,0.26)');
      fillEl(g, x, y, len, w, rot, col(rnd() > 0.93 ? mix(c, [232, 150, 40], 0.55) : c));
      fillEl(g, x - w * 0.25, y - w * 0.3, len * 0.6, w * 0.3, rot, 'rgba(255,255,244,0.6)');
    }, 0.55);
    dome(g, 0, 0, R, 0.16, 0.34);
    // Fried garlic and shallot
    scatter(16, rnd, R * 0.62, R * 0.56, (x, y, rot) => crumb(g, x, y, s * (0.009 + rnd() * 0.008), rot, vary([190, 116, 38], rnd, 0.15), rnd));
    scatter(6, rnd, R * 0.55, R * 0.5, (x, y, rot) => strand(g, x, y, x + Math.cos(rot) * s * 0.04, y + Math.sin(rot) * s * 0.04, 0.5, s * 0.01, [142, 78, 26], 0.3));
    // Pandan tip: a long folded blade
    leaf(g, R * 0.02, R * 0.3, R * 0.85, s * 0.03 * (0.5 + k / 2), -0.62, [66, 128, 44], 0.5, -0.08);
    glints(g, rnd, 12, R, R, s * 0.018, 0.55);
  }, SOFT);
}, STEPS);

register('rendang', (ctx, s, o) => {
  const { rnd, amount } = o;
  const paste = (g, n, rx, ry, x0 = 0, y0 = 0, lo = 0.005, hi = 0.012) => scatter(n, rnd, rx, ry, (x, y, rot) => {
    const v = rnd(), c = v > 0.8 ? [168, 104, 48] : v > 0.35 ? [112, 58, 26] : [66, 32, 16];
    crumb(g, x0 + x, y0 + y, s * (lo + rnd() * hi), rot, vary(c, rnd, 0.14), rnd);
  }, 0.55);
  layer(ctx, s, (g) => {
    const k = lerp(0.6, 1, amount), R = s * 0.4 * k;
    // Oil, then the dry kerisik paste
    blobPath(g, 0, 0, R * 1.0, R * 0.92, rng(18), 0.08, 17);
    g.fillStyle = rad(g, 0, 0, R * 0.7, 0, 0, R * 1.05, [0, 'rgba(120,46,8,0.95)'], [1, 'rgba(190,86,14,0.7)']);
    g.fill();
    bevel(g, s * 0.008, R, 0.45, 0.2);
    for (let i = 0; i < 12; i++) { const a = rnd() * TAU; gloss(g, Math.cos(a) * R * 0.96, Math.sin(a) * R * 0.88, s * 0.022, s * 0.007, a + Math.PI / 2, 0.75); }
    blobPath(g, 0, 0, R * 0.96, R * 0.88, rng(18), 0.09, 17);
    g.fillStyle = '#5c3018';
    g.fill();
    // Paste is heaped: dark hollows and lit ridges under the grain
    scatter(Math.round(70 * k * k), rnd, R * 0.88, R * 0.8, (x, y, rot, i) => {
      blobPath(g, x, y, s * (0.03 + rnd() * 0.03), s * (0.016 + rnd() * 0.018), rnd, 0.35, 8, rot);
      g.fillStyle = i % 2 ? 'rgba(142,84,42,0.55)' : 'rgba(44,20,9,0.5)';
      g.fill();
    });
    paste(g, Math.round(1900 * k * k), R * 0.94, R * 0.87, 0, 0, 0.003, 0.009);
    // Beef chunks
    const spots = [[-0.42, -0.4], [0.32, -0.5], [0.6, 0.02], [-0.62, 0.14], [0.34, 0.5], [-0.2, 0.54], [0.02, -0.02]];
    const n = amount < 0.34 ? 2 : amount < 0.75 ? 5 : 7;
    spots.slice(spots.length - n).forEach(([px, py], i) => {
      const r = s * (0.1 + rnd() * 0.022), rot = rnd() * TAU, seed = (rnd() * 1e9) | 0;
      const x = n === 2 ? (i ? 0.3 : -0.42) * R : px * R, y = n === 2 ? (i ? -0.12 : 0.15) * R : py * R;
      g.save();
      g.translate(x, y);
      const path = (q) => blobPath(g, 0, 0, r * 1.16 * q, r * 0.9 * q, rng(seed), 0.27, 7, rot);
      lift(g, s * 0.028, 0.65, () => {
        path(1);
        g.fillStyle = lin(g, -r * 0.8, -r * 0.9, r * 0.7, r * 0.9, [0, '#a4633a'], [0.4, '#7d4623'], [0.75, '#4c2611'], [1, '#2b1208']);
        g.fill();
      });
      g.save();
      path(1);
      g.clip();
      // Long-cooked muscle fibre, all running one way
      const fr = rot + 0.4;
      g.rotate(fr);
      for (let j = 0; j < 34; j++) {
        const fy = (rnd() - 0.5) * 2 * r, fx = (rnd() - 0.5) * r, len = r * (0.4 + rnd() * 0.7);
        g.strokeStyle = rnd() > 0.5 ? 'rgba(30,12,5,0.22)' : 'rgba(190,124,78,0.16)';
        g.lineWidth = s * (0.002 + rnd() * 0.004);
        g.beginPath();
        g.moveTo(fx - len, fy);
        g.quadraticCurveTo(fx, fy + (rnd() - 0.5) * r * 0.16, fx + len, fy + (rnd() - 0.5) * r * 0.1);
        g.stroke();
      }
      g.rotate(-fr);
      g.restore();
      // Paste clinging to the lower side
      paste(g, 130, r * 1.0, r * 0.8, r * 0.1, r * 0.16, 0.0025, 0.008);
      for (let j = 0; j < 7; j++) gloss(g, (rnd() - 0.65) * r * 1.2, (rnd() - 0.65) * r, r * (0.08 + rnd() * 0.12), r * 0.05, -0.5 + rnd(), 0.55);
      g.restore();
    });
    // Shredded lime leaf and a cut chilli
    scatter(Math.round(15 * k), rnd, R * 0.62, R * 0.56, (x, y, rot) => {
      const len = s * (0.045 + rnd() * 0.03);
      strand(g, x, y, x + Math.cos(rot) * len, y + Math.sin(rot) * len, (rnd() - 0.5) * 0.5, s * 0.008, vary([70, 118, 40], rnd, 0.15), 0.35);
    });
    dome(g, 0, 0, R, 0.08, 0.28);
    glints(g, rnd, 9, R, R, s * 0.018, 0.5);
  }, SOFT);
}, STEPS);
