// Food for hor fun, mee rebus, pasembur, air kelapa and mee udang: trays, wells and cooked results.
// Shapes never depend on o.d or o.amount: those only change colours and scale.
import { register } from '../registry.js';
import { TAU, rng, col, mix, tone, vary, clamp, lerp, cooked, blobPath, ellipse, gloss, shade, dome, layer, scatter, noiseTex, texture, strand, lin, rad, bevel } from '../paint.js';

const SOFT = { blur: 0.035, dx: 0.012, dy: 0.018, a: 0.42 };
const FLAT = { blur: 0.025, dx: 0.008, dy: 0.012, a: 0.35 };
const TRAY = { group: 'tray' };
const COOK = { group: 'cooked', cook: true };
const STEPS = { group: 'cooked', steps: [{ amount: 0.2 }, { amount: 0.6 }, { amount: 1 }] };

// ---------- helpers ----------
const fill = (g, c, a = 1) => {
  g.fillStyle = Array.isArray(c) ? col(c, a) : c;
  g.fill();
};
const dot = (g, x, y, rx, ry, rot, c, a = 1) => {
  ellipse(g, x, y, rx, ry, rot);
  fill(g, c, a);
};
// Wet shine: some when raw, full when perfect, none when burnt.
const wet = (d) => (d <= 1 ? 0.6 + 0.4 * d : clamp(1 - (d - 1) * 1.35));

// layer() at double resolution, so small pieces stay sharp on high-density screens.
function hd(ctx, s, draw, shadow = SOFT, pad = 1.2) {
  ctx.save();
  ctx.scale(0.5, 0.5);
  layer(ctx, s * 2, (g) => {
    g.scale(2, 2);
    draw(g);
  }, shadow, pad);
  ctx.restore();
}

// One piece in a heap, d = its longest side. draw() works in the piece's own turned frame; the light is added after, unturned.
function piece(g, x, y, d, rot, draw, light = 0.25, dark = 0.35, a = 0.5) {
  g.save();
  g.translate(x, y);
  hd(g, d, (p) => {
    p.save();
    p.rotate(rot);
    draw(p);
    p.restore();
    dome(p, 0, 0, d * 0.55, light, dark);
  }, { blur: 0.12, dx: 0.05, dy: 0.08, a }, 1.3);
  g.restore();
}

// Soft-edged coloured patch.
function soft(g, x, y, rx, ry, c, a, rot = 0) {
  if (a <= 0) return;
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(1, ry / rx);
  ellipse(g, 0, 0, rx, rx);
  fill(g, rad(g, 0, 0, 0, 0, 0, rx, [0, col(c, a)], [0.55, col(c, a * 0.65)], [1, col(c, 0)]));
  g.restore();
}

// Sauce pool: thin rim, thick body, raised lit edge. inside() draws clipped to the body.
function pool(g, R, seed, { rim, light, mid, deep }, inside, wob = 0.035) {
  blobPath(g, 0, 0, R, R * 0.96, rng(seed), wob, 15);
  fill(g, rim);
  const body = () => blobPath(g, 0, 0, R * 0.95, R * 0.91, rng(seed), wob, 15);
  body();
  fill(g, rad(g, -R * 0.3, -R * 0.35, R * 0.05, 0, 0, R, [0, light], [0.6, mid], [1, deep]));
  g.save();
  g.clip();
  texture(g, -R, -R, R * 2, R * 2, noiseTex(256, 71, 46, 34, 1.4), 0.3, 'soft-light');
  inside();
  g.restore();
  body();
  bevel(g, R * 0.045, R, 0.38, 0.28);
}

function oilDrop(g, x, y, r, c, a = 0.6) {
  dot(g, x, y, r, r * 0.85, 0.3, c, a);
  g.lineWidth = Math.max(0.4, r * 0.14);
  g.strokeStyle = col(tone(c, -0.45), 0.35);
  g.stroke();
  gloss(g, x - r * 0.35, y - r * 0.35, r * 0.45, r * 0.25, -0.6, 0.8);
}

// Slow streaks in a thick sauce.
function swirls(g, R, rnd, n, w, pale, dark) {
  g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const a = rnd() * TAU, r = R * (0.2 + rnd() * 0.65);
    g.lineWidth = w * (0.5 + rnd());
    g.strokeStyle = i % 3 ? pale : dark;
    g.beginPath();
    g.ellipse((rnd() - 0.5) * R * 0.3, (rnd() - 0.5) * R * 0.3, r, r * 0.85, rnd(), a, a + 1 + rnd() * 1.8);
    g.stroke();
  }
}

// Black patches that spread once food is past perfect. Only marks existing pixels.
function scorch(g, seed, r, d) {
  const k = clamp(d - 1), rnd = rng(seed);
  if (!k) return;
  g.save();
  g.globalCompositeOperation = 'source-atop';
  scatter(26, rnd, r, r, (x, y, rot) => {
    const q = r * (0.1 + rnd() * 0.2);
    shade(g, x, y, q, q * 0.7, 0.75 * k, rot);
  });
  g.fillStyle = `rgba(14,9,6,${0.55 * k * k})`;
  g.fillRect(-r * 2, -r * 2, r * 4, r * 4);
  g.restore();
}

// Closed shape through two edges, a list of points each.
function band(g, L, R) {
  g.beginPath();
  L.forEach(([x, y]) => g.lineTo(x, y));
  for (let i = R.length - 1; i >= 0; i--) g.lineTo(...R[i]);
  g.closePath();
}
function trace(g, pts, w, st) {
  g.lineWidth = w;
  g.strokeStyle = st;
  g.beginPath();
  pts.forEach(([x, y]) => g.lineTo(x, y));
  g.stroke();
}

// Noodle lying in a loop: an arc of an ellipse, shaded like strand().
function coil(g, x, y, r, sq, rot, a0, sweep, w, c, hi) {
  g.lineCap = 'round';
  const pass = (dx, dy, k, st) => {
    g.beginPath();
    g.ellipse(x + dx * w, y + dy * w, r, r * sq, rot, a0, a0 + sweep);
    g.lineWidth = w * k;
    g.strokeStyle = st;
    g.stroke();
  };
  pass(0.22, 0.34, 1.25, col(tone(c, -0.62), 0.5));
  pass(0, 0, 1, col(tone(c, -0.14)));
  pass(-0.07, -0.09, 0.72, col(c));
  if (hi > 0.02) pass(-0.17, -0.22, 0.2, `rgba(255,255,255,${hi})`);
}

// ---------- hor fun ----------
// Clear broth: light passes through it and gathers on the far side. Prawn-head oil floats in red dots.
register('sup_ayam', (ctx, s, o) => {
  const { rnd } = o;
  hd(ctx, s, (g) => {
    const k = lerp(0.62, 1, o.amount), R = s * 0.42;
    g.scale(k, k);
    pool(g, R, 41, { rim: 'rgba(206,146,48,0.75)', light: '#f0cb6e', mid: '#e9bd58', deep: '#c48b2c' }, () => {
      soft(g, R * 0.34, R * 0.4, R * 0.75, R * 0.45, [255, 222, 128], 0.75, -0.75);
      soft(g, -R * 0.5, -R * 0.5, R * 0.6, R * 0.35, [168, 108, 24], 0.3, -0.78);
      // Large pale rings of chicken fat
      scatter(30, rnd, R * 0.92, R * 0.88, (x, y) => {
        const r = s * (0.008 + rnd() * 0.02);
        dot(g, x, y, r, r * 0.88, 0, [255, 226, 130], 0.28);
        g.lineWidth = s * 0.002;
        g.strokeStyle = 'rgba(255,244,196,0.7)';
        g.stroke();
      });
      const spots = (n, power, r0) => scatter(n, rnd, R * 0.92, R * 0.88, (x, y) => oilDrop(g, x, y, s * (0.004 + rnd() * rnd() * r0), [220, 66, 10], 0.75), power);
      spots(70, 0.3, 0.02);
      spots(40, 0.6, 0.012);
      scatter(70, rnd, R * 0.94, R * 0.9, (x, y, rot) => dot(g, x, y, s * 0.003, s * 0.002, rot, [120, 66, 10], 0.5));
    });
    dome(g, 0, 0, R, 0.05, 0.12);
    gloss(g, -R * 0.42, -R * 0.55, R * 0.32, R * 0.07, -0.65, 0.85);
    gloss(g, R * 0.6, -R * 0.45, R * 0.16, R * 0.03, 0.8, 0.6);
  }, FLAT);
}, STEPS);

// Prawn split down the back: orange skin outside, pearly flesh on the cut side.
function halfPrawn(g, x, y, r, rot, d) {
  const shell = cooked([140, 150, 156], [232, 98, 40], [58, 30, 20], d), meat = cooked([206, 210, 208], [255, 236, 218], [96, 62, 42], d);
  piece(g, x, y, r * 2.4, rot, (p) => {
    const at = (t) => { const a = -2.5 + t * 3.7, q = r * lerp(0.6, 0.86, t); return [Math.cos(a) * q, Math.sin(a) * q, a]; };
    const w = (t) => r * 0.4 * Math.sqrt(clamp(t / 0.1)) * (1 - 0.68 * t ** 1.3);
    const edge = (k0, k1) => [k0, k1].map((k) => Array.from({ length: 41 }, (_, i) => { const t = i / 40, [px, py, a] = at(t); return [px + Math.cos(a) * w(t) * k, py + Math.sin(a) * w(t) * k]; }));
    const [tx, ty, ta] = at(1);
    for (const q of [-0.5, 0, 0.5]) dot(p, tx + Math.cos(ta + 1.57 + q) * r * 0.26, ty + Math.sin(ta + 1.57 + q) * r * 0.26, r * 0.3, r * 0.1, ta + 1.57 + q, tone(shell, -0.15));
    band(p, ...edge(-1, 1));
    fill(p, shell);
    band(p, ...edge(-0.86, 0.66));
    fill(p, meat);
    for (let i = 1; i < 8; i++) {
      const [px, py, a] = at(i / 8), q = w(i / 8);
      trace(p, [[px - Math.cos(a) * q * 0.8, py - Math.sin(a) * q * 0.8], [px + Math.cos(a + 0.25) * q * 0.62, py + Math.sin(a + 0.25) * q * 0.62]], r * 0.04, col(mix(meat, shell, 0.55), 0.7));
      dot(p, px + Math.cos(a) * q * 0.85, py + Math.sin(a) * q * 0.85, r * 0.075, r * 0.05, a + 1.57, tone(shell, 0.35), 0.8);
    }
    trace(p, edge(0.1, 0.1)[0], r * 0.05, col(mix(meat, shell, 0.4), 0.8));
  }, 0.12, 0.2, 0.55);
}

// Flat rice noodles, folded over each other in silky bundles, with halved prawns.
register('hor_fun_rebus', (ctx, s, o) => {
  const { rnd, d } = o, k = wet(d);
  const rice = cooked([232, 226, 208], [252, 249, 240], [70, 52, 36], d), under = cooked([150, 138, 108], [176, 142, 84], [20, 14, 10], d);
  hd(ctx, s, (g) => {
    const R = s * 0.38;
    blobPath(g, 0, 0, R * 0.9, R * 0.84, rnd, 0.06, 14);
    fill(g, under);
    // One bundle: ribbons side by side following the same bend
    const bundle = (x, y, rot, len, n, lift, wrap) => {
      const w = s * 0.062, b1 = wrap ? -len * (0.3 + rnd() * 0.12) : (rnd() < 0.5 ? -1 : 1) * len * (0.2 + rnd() * 0.25), b2 = (rnd() - 0.5) * len * (wrap ? 0.12 : 0.3), cs = Math.cos(rot), sn = Math.sin(rot);
      for (let i = 0; i < n; i++) {
        const off = (i - (n - 1) / 2) * w * 0.94, slip = (rnd() - 0.5) * len * 0.2, N = 24, c = vary(tone(rice, -0.08 + lift), rnd, 0.04), ph = rnd() * TAU;
        const at = (t, q) => {
          // Square to the curve, so a ribbon keeps its width where it bends
          const dv = (b1 * 4 * (1 - 2 * t) + b2 * TAU * Math.cos(t * TAU)) / len, m = Math.hypot(1, dv), h = off + q * w * (0.5 + 0.05 * Math.sin(t * 9 + ph));
          const u = (t - 0.5) * len + slip - (dv / m) * h, v = b1 * (4 * t * (1 - t) - 0.6) + b2 * Math.sin(t * TAU) + h / m;
          return [x + u * cs - v * sn, y + u * sn + v * cs];
        };
        const side = (q, a = 0, b = 1) => Array.from({ length: N + 1 }, (_, j) => at(lerp(a, b, j / N), q));
        const lit = cs - sn > -sn - cs ? -1 : 1;
        g.save();
        g.translate(w * 0.13, w * 0.24);
        band(g, side(-1), side(1));
        fill(g, tone(under, -0.55), 0.6);
        g.restore();
        band(g, side(-1), side(1));
        const [x0, y0] = at(0, 0), [x1, y1] = at(1, 0), m = 0.3 + rnd() * 0.35;
        fill(g, lin(g, x0, y0, x1, y1, [0, col(mix(c, under, 0.2))], [m - 0.16, col(tone(c, 0.1))], [m, col(tone(c, 0.8))], [m + 0.18, col(mix(c, under, 0.06))], [0.85, col(tone(c, 0.4))], [1, col(mix(c, under, 0.2))]));
        g.lineCap = 'round';
        trace(g, side(-lit * 0.94), w * 0.09, col(tone(under, -0.2), 0.7));
        trace(g, side(lit * 0.9), w * 0.08, 'rgba(255,255,255,0.9)');
        trace(g, side(lit * 0.3, m - 0.1, m + 0.14), w * 0.16, `rgba(255,255,255,${0.85 * k})`);
      }
    };
    // Pairs of ribbons: a ring that bends round the outside, then loose ones across the middle
    for (let i = 0; i < 17; i++) {
      const a = i * 2.4, r = R * (0.46 + (i % 3) * 0.09);
      bundle(Math.cos(a) * r, Math.sin(a) * r * 0.93, a + 1.57 + (rnd() - 0.5) * 0.7, R * (1.25 + rnd() * 0.35), 2, -0.02 + (i % 2) * 0.03, true);
    }
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4 + 1, r = R * 0.12 * Math.sqrt(11 - i);
      bundle(Math.cos(a) * r, Math.sin(a) * r * 0.93, i * 1.1 + rnd() * 0.6, R * (1.0 + rnd() * 0.35), 2, 0.05, false);
    }
    // Broth in the hollows
    g.save();
    g.globalCompositeOperation = 'source-atop';
    scatter(16, rnd, R * 0.9, R * 0.85, (x, y, rot) => soft(g, x, y, s * 0.05, s * 0.018, mix(under, [240, 184, 70], 0.6), 0.3, rot), 0.4);
    g.restore();
    dome(g, 0, 0, R, 0.04, 0.2);
    [[-0.66, 0.34, 0.4], [0.62, 0.42, -0.9], [-0.16, 0.66, 2.2], [0.72, -0.24, 1.2], [-0.72, -0.24, -0.6], [0.2, 0.26, 0.9]].forEach(([x, y, rot]) => halfPrawn(g, x * R, y * R, s * 0.088, rot, d));
    for (let i = 0; i < 10; i++) gloss(g, (rnd() - 0.6) * R * 1.2, (rnd() - 0.6) * R * 1.2, s * 0.022, s * 0.008, rnd() * 3, 0.8 * k);
    scorch(g, 9, R, d);
  });
}, COOK);

// Poached chicken pulled into strips along the grain.
register('ayam_suwir', (ctx, s, o) => {
  const { rnd } = o;
  hd(ctx, s, (g) => {
    const R = s * 0.36;
    blobPath(g, 0, 0, R * 0.78, R * 0.7, rnd, 0.1, 13);
    fill(g, '#b08a56');
    const strip = (x, y, rot, top) => {
      const len = s * (0.2 + rnd() * 0.12), n = 3 + Math.floor(rnd() * 3), w = s * 0.0165, b = (rnd() - 0.5) * 0.5, cs = Math.cos(rot), sn = Math.sin(rot);
      const base = vary(mix([226, 186, 122], [250, 230, 184], top), rnd, 0.04);
      g.save();
      g.translate(x + s * 0.006, y + s * 0.012);
      g.rotate(rot);
      ellipse(g, 0, b * len * 0.3, len * 0.5, n * w * 0.62);
      fill(g, [74, 44, 14], 0.42);
      g.restore();
      // Side by side fibres of uneven length give the torn ends
      for (let i = 0; i < n; i++) {
        const v = (i - (n - 1) / 2) * w * 0.92, h0 = len * (0.38 + rnd() * 0.16), h1 = len * (0.38 + rnd() * 0.16);
        const c = vary(tone(base, i === n - 1 ? -0.12 : 0), rnd, 0.05);
        strand(g, x - cs * h0 - sn * v, y - sn * h0 + cs * v, x + cs * h1 - sn * v, y + sn * h1 + cs * v, b, w * (0.9 + rnd() * 0.35), c, i % 2 ? 0.4 : 0.15);
      }
    };
    for (let pass = 0; pass < 3; pass++) {
      scatter(26, rnd, R * 0.72, R * 0.64, (x, y, rot, _i, e) => strip(x, y, e > 0.6 ? Math.atan2(y, x) + 1.57 + (rot - 3.14) * 0.25 : rot, pass / 2), 0.7);
    }
    dome(g, 0, 0, R, 0.1, 0.24);
    for (let i = 0; i < 9; i++) gloss(g, (rnd() - 0.6) * R, (rnd() - 0.6) * R, s * 0.02, s * 0.007, rnd() * 3, 0.6);
  });
}, { group: 'cooked' });

// ---------- mee rebus ----------
const REBUS = { rim: 'rgba(176,84,14,0.92)', light: '#e39a48', mid: '#cb7424', deep: '#97480f' };
// Peanut, dried prawn and chilli ground into the sweet potato
function rebusBits(g, s, R, rnd, n) {
  scatter(n, rnd, R, R * 0.95, (x, y, rot) => {
    const v = rnd(), r = s * (0.0025 + v * v * 0.007);
    dot(g, x + r * 0.4, y + r * 0.5, r, r * 0.7, rot, [90, 36, 4], 0.4);
    dot(g, x, y, r, r * 0.68, rot, v > 0.85 ? [250, 206, 132] : rnd() > 0.8 ? [176, 34, 12] : vary([222, 140, 62], rnd, 0.18), 0.8);
  });
}
register('kuah_rebus', (ctx, s, o) => {
  const { rnd } = o;
  hd(ctx, s, (g) => {
    const k = lerp(0.62, 1, o.amount), R = s * 0.42;
    g.scale(k, k);
    pool(g, R, 23, REBUS, () => {
      swirls(g, R, rnd, 18, s * 0.034, 'rgba(255,196,110,0.22)', 'rgba(110,46,4,0.2)');
      rebusBits(g, s, R, rnd, 420);
      // It is thick: slow folds stay on the surface
      for (let i = 0; i < 4; i++) {
        const r = R * (0.28 + i * 0.16), a = 0.4 + i * 1.7;
        g.lineCap = 'round';
        for (const [dd, w, st] of [[0.02, 0.05, 'rgba(100,40,4,0.22)'], [-0.012, 0.022, 'rgba(255,224,160,0.6)']]) {
          g.lineWidth = R * w;
          g.strokeStyle = st;
          g.beginPath();
          g.ellipse(dd * R, dd * R, r, r * 0.86, 0.2, a, a + 1.5);
          g.stroke();
        }
      }
      scatter(26, rnd, R * 0.95, R * 0.9, (x, y) => oilDrop(g, x, y, s * (0.004 + rnd() * rnd() * 0.013), [206, 74, 8], 0.5), 0.35);
    });
    dome(g, 0, 0, R, 0.1, 0.18);
    gloss(g, -R * 0.4, -R * 0.52, R * 0.34, R * 0.09, -0.65, 0.8);
    for (let i = 0; i < 8; i++) gloss(g, (rnd() - 0.6) * R * 1.2, (rnd() - 0.6) * R * 1.2, s * 0.026, s * 0.009, -0.6, 0.6);
  }, FLAT);
}, STEPS);

// Noodles under the gravy: it hangs on every strand, and pools where it was ladled.
register('mee_rebus', (ctx, s, o) => {
  const { rnd } = o;
  hd(ctx, s, (g) => {
    const R = s * 0.43;
    pool(g, R, 57, REBUS, () => {
      swirls(g, R, rnd, 14, s * 0.03, 'rgba(255,196,110,0.22)', 'rgba(110,46,4,0.2)');
      rebusBits(g, s, R, rnd, 260);
      const loops = (n, spread, c, hi) => {
        for (let i = 0; i < n; i++) {
          const a = rnd() * TAU, r = R * (0.16 + rnd() * 0.32), off = R * spread * Math.sqrt(rnd());
          coil(g, Math.cos(a) * off, Math.sin(a) * off * 0.94, r, 0.6 + rnd() * 0.4, rnd() * TAU, rnd() * TAU, 1.5 + rnd() * 2.4, s * 0.028, vary(c, rnd, 0.06), hi);
        }
      };
      const wash = (n, spread, a) => scatter(n, rnd, R * spread, R * spread * 0.95, (x, y, rot) => soft(g, x, y, s * (0.05 + rnd() * 0.05), s * (0.025 + rnd() * 0.025), [205, 116, 36], a, rot));
      shade(g, 0, R * 0.04, R * 0.85, R * 0.82, 0.3);
      loops(70, 0.5, [206, 128, 40], 0.12);
      wash(30, 0.8, 0.5);
      loops(44, 0.42, [238, 172, 56], 0.4);
      wash(12, 0.7, 0.45);
      loops(16, 0.36, [250, 198, 74], 0.65);
      // The last ladle, poured over one side: thick, with a rounded lip
      const lip = () => {
        g.beginPath();
        g.moveTo(-R * 0.95, R * 0.3);
        g.bezierCurveTo(-R * 0.6, R * 0.02, -R * 0.5, -R * 0.1, -R * 0.24, -R * 0.12);
        g.bezierCurveTo(R * 0.02, -R * 0.14, R * 0.0, R * 0.14, R * 0.22, R * 0.1);
        g.bezierCurveTo(R * 0.46, R * 0.05, R * 0.42, -R * 0.2, R * 0.62, -R * 0.22);
        g.bezierCurveTo(R * 0.8, -R * 0.24, R * 0.9, -R * 0.05, R * 1.1, 0);
        g.lineTo(R, R * 1.1);
        g.lineTo(-R, R * 1.1);
        g.closePath();
      };
      g.save();
      g.shadowColor = 'rgba(70,26,0,0.55)';
      g.shadowBlur = s * 0.02;
      g.shadowOffsetY = -s * 0.004;
      lip();
      fill(g, lin(g, 0, -R * 0.2, 0, R, [0, 'rgba(222,140,58,0.94)'], [0.35, 'rgba(206,120,40,0.95)'], [1, 'rgba(158,78,20,0.98)']));
      g.restore();
      g.save();
      lip();
      g.clip();
      // Strands still show as soft ridges underneath
      for (let i = 0; i < 26; i++) {
        const x = (rnd() - 0.5) * R * 1.3, y = R * (0.1 + rnd() * 0.55), r = R * (0.2 + rnd() * 0.25), rot = rnd() * TAU, a = rnd() * TAU;
        g.lineCap = 'round';
        for (const [dd, w, st] of [[0.01, 0.036, 'rgba(120,50,6,0.13)'], [0.004, 0.026, 'rgba(120,50,6,0.1)'], [-0.004, 0.024, 'rgba(250,180,92,0.2)'], [-0.007, 0.012, 'rgba(255,206,126,0.22)']]) {
          g.lineWidth = s * w;
          g.strokeStyle = st;
          g.beginPath();
          g.ellipse(x + dd * s, y + dd * s, r, r * 0.7, rot, a, a + 1.6);
          g.stroke();
        }
      }
      rebusBits(g, s, R, rnd, 260);
      lip();
      g.lineWidth = s * 0.016;
      g.strokeStyle = 'rgba(255,222,160,0.55)';
      g.stroke();
      g.restore();
      scatter(26, rnd, R * 0.95, R * 0.9, (x, y) => oilDrop(g, x, y, s * (0.004 + rnd() * rnd() * 0.012), [206, 74, 8], 0.5), 0.35);
    });
    dome(g, 0, 0, R, 0.08, 0.18);
    gloss(g, -R * 0.45, -R * 0.62, R * 0.3, R * 0.06, -0.65, 0.75);
    gloss(g, -R * 0.42, R * 0.22, R * 0.26, R * 0.06, -0.5, 0.85);
    for (let i = 0; i < 9; i++) gloss(g, (rnd() - 0.55) * R * 1.3, (rnd() - 0.4) * R * 1.2, s * 0.024, s * 0.008, -0.6, 0.7);
  }, FLAT);
}, { group: 'cooked' });

// Large green chillies, sliced on the slant.
register('cili_hijau', (ctx, s, o) => {
  const { rnd } = o;
  hd(ctx, s, (g) => {
    shade(g, 0, 0, s * 0.33, s * 0.3, 0.3);
    const ringOf = (x, y, rot) => {
      const r = s * (0.062 + rnd() * 0.018), q = 0.6 + rnd() * 0.16, c = vary(mix([54, 124, 30], [108, 168, 48], rnd()), rnd, 0.06);
      piece(g, x, y, r * 2.3, rot, (p) => {
        // Side wall of the slice, seen under the cut
        ellipse(p, r * 0.12, r * 0.14, r, r * q);
        fill(p, tone(c, -0.35));
        blobPath(p, 0, 0, r, r * q, rnd, 0.04, 14);
        fill(p, c);
        ellipse(p, 0, 0, r * 0.88, r * q * 0.86);
        fill(p, rad(p, 0, 0, r * 0.3, 0, 0, r * 0.9, [0, '#dcebae'], [0.7, '#c4df8c'], [1, '#93c056']));
        // Hollow chambers either side of the rib, with seeds
        for (const sd of [-1, 1]) {
          ellipse(p, sd * r * 0.36, 0, r * 0.29, r * q * 0.56);
          fill(p, lin(p, 0, -r * 0.4, 0, r * 0.4, [0, '#4d7a28'], [1, '#93b95c']));
          for (let i = 0; i < 3; i++) {
            const a = (i - 1) * r * q * 0.36, b = sd * r * (0.3 + rnd() * 0.12);
            dot(p, b + r * 0.02, a + r * 0.03, r * 0.13, r * 0.1, rnd() * 3, [60, 70, 20], 0.5);
            dot(p, b, a, r * 0.12, r * 0.095, rnd() * 3, [250, 240, 200]);
          }
        }
        gloss(p, -r * 0.45, -r * q * 0.72, r * 0.35, r * 0.07, -0.2, 0.9);
      }, 0.08, 0.16, 0.55);
    };
    scatter(30, rnd, s * 0.29, s * 0.26, (x, y, rot) => ringOf(x, y, rot * 0.5 - 0.8), 0.6);
  });
}, TRAY);

// ---------- pasembur ----------
// Jicama and cucumber cut in long matchsticks.
register('sengkuang_timun', (ctx, s, o) => {
  const { rnd } = o;
  hd(ctx, s, (g) => {
    const R = s * 0.39;
    blobPath(g, 0, 0, R * 0.9, R * 0.86, rnd, 0.1, 15);
    fill(g, '#93a06a');
    const stick = (x, y, rot, top) => {
      const len = s * (0.13 + rnd() * 0.08), w = s * 0.0165, green = rnd() < 0.42, b = (rnd() - 0.5) * 0.22, X = Math.cos(rot) * len / 2, Y = Math.sin(rot) * len / 2;
      const c = vary(green ? mix([176, 208, 122], [218, 234, 170], rnd()) : mix([236, 234, 216], [255, 255, 250], top), rnd, 0.03);
      g.lineCap = 'butt';
      const run = (off, lw, st) => {
        g.lineWidth = lw;
        g.strokeStyle = st;
        g.beginPath();
        g.moveTo(x - X - Y / len * off, y - Y + X / len * off);
        g.quadraticCurveTo(x - Y * b * 2, y + X * b * 2 + off * 0.5, x + X - Y / len * off, y + Y + X / len * off);
        g.stroke();
      };
      g.save();
      g.translate(s * 0.005, s * 0.008);
      run(0, w * 1.3, 'rgba(40,52,10,0.38)');
      g.restore();
      run(0, w, col(tone(c, -0.2)));
      g.save();
      g.translate(-w * 0.1, -w * 0.12);
      run(0, w * 0.68, col(c));
      g.translate(-w * 0.12, -w * 0.14);
      run(0, w * 0.18, 'rgba(255,255,255,0.8)');
      g.restore();
      // Skin left on one edge of the cucumber
      if (green && rnd() < 0.6) run(w * 0.75, w * 0.34, col(vary([44, 104, 36], rnd, 0.12)));
    };
    for (let pass = 0; pass < 3; pass++) {
      scatter(110, rnd, R * 0.88, R * 0.83, (x, y, rot, _i, e) => stick(x, y, e > 0.8 ? Math.atan2(y, x) + 1.57 + (rot - 3.14) * 0.3 : rot, pass / 2), 0.55);
    }
    dome(g, 0, 0, R, 0.1, 0.28);
  });
}, TRAY);

// The prawn fritter in thick slices, leaning on each other with the cut side up.
register('cucur_potong', (ctx, s, o) => {
  const { rnd, d } = o, k = wet(d);
  const crust = cooked([240, 218, 164], [212, 128, 42], [44, 25, 14], d), dark = cooked([220, 194, 138], [146, 70, 18], [20, 12, 8], d);
  const crumb = cooked([250, 240, 206], [250, 226, 164], [92, 62, 36], d);
  hd(ctx, s, (g) => {
    const slice = (x, y, rot, len, h) => piece(g, x, y, len * 1.12, rot, (p) => {
      const seed = rnd() * 1e9;
      const path = (kx, ky, dx = 0, dy = 0) => {
        const q = rng(seed);
        p.beginPath();
        for (let i = 0; i < 44; i++) {
          const a = (i / 44) * TAU, c = Math.cos(a), v = Math.sin(a), j = 1 + (q() - 0.5) * 0.12;
          p.lineTo(dx + Math.sign(c) * Math.abs(c) ** 0.62 * len * 0.5 * kx * j, dy + Math.sign(v) * Math.abs(v) ** 0.62 * h * 0.5 * ky * j);
        }
        p.closePath();
      };
      // Crisp skin showing below the cut
      for (let i = 4; i > 0; i--) { path(1, 1, i * h * 0.03, i * h * 0.05); fill(p, tone(dark, -0.12 * i)); }
      path(1, 1);
      fill(p, crust);
      p.save();
      p.clip();
      scatter(90, rnd, len * 0.52, h * 0.52, (a, b, q, _i, e) => { if (e > 0.6) dot(p, a, b, h * (0.02 + rnd() * 0.05), h * 0.035, q, vary(mix(crust, dark, rnd()), rnd, 0.15)); }, 0.3);
      p.restore();
      path(0.89, 0.76);
      fill(p, crumb);
      p.save();
      p.clip();
      // Airy batter
      scatter(120, rnd, len * 0.45, h * 0.4, (a, b, q) => {
        const r = h * (0.012 + rnd() ** 3 * 0.075);
        dot(p, a, b, r, r * 0.7, q, tone(mix(crumb, crust, 0.6), -0.2), 0.6);
        dot(p, a + r * 0.25, b + r * 0.3, r * 0.75, r * 0.5, q, tone(crumb, 0.1), 0.8);
      });
      for (let i = 0; i < 6; i++) {
        const a = (rnd() - 0.5) * len * 0.75, b = (rnd() - 0.5) * h * 0.5, q = rnd() * 3;
        strand(p, a, b, a + Math.cos(q) * h * 0.24, b + Math.sin(q) * h * 0.24, 0.2, h * 0.06, vary(cooked([110, 178, 74], [66, 128, 40], [28, 28, 16], d), rnd, 0.12), 0.3 * k);
      }
      // A round of prawn where the knife went through
      const px = (rnd() - 0.5) * len * 0.45, pr = h * 0.22, pc = cooked([170, 178, 180], [240, 122, 66], [62, 32, 20], d);
      dot(p, px + pr * 0.15, pr * 0.2, pr * 1.15, pr, 0.3, tone(crust, -0.5), 0.4);
      dot(p, px, 0, pr * 1.1, pr * 0.92, 0.3, pc);
      dot(p, px, 0, pr * 0.8, pr * 0.62, 0.3, cooked([214, 216, 212], [255, 226, 202], [90, 58, 40], d));
      p.lineCap = 'round';
      trace(p, [[px - pr * 0.4, -pr * 0.1], [px, pr * 0.12], [px + pr * 0.4, -pr * 0.05]], pr * 0.12, col(pc, 0.7));
      soft(p, 0, h * 0.4, len * 0.5, h * 0.16, dark, 0.35);
      p.restore();
      for (let i = 0; i < 5; i++) gloss(p, (rnd() - 0.5) * len * 0.8, -h * 0.42, h * 0.1, h * 0.03, 0, 0.6 * k);
    }, 0.1, 0.24, 0.6);
    const h = s * 0.155;
    [[-0.05, -0.27, -0.16, 0.44], [0.03, -0.155, -0.02, 0.56], [-0.03, -0.03, -0.22, 0.6], [0.05, 0.09, -0.06, 0.58], [-0.03, 0.2, -0.2, 0.5], [0.06, 0.3, 0.0, 0.36]].forEach(([x, y, rot, len]) => slice(x * s, y * s, rot, len * s, h));
    scorch(g, 9, s * 0.38, d);
  });
}, COOK);

// Peanut sauce ladled over the plate: thick in the middle, thinner at the edge.
register('kuah_siram', (ctx, s, o) => {
  const { rnd } = o;
  hd(ctx, s, (g) => {
    const R = s * 0.4;
    // Uneven edge, and a few gaps where the food comes through
    const gaps = [[-0.52, -0.3, 0.1, 0.05, 0.4], [0.42, -0.42, 0.09, 0.06, -0.6], [0.48, 0.3, 0.1, 0.045, 0.9], [-0.3, 0.52, 0.11, 0.05, 0.1], [-0.62, 0.22, 0.07, 0.04, 1.2]];
    const path = (k) => {
      g.beginPath();
      for (let i = 0; i <= 160; i++) {
        const a = (i / 160) * TAU, r = 0.8 + k + 0.07 * Math.sin(a * 2 + 0.6) + 0.055 * Math.sin(a * 3 + 2) + 0.04 * Math.sin(a * 5 + 4) + 0.025 * Math.sin(a * 8 + 1) + 0.012 * Math.sin(a * 17);
        g.lineTo(Math.cos(a) * r * R, Math.sin(a) * r * R * 0.94);
      }
      g.closePath();
      for (const [x, y, a, b, rot] of gaps) {
        g.moveTo(x * R + (a - k) * R * Math.cos(rot), y * R + (a - k) * R * Math.sin(rot));
        g.ellipse(x * R, y * R, (a - k) * R, (b - k * 0.5) * R, rot, TAU, 0, true);
      }
    };
    path(0.03);
    fill(g, [200, 66, 8], 0.8);
    path(0);
    fill(g, '#8f3408');
    // Thick lip: dark on the far side, light on the near one
    g.save();
    path(0);
    g.clip();
    g.translate(-R * 0.016, -R * 0.02);
    path(0);
    fill(g, '#efa765');
    g.translate(R * 0.028, R * 0.034);
    path(0);
    fill(g, rad(g, -R * 0.25, -R * 0.25, 0, 0, 0, R, [0, '#d98242'], [0.55, '#c66a2a'], [1, '#b25418']));
    g.restore();
    g.save();
    path(0);
    g.clip();
    // Shreds and slices under the sauce push it up in ridges
    for (let i = 0; i < 24; i++) {
      const x = (rnd() - 0.5) * R * 1.5, y = (rnd() - 0.5) * R * 1.4, a = rnd() * TAU, len = R * (0.1 + rnd() * 0.16), X = Math.cos(a) * len, Y = Math.sin(a) * len;
      g.lineCap = 'round';
      for (const [dd, lw, st] of [[0.022, 0.075, 'rgba(96,26,2,0.2)'], [0, 0.055, 'rgba(226,142,78,0.45)'], [-0.012, 0.016, 'rgba(255,214,158,0.4)']]) {
        g.lineWidth = R * lw;
        g.strokeStyle = st;
        g.beginPath();
        g.moveTo(x - X + dd * R, y - Y + dd * R);
        g.lineTo(x + X + dd * R, y + Y + dd * R);
        g.stroke();
      }
    }
    texture(g, -R, -R, R * 2, R * 2, noiseTex(256, 72, 14, 12, 2), 0.45, 'soft-light');
    // It drapes: broad humps over the fritters, hollows between the shreds
    scatter(18, rnd, R * 0.8, R * 0.76, (x, y, rot, i) => soft(g, x, y, R * (0.12 + rnd() * 0.12), R * (0.04 + rnd() * 0.04), i % 2 ? [255, 190, 116] : [104, 28, 4], 0.36, rot));
    scatter(230, rnd, R * 0.9, R * 0.85, (x, y, rot) => {
      const r = s * (0.004 + rnd() ** 2 * 0.013), v = rnd(), c = vary(v > 0.55 ? [240, 194, 126] : v > 0.2 ? [204, 126, 62] : [146, 62, 24], rnd, 0.1);
      dot(g, x + r * 0.35, y + r * 0.5, r, r * 0.75, rot, [70, 20, 2], 0.45);
      blobPath(g, x, y, r, r * 0.74, rnd, 0.3, 6, rot);
      fill(g, c);
      gloss(g, x - r * 0.3, y - r * 0.35, r * 0.5, r * 0.25, -0.6, 0.6);
    }, 0.6);
    scatter(40, rnd, R * 0.85, R * 0.8, (x, y, rot) => dot(g, x, y, s * 0.007, s * 0.0035, rot, [190, 22, 8], 0.85));
    scatter(20, rnd, R * 0.8, R * 0.76, (x, y) => oilDrop(g, x, y, s * (0.006 + rnd() * 0.012), [222, 70, 10], 0.6), 0.4);
    g.restore();
    // Drops that missed
    [[0.86, -0.3, 0.04], [0.98, 0.1, 0.03], [-0.94, -0.12, 0.035], [-0.72, 0.62, 0.04], [0.3, 0.94, 0.03]].forEach(([x, y, r]) => oilDrop(g, x * R, y * R, r * R, [198, 92, 36], 0.95));
    dome(g, 0, 0, R * 0.95, 0.1, 0.16);
    for (const [x, y, r] of [[-0.3, -0.34, 0.2], [0.1, -0.12, 0.13], [-0.42, 0.06, 0.1], [0.3, 0.2, 0.12], [-0.08, 0.36, 0.13], [0.36, -0.3, 0.09]]) gloss(g, x * R, y * R, r * R, r * R * 0.3, -0.5, 0.75);
  }, { blur: 0.022, dx: 0.008, dy: 0.014, a: 0.5 });
}, { group: 'cooked' });

// ---------- air kelapa ----------
// Pour source only: a clear pool with a faint cloud in it.
register('air_kelapa', (ctx, s, o) => {
  const { rnd } = o;
  hd(ctx, s, (g) => {
    const R = s * 0.38;
    pool(g, R, 37, { rim: 'rgba(150,166,150,0.6)', light: 'rgba(222,230,216,0.8)', mid: 'rgba(196,208,192,0.8)', deep: 'rgba(148,164,146,0.85)' }, () => {
      soft(g, R * 0.4, R * 0.45, R * 0.7, R * 0.35, [250, 254, 244], 0.8, -0.75);
      scatter(12, rnd, R * 0.8, R * 0.76, (x, y, rot) => soft(g, x, y, R * 0.3, R * 0.12, [240, 246, 236], 0.4, rot));
      scatter(18, rnd, R * 0.85, R * 0.8, (x, y) => gloss(g, x, y, R * 0.02, R * 0.02, 0, 0.9));
    });
    gloss(g, -R * 0.4, -R * 0.5, R * 0.36, R * 0.09, -0.7, 0.95);
  }, FLAT);
}, TRAY);

// Young coconut flesh, spooned off the shell: thin at the edges, so whatever is under it shines through.
register('isi_kelapa', (ctx, s, o) => {
  const { rnd } = o;
  hd(ctx, s, (g) => {
    const strip = (x, y, rot, len, w) => {
      const b1 = (rnd() - 0.5) * len * 0.36, b2 = (rnd() < 0.5 ? -1 : 1) * len * (0.09 + rnd() * 0.07), ph = rnd() * TAU, N = 40, m = 0.3 + rnd() * 0.4;
      piece(g, x, y, len * 1.2, rot, (p) => {
        const at = (t, k) => {
          const dv = (b1 * 4 * (1 - 2 * t) + b2 * TAU * Math.cos(t * TAU)) / len, q = Math.hypot(1, dv);
          const h = k * w * 0.5 * (0.72 + 0.28 * Math.cos((t - m) * 9)) * (1 + 0.08 * Math.sin(t * 17 + ph + k)) * Math.sqrt(clamp(0.25 + 12 * Math.min(t, 1 - t)));
          return [(t - 0.5) * len - (dv / q) * h, b1 * (4 * t * (1 - t) - 0.6) + b2 * Math.sin(t * TAU) + h / q];
        };
        const side = (k, a = 0, b = 1) => Array.from({ length: N + 1 }, (_, i) => at(lerp(a, b, i / N), k)), lit = Math.cos(rot) >= 0 ? -1 : 1;
        band(p, side(-1), side(1));
        fill(p, lin(p, -len / 2, 0, len / 2, 0, [0, 'rgba(232,240,232,0.86)'], [m - 0.16, 'rgba(244,249,244,0.88)'], [m, 'rgba(255,255,255,0.98)'], [m + 0.2, 'rgba(236,243,236,0.84)'], [1, 'rgba(250,253,250,0.92)']));
        p.save();
        p.clip();
        for (let i = 0; i < 4; i++) soft(p, (rnd() - 0.5) * len * 0.9, (rnd() - 0.5) * w * 0.6, len * 0.1, w * 0.16, [150, 172, 158], 0.3, (rnd() - 0.5) * 0.6);
        p.restore();
        // Grey-green under the far edge, a bright lip on the near one
        trace(p, side(-lit * 0.93), w * 0.1, 'rgba(98,122,108,0.55)');
        trace(p, side(-lit * 0.72), w * 0.07, 'rgba(255,255,255,0.8)');
        trace(p, side(lit * 0.9), w * 0.09, 'rgba(255,255,255,1)');
        p.lineCap = 'round';
        trace(p, side(lit * 0.25, m - 0.12, m + 0.1), w * 0.16, 'rgba(255,255,255,1)');
      }, 0.03, 0.08, 0.5);
    };
    [[-0.1, -0.27, -0.12, 0.52], [0.2, -0.17, 0.55, 0.46], [-0.24, -0.04, 1.2, 0.5], [0.27, 0.1, 1.75, 0.44], [0.0, -0.08, 0.25, 0.56], [-0.12, 0.26, 0.1, 0.5], [0.12, 0.2, -0.45, 0.5], [0.02, 0.06, -0.75, 0.52]].forEach(([x, y, rot, len]) =>
      strip(x * s, y * s, rot + (rnd() - 0.5) * 0.3, len * s, s * (0.085 + rnd() * 0.02)));
  }, FLAT);
}, TRAY);

// ---------- mee udang ----------
// Whole prawn in its shell. (x, y) is the middle of the curl, L the length along the back, turn how far it curls.
function bigPrawn(ctx, x, y, L, rot, turn, d, rnd) {
  const shell = cooked([152, 168, 172], [234, 84, 30], [54, 26, 16], d), dark = cooked([70, 84, 96], [172, 36, 10], [20, 10, 8], d);
  const pale = cooked([224, 230, 222], [255, 178, 122], [104, 58, 36], d), leg = cooked([176, 166, 152], [240, 116, 62], [48, 24, 16], d), k = wet(d);
  const q = L / turn, a0 = -Math.PI / 2 - turn / 2;
  // t: 0 = tip of the head, 1 = root of the tail. n: 1 = back, -1 = belly.
  const at = (t, n = 0) => { const a = a0 + t * turn, r = q + n * w(t); return [Math.cos(a) * r, Math.sin(a) * r + q * (0.5 + 0.5 * Math.cos(turn / 2))]; };
  const w = (t) => L * (t < 0.36 ? 0.088 * Math.sin(Math.PI * 0.5 * clamp(t / 0.24)) ** 0.7 : 0.09 * (1 - 0.62 * ((t - 0.36) / 0.64) ** 1.5));
  const run = (a, b, n, m = 14) => Array.from({ length: m + 1 }, (_, i) => at(lerp(a, b, i / m), n));
  const slope = (t) => a0 + t * turn + Math.PI / 2;
  ctx.save();
  ctx.translate(x, y);
  hd(ctx, L, (g) => {
    g.rotate(rot);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    // Feelers sweep back along the body
    for (const [end, far] of [[0.72, 1.9], [0.5, 2.5]]) {
      // w() is 0 at the tip of the head, so the distance is measured in shell widths of the middle
      const line = Array.from({ length: 25 }, (_, i) => { const t = i / 24, a = a0 + lerp(0.03, end, t) * turn, r = q + L * 0.088 * (0.2 + far * Math.sin(t * 2.2)); return [Math.cos(a) * r, Math.sin(a) * r + q * (0.5 + 0.5 * Math.cos(turn / 2))]; });
      trace(g, line.map(([a, b]) => [a + L * 0.005, b + L * 0.006]), L * 0.008, 'rgba(0,0,0,0.25)');
      trace(g, line, L * 0.008, col(tone(leg, -0.1)));
    }
    // Walking legs, then the small paddles under the tail
    for (let i = 0; i < 5; i++) {
      const t = 0.13 + i * 0.05, [x0, y0] = at(t, -0.8), [x1, y1] = at(t - 0.035, -2.1 - (i % 2) * 0.3), [x2, y2] = at(t + 0.09, -2.7 + i * 0.1);
      for (const [o, lw, c] of [[0.006, 0.015, 'rgba(0,0,0,0.25)'], [0, 0.014, col(tone(leg, -0.2))], [-0.002, 0.006, col(tone(leg, 0.35))]]) {
        g.lineWidth = L * lw;
        g.strokeStyle = c;
        g.beginPath();
        g.moveTo(x0 + o * L, y0 + o * L);
        g.lineTo(x1 + o * L, y1 + o * L);
        g.lineTo(x2 + o * L, y2 + o * L);
        g.stroke();
      }
    }
    for (let i = 0; i < 5; i++) {
      const t = 0.42 + i * 0.095, [px, py] = at(t, -1.25);
      dot(g, px, py, L * 0.034, L * 0.014, slope(t) + 0.9, tone(leg, -0.1));
      dot(g, px, py, L * 0.022, L * 0.006, slope(t) + 0.9, tone(leg, 0.35), 0.7);
    }
    // Tail fan
    const [tx, ty] = at(0.97), ta = slope(1);
    for (const [e, l] of [[-0.62, 0.11], [0.62, 0.11], [-0.3, 0.135], [0.3, 0.135], [0, 0.12]]) {
      g.save();
      g.translate(tx, ty);
      g.rotate(ta + e);
      ellipse(g, l * L * 0.55, 0, l * L * 0.55, L * 0.027);
      fill(g, lin(g, 0, 0, l * L, 0, [0, col(tone(shell, 0.1))], [0.6, col(shell)], [1, col(dark)]));
      g.lineWidth = L * 0.004;
      g.strokeStyle = col(tone(pale, 0.2), 0.7);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(l * L, 0);
      g.stroke();
      g.restore();
    }
    // A plate of shell from t0 to t1: light on the back, pale at the belly, a dark band at its rear edge
    const plate = (t0, t1, head) => {
      const back = run(t0, t1, 1), belly = run(t0, t1, -1);
      // Rear edge bulges over the next plate
      const [bx, by] = at(t1 + (head ? 0.035 : 0.022), 0);
      const path = () => {
        g.beginPath();
        back.forEach(([a, b]) => g.lineTo(a, b));
        g.quadraticCurveTo(bx, by, ...belly[belly.length - 1]);
        for (let i = belly.length - 1; i >= 0; i--) g.lineTo(...belly[i]);
        g.closePath();
      };
      const tm = (t0 + t1) / 2, A = at(tm, 1), B = at(tm, -1);
      g.save();
      g.shadowColor = 'rgba(40,6,0,0.55)';
      g.shadowBlur = L * 0.02;
      path();
      fill(g, lin(g, ...A, ...B, [0, col(mix(shell, dark, 0.55))], [0.22, col(shell)], [0.42, col(tone(shell, 0.16))], [0.72, col(shell)], [0.9, col(pale)], [1, col(mix(pale, dark, 0.35))]));
      g.restore();
      g.save();
      path();
      g.clip();
      // Rear band: a dark line with a pale one behind it
      const rim = (off, lw, st) => {
        const P = at(t1 + off, 1.05), Q = at(t1 + off + (head ? 0.035 : 0.022), 0), S = at(t1 + off, -1.05);
        g.lineWidth = L * lw;
        g.strokeStyle = st;
        g.beginPath();
        g.moveTo(...P);
        g.quadraticCurveTo(...Q, ...S);
        g.stroke();
      };
      if (!head) rim(-0.052, 0.03, col(pale, 0.55));
      rim(-0.018, 0.026, col(dark, 0.6));
      rim(-0.003, 0.009, col(tone(pale, 0.2), 0.85));
      for (let i = 0; i < 26; i++) { const [px, py] = at(lerp(t0, t1, rnd()), rnd() * 1.8 - 0.8); dot(g, px, py, L * 0.004, L * 0.003, 0, rnd() > 0.5 ? dark : tone(pale, 0.2), 0.45); }
      g.restore();
    };
    for (let i = 5; i >= 0; i--) plate(0.34 + i * 0.107, 0.34 + (i + 1) * 0.107, false);
    // Rostrum, then the head shell
    const [rx, ry] = at(-0.1, 0.9), R0 = at(0.13, 0.95), R1 = at(0.09, 0.1);
    g.beginPath();
    g.moveTo(rx, ry);
    g.quadraticCurveTo(...at(0.02, 1.3), ...R0);
    g.lineTo(...R1);
    g.closePath();
    fill(g, mix(shell, dark, 0.45));
    plate(0.015, 0.36, true);
    const head = cooked([112, 116, 104], [206, 50, 14], [34, 16, 12], d);
    const [cx, cy] = at(0.22, 0.25);
    soft(g, cx, cy, L * 0.11, L * 0.06, head, 0.65, slope(0.22));
    trace(g, run(0.11, 0.3, -0.35), L * 0.006, col(dark, 0.6));
    trace(g, run(0.1, 0.3, 0.55), L * 0.006, col(tone(pale, 0.1), 0.5));
    // Eye on its stalk
    const [ex, ey] = at(0.045, 0.15);
    dot(g, ex, ey, L * 0.026, L * 0.023, 0, [18, 12, 14]);
    gloss(g, ex - L * 0.007, ey - L * 0.007, L * 0.009, L * 0.007, 0, 1);
    // Wet light. The canvas is turned, so find the side of the shell that faces the top left.
    for (let i = 0; i < 8; i++) {
      const t = 0.12 + i * 0.105, a = a0 + t * turn + rot, face = Math.cos(a) * -0.6 + Math.sin(a) * -0.8, [px, py] = at(t, 0.1 + 0.42 * Math.sign(face || 1) * Math.abs(face));
      gloss(g, px, py, L * 0.036, L * 0.011, slope(t), 0.95 * k);
    }
  }, { blur: 0.04, dx: 0.016, dy: 0.026, a: 0.55 }, 1.35);
  ctx.restore();
}

// Raw: laid straight, head to tail, as they come from the fishmonger.
register('udang_besar', (ctx, s, o) => {
  shade(ctx, 0, s * 0.02, s * 0.42, s * 0.38, 0.25);
  [[0.01, -0.25, 0.05], [-0.02, 0.01, -0.04], [0.02, 0.27, 0.03]].forEach(([x, y, rot]) => bigPrawn(ctx, x * s, y * s, s * 0.66, rot + (o.rnd() - 0.5) * 0.1, 1.15, o.d === 1 ? 0 : o.d, o.rnd));
}, TRAY);

register('udang_masak', (ctx, s, o) => {
  const { rnd, d } = o;
  hd(ctx, s, (g) => {
    [[-0.1, -0.18, -0.5], [0.03, 0.0, -0.42], [0.14, 0.19, -0.5]].forEach(([x, y, rot]) => bigPrawn(g, x * s, y * s, s * 0.7, rot, 2.05, d, rnd));
    scorch(g, 9, s * 0.4, d);
  }, null);
}, COOK);

// Stock from fried prawn heads: brick red, with a skin of chilli oil.
register('kuah_udang', (ctx, s, o) => {
  const { rnd } = o;
  hd(ctx, s, (g) => {
    const k = lerp(0.62, 1, o.amount), R = s * 0.42;
    g.scale(k, k);
    pool(g, R, 67, { rim: 'rgba(214,58,6,0.9)', light: '#e4602a', mid: '#c93c10', deep: '#8e2206' }, () => {
      swirls(g, R, rnd, 14, s * 0.028, 'rgba(255,150,80,0.18)', 'rgba(90,10,0,0.2)');
      scatter(380, rnd, R, R * 0.95, (x, y, rot) => {
        const v = rnd();
        dot(g, x, y, s * (0.002 + v * 0.0045), s * 0.0025, rot, v > 0.75 ? [255, 190, 110] : v > 0.4 ? [110, 14, 2] : [236, 92, 30], 0.6);
      });
      scatter(20, rnd, R * 0.92, R * 0.88, (x, y, rot) => {
        blobPath(g, x, y, s * (0.025 + rnd() * 0.035), s * (0.012 + rnd() * 0.016), rnd, 0.22, 9, rot);
        fill(g, [240, 84, 10], 0.4);
        g.strokeStyle = 'rgba(255,196,120,0.4)';
        g.lineWidth = s * 0.0025;
        g.stroke();
        gloss(g, x - s * 0.01, y - s * 0.008, s * 0.016, s * 0.005, rot, 0.7);
      }, 0.35);
      scatter(90, rnd, R * 0.95, R * 0.9, (x, y) => oilDrop(g, x, y, s * (0.004 + rnd() * rnd() * 0.015), [248, 96, 14], 0.6), 0.4);
    });
    dome(g, 0, 0, R, 0.07, 0.15);
    gloss(g, -R * 0.4, -R * 0.53, R * 0.32, R * 0.07, -0.65, 0.7);
    for (let i = 0; i < 8; i++) gloss(g, (rnd() - 0.6) * R * 1.2, (rnd() - 0.6) * R * 1.2, s * 0.022, s * 0.007, -0.6, 0.6);
  }, FLAT);
}, STEPS);
