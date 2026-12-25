// Cooked results, M to Z. Same recipe as exemplars.js.
// Every o.rnd() call must run at every doneness: skipping one makes the food change shape while it cooks.
import { register } from '../registry.js';
import { TAU, col, mix, tone, vary, clamp, lerp, cooked, blobPath, ellipse, gloss, shade, dome, layer, scatter, noiseTex, texture, strand, makeCanvas, lin, rad } from '../paint.js';

const COOK = { group: 'cooked', cook: true };
const SHADOW = { blur: 0.04, dx: 0.015, dy: 0.022, a: 0.45 };
const THIN = { blur: 0.022, dx: 0.008, dy: 0.012, a: 0.42 };

// ---------- shared helpers ----------
const wet = (d) => clamp(d < 1 ? 0.55 + d * 0.45 : 1 - (d - 1) * 1.7);
// Highlights on dough edges die down as it burns.
const litAt = (d) => 1 - 0.85 * clamp(d - 1);
const dough = (d) => cooked([244, 232, 204], [224, 166, 84], [44, 27, 16], d);

function fillBlob(g, x, y, rx, ry, rnd, c, wobble = 0.2, n = 8, rot = 0) {
  blobPath(g, x, y, rx, ry, rnd, wobble, n, rot);
  g.fillStyle = c;
  g.fill();
}

// A glint that stays on what is already painted.
function shine(g, ...at) {
  g.save();
  g.globalCompositeOperation = 'source-atop';
  gloss(g, ...at);
  g.restore();
}

// Shadow side of fried batter: darker and redder. Plain black turns yellow into olive.
const warm = (c, k) => mix(c, [c[0] * 0.5, c[1] * 0.3, c[2] * 0.15], k);

// Soft-edged coloured patch.
function soft(g, x, y, rx, ry, c, a, rot = 0) {
  if (a <= 0) return;
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(1, ry / rx);
  g.fillStyle = rad(g, 0, 0, 0, 0, 0, rx, [0, col(c, a)], [0.55, col(c, a * 0.65)], [1, col(c, 0)]);
  ellipse(g, 0, 0, rx, rx);
  g.fill();
  g.restore();
}

// Griddle browning: soft uneven patches, then small darker blisters. They appear one by one as d rises.
function blisters(g, n, rnd, rx, ry, s, d, size = 1, box = false) {
  const c = cooked([214, 162, 92], [156, 82, 28], [18, 11, 7], d);
  const spread = (m, fn) => {
    if (box) for (let i = 0; i < m; i++) fn((rnd() * 2 - 1) * rx, (rnd() * 2 - 1) * ry, rnd() * TAU);
    else scatter(m, rnd, rx, ry, fn);
  };
  spread(Math.round(n * 0.4), (x, y, rot) => {
    const r = s * size * (0.03 + rnd() * 0.055), a = clamp((d - rnd() * 0.6) * 1.4);
    soft(g, x, y, r, r * (0.55 + rnd() * 0.4), c, a * 0.5, rot);
  });
  spread(Math.round(n * 1.8), (x, y, rot) => {
    const q = rnd(), r = s * size * (0.004 + q * q * q * 0.026), a = clamp((d - rnd() * 0.8) * 1.6);
    blobPath(g, x, y, r, r * (0.6 + rnd() * 0.4), rnd, 0.3, 8, rot);
    g.fillStyle = rad(g, x, y, 0, x, y, r * 1.2, [0, col(tone(c, -0.42), a * 0.85)], [0.45, col(tone(c, -0.15), a * 0.6)], [1, col(c, 0)]);
    g.fill();
    gloss(g, x - r * 0.4, y - r * 0.4, r * 0.5, r * 0.3, -0.6, a * 0.3 * wet(d));
  });
}

function line(g, pts, dx = 0, dy = 0) {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x + dx, y + dy) : g.moveTo(x + dx, y + dy)));
}

// The raised edge of a dough layer: soft shadow on the low side, thin light on the high side. Strength wanders.
function ridge(g, pts, w, rnd, a = 1, chunk = 7, lit = 1) {
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (let i = 0; i < pts.length - 1; i += chunk) {
    const part = pts.slice(i, i + chunk + 1);
    const k = a * (0.35 + rnd() * 0.65);
    for (const [ww, al] of [[1.5, 0.1], [0.8, 0.16], [0.28, 0.42]]) {
      g.strokeStyle = `rgba(74,34,8,${al * k})`;
      g.lineWidth = w * ww;
      line(g, part, w * 0.3 * ww, w * 0.35 * ww);
      g.stroke();
    }
    g.strokeStyle = `rgba(255,242,206,${0.5 * k * lit})`;
    g.lineWidth = w * 0.3;
    line(g, part, -w * 0.25, -w * 0.28);
    g.stroke();
  }
  g.restore();
}

function wavy(x0, y0, x1, y1, amp, rnd, n = 28) {
  const p = rnd() * TAU, q = rnd() * TAU, out = [];
  const L = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / L, ny = (x1 - x0) / L;
  for (let i = 0; i <= n; i++) {
    const t = i / n, k = amp * (Math.sin(t * 7 + p) + 0.5 * Math.sin(t * 17 + q));
    out.push([lerp(x0, x1, t) + nx * k, lerp(y0, y1, t) + ny * k]);
  }
  return out;
}

// Rounded square with an uneven, hand-folded edge.
function squarish(g, rx, ry, rnd, wobble = 0.02, n = 44, p = 7) {
  const f = (v) => Math.sign(v) * Math.pow(Math.abs(v), 2 / p);
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * TAU, k = 1 + (rnd() - 0.5) * 2 * wobble;
    g.lineTo(f(Math.cos(a)) * rx * k, f(Math.sin(a)) * ry * k);
  }
  g.closePath();
}

// Folded roti with a filling that shows through the dough. Used by roti telur and murtabak.
function parcel(g, rx, ry, s, o, eggy) {
  const { d, rnd } = o, base = dough(d);
  squarish(g, rx, ry, rnd);
  g.fillStyle = lin(g, -rx, -ry, rx, ry, [0, col(tone(base, 0.14))], [0.55, col(base)], [1, col(tone(base, -0.14))]);
  g.fill();
  g.save();
  g.clip();
  const egg = cooked([252, 206, 96], [246, 178, 44], [58, 36, 18], d);
  for (let i = 0; i < eggy; i++) soft(g, (rnd() * 1.7 - 0.85) * rx, (rnd() * 1.7 - 0.85) * ry, s * (0.05 + rnd() * 0.08), s * (0.035 + rnd() * 0.05), egg, 0.75, rnd() * 3);
  // Onion and filling as dim shapes under the skin
  for (let i = 0; i < 9; i++) {
    const x = (rnd() * 1.6 - 0.8) * rx, y = (rnd() * 1.6 - 0.8) * ry, a = rnd() * TAU;
    strand(g, x, y, x + Math.cos(a) * s * 0.06, y + Math.sin(a) * s * 0.06, 0.22, s * 0.008, mix(cooked([186, 110, 140], [170, 92, 60], [40, 22, 16], d), base, 0.55), 0);
  }
  texture(g, -rx, -ry, rx * 2, ry * 2, noiseTex(256, 71, 26, 18, 1.5), 0.42, 'soft-light');
  blisters(g, 75, rnd, rx * 0.95, ry * 0.95, s, d, 1, true);
  // Flaps: a long one over the middle, side folds that dive under it, pleats at the corners
  const lit = litAt(d);
  g.fillStyle = lin(g, 0, -ry, 0, ry * 0.2, [0, 'rgba(255,236,190,0)'], [1, `rgba(255,236,190,${0.2 * lit})`]);
  g.fillRect(-rx, -ry, rx * 2, ry * 1.16);
  ridge(g, wavy(-rx * 0.62, ry * 0.2, -rx * 0.5, ry * 1.1, s * 0.006, rnd), s * 0.022, rnd, 0.5, 7, lit);
  ridge(g, wavy(rx * 0.66, ry * 0.2, rx * 0.5, ry * 1.1, s * 0.006, rnd), s * 0.022, rnd, 0.5, 7, lit);
  ridge(g, wavy(-rx * 1.1, ry * 0.1, rx * 1.1, ry * 0.22, s * 0.012, rnd), s * 0.036, rnd, 0.85, 5, lit);
  for (const [cx, cy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    for (let i = 0; i < 3; i++) {
      const e = 0.35 + rnd() * 0.5;
      ridge(g, wavy(cx * rx, cy * ry * (1 - i * 0.1), cx * rx * e, cy * ry * (0.5 + rnd() * 0.4), s * 0.004, rnd, 14), s * 0.014, rnd, 0.45, 5, lit);
    }
  }
  // Rolled-over rim
  for (const [w, a] of [[0.05, 0.13], [0.022, 0.2]]) {
    g.lineWidth = s * w;
    g.strokeStyle = `rgba(80,36,8,${a})`;
    g.strokeRect(-rx, -ry, rx * 2, ry * 2);
  }
  g.restore();
  for (let i = 0; i < 9; i++) shine(g, (rnd() * 1.5 - 0.85) * rx, (rnd() * 1.5 - 0.85) * ry, s * (0.02 + rnd() * 0.03), s * 0.011, -0.6 + rnd() * 0.4, 0.42 * wet(d));
}

// Ragged round of dough or batter.
function ragged(g, R, rnd, amp = 0.03, n = 90) {
  const p = [rnd() * TAU, rnd() * TAU, rnd() * TAU];
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const k = 1 + amp * (Math.sin(a * 3 + p[0]) + 0.7 * Math.sin(a * 7 + p[1]) + 0.45 * Math.sin(a * 15 + p[2]) + (rnd() - 0.5));
    g.lineTo(Math.cos(a) * R * k, Math.sin(a) * R * k);
  }
  g.closePath();
}

function spiralPts(R, turns, rnd, wob = 0.05, r0 = 0.04) {
  const p = rnd() * TAU, q = rnd() * TAU, n = Math.round(turns * 44), out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = t * turns * TAU + p;
    const r = R * lerp(r0, 1, t) * (1 + wob * (Math.sin(a * 3 + q) + 0.6 * Math.sin(a * 1.37 + p)));
    out.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  return out;
}

// ---------- roti and friends ----------
register('roti_canai', (ctx, s, o) => {
  const { d, rnd } = o, R = s * 0.4, base = cooked([244, 232, 204], [238, 182, 88], [44, 27, 16], d);
  layer(ctx, s, (g) => {
    // Two ragged sheets under the coil: crisp torn edges
    for (const [k, amp] of [[0.99, 0.045], [0.97, 0.03]]) {
      ragged(g, R * k, rnd, amp, 130);
      g.fillStyle = rad(g, -R * 0.2, -R * 0.25, 0, 0, 0, R, [0, col(tone(base, 0.2))], [0.6, col(base)], [1, col(warm(base, k > 0.98 ? 0.75 : 0.35))]);
      g.fill();
    }
    g.save();
    g.clip();
    texture(g, -R * 1.1, -R * 1.1, R * 2.2, R * 2.2, noiseTex(256, 72, 22, 22, 1.6), 0.5, 'soft-light');
    const lit = litAt(d);
    // Each coil is a soft roll: bright on top, warm in the groove
    const coil = spiralPts(R * 0.98, 4.6, rnd, 0.055);
    g.lineCap = 'round';
    for (let i = 0; i < coil.length - 1; i += 5) {
      const k = 0.5 + rnd() * 0.5, part = coil.slice(i, i + 6);
      for (const [w, a] of [[0.05, 0.12], [0.028, 0.16], [0.012, 0.26]]) {
        g.lineWidth = s * w;
        g.strokeStyle = col(warm(base, 1), a * k * (0.5 + 0.5 * clamp(d)));
        line(g, part, s * 0.004, s * 0.005);
        g.stroke();
      }
      g.lineWidth = s * 0.018;
      g.strokeStyle = `rgba(255,246,214,${0.24 * k * lit})`;
      line(g, part, -s * 0.02, -s * 0.022);
      g.stroke();
    }
    blisters(g, 95, rnd, R, R, s, d, 1.15);
    // Torn flakes following the coil: short, broken, all at slightly different angles
    for (let i = 0; i < 64; i++) {
      const a = rnd() * TAU, r0 = R * Math.sqrt(rnd()) * 0.97, arc = (0.1 + rnd() * 0.3) * R / Math.max(r0, R * 0.25), drift = (rnd() - 0.35) * 0.16, pts = [];
      for (let k = 0; k <= 8; k++) {
        const rr = r0 * (1 + (drift * k) / 8) + Math.sin(k * 1.9 + a) * s * 0.0022;
        pts.push([Math.cos(a + (arc * k) / 8) * rr, Math.sin(a + (arc * k) / 8) * rr]);
      }
      ridge(g, pts, s * (0.008 + rnd() * 0.016), rnd, 0.6, 4, lit);
    }
    g.restore();
    dome(g, 0, 0, R, 0.14, 0.24);
    for (let i = 0; i < 12; i++) shine(g, (rnd() * 1.5 - 0.9) * R, (rnd() * 1.5 - 0.9) * R, s * (0.015 + rnd() * 0.025), s * 0.009, rnd() * 3, 0.5 * wet(d));
  }, SHADOW);
}, COOK);

register('roti_doh', (ctx, s, o) => {
  const { rnd } = o, R = s * 0.4;
  layer(ctx, s, (g) => {
    ragged(g, R, rnd, 0.035);
    g.fillStyle = rad(g, 0, 0, R * 0.1, 0, 0, R * 1.05, [0, 'rgba(246,236,210,0.62)'], [0.7, 'rgba(244,232,204,0.78)'], [1, 'rgba(240,226,194,0.95)']);
    g.fill();
    // Thicker rolled rim
    g.lineWidth = s * 0.014;
    g.strokeStyle = 'rgba(253,246,226,0.8)';
    g.stroke();
    g.save();
    g.clip();
    // Thin windows where the dough was stretched furthest
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 12; i++) soft(g, (rnd() * 1.3 - 0.65) * R, (rnd() * 1.3 - 0.65) * R, R * (0.18 + rnd() * 0.24), R * (0.14 + rnd() * 0.16), [0, 0, 0], 0.3, rnd() * 3);
    g.globalCompositeOperation = 'source-over';
    // Ruffles: soft gathers running in from the rim, each a dark valley beside a lit crest
    for (let i = 0; i < 54; i++) {
      const a = (i / 54) * TAU + rnd() * 0.1, len = R * (0.1 + rnd() * rnd() * 0.42), w = R * (0.018 + rnd() * 0.03);
      const x = Math.cos(a) * (R - len * 0.5), y = Math.sin(a) * (R - len * 0.5), lean = a + (rnd() - 0.5) * 0.5;
      soft(g, x, y, len, w * 1.3, [128, 92, 48], 0.42, lean);
      soft(g, x - w * 0.9, y - w * 0.9, len, w, [255, 252, 240], 0.85, lean);
    }
    // Broad, barely visible stretch waves
    for (let i = 0; i < 7; i++) {
      const x = (rnd() - 0.5) * R, y = (rnd() - 0.5) * R, a = -0.5 + rnd() * 0.7;
      soft(g, x, y, R * 0.5, R * 0.045, [140, 104, 60], 0.2, a);
      soft(g, x - R * 0.03, y - R * 0.05, R * 0.5, R * 0.04, [255, 252, 240], 0.45, a);
    }
    g.restore();
    dome(g, 0, 0, R, 0.08, 0.14);
    gloss(g, -R * 0.35, -R * 0.4, R * 0.42, R * 0.13, -0.7, 0.75);
    gloss(g, R * 0.3, R * 0.28, R * 0.34, R * 0.09, -0.7, 0.5);
    for (let i = 0; i < 16; i++) shine(g, (rnd() * 1.4 - 0.75) * R, (rnd() * 1.4 - 0.75) * R, s * (0.012 + rnd() * 0.025), s * 0.009, rnd() * 3, 0.7);
  }, THIN);
}, { group: 'cooked' });

register('roti_telur', (ctx, s, o) => {
  const { d, rnd } = o, r = s * 0.345;
  layer(ctx, s, (g) => {
    g.rotate(-0.12);
    // Egg that ran out of the folds and set into a thin frill
    const egg = cooked([252, 214, 110], [240, 178, 62], [50, 32, 18], d);
    for (const [k, c] of [[1.05, tone(egg, -0.18)], [1.03, egg]]) {
      squarish(g, r * k, r * k * 0.97, rnd, 0.026, 90, 5);
      g.fillStyle = col(c);
      g.fill();
    }
    dome(g, 0, 0, r * 1.45, 0.1, 0.2);
    layer(g, s, (h) => {
      parcel(h, r, r * 0.96, s, o, 26);
      dome(h, 0, 0, r * 1.4, 0.1, 0.22);
    }, THIN);
  }, SHADOW);
}, COOK);

// Minced filling: used in the cuts and at the open ends of the murtabak.
function mince(g, x, y, s, d, rnd) {
  const k = rnd(), r = s * (0.011 + rnd() * 0.014);
  const c = k < 0.55 ? cooked([176, 96, 80], [116, 62, 32], [30, 18, 12], d) : k < 0.82 ? cooked([252, 214, 110], [246, 192, 70], [56, 36, 20], d) : cooked([200, 130, 160], [172, 92, 104], [44, 24, 20], d);
  fillBlob(g, x + r * 0.35, y + r * 0.45, r, r * 0.8, rnd, 'rgba(30,12,4,0.45)', 0.25, 7);
  fillBlob(g, x, y, r, r * 0.8, rnd, col(vary(c, rnd, 0.16)), 0.25, 7);
  gloss(g, x - r * 0.3, y - r * 0.3, r * 0.45, r * 0.28, -0.6, 0.45 * wet(d));
}

register('murtabak', (ctx, s, o) => {
  const { d, rnd } = o, rx = s * 0.36, ry = s * 0.34, side = Math.ceil(s * 0.9);
  // One whole parcel, then six cut pieces of it. The cuts open up as it cooks.
  const whole = makeCanvas(side, side), w = whole.getContext('2d');
  w.translate(side / 2, side / 2);
  parcel(w, rx, ry, s, o, 20);
  const gap = s * lerp(0.004, 0.036, clamp(d));
  layer(ctx, s, (g) => {
    g.rotate(0.07);
    const cw = (rx * 2) / 3;
    g.fillStyle = col(cooked([170, 104, 74], [104, 54, 26], [24, 15, 10], d));
    g.fillRect(-cw * 0.7, -gap, cw * 1.4, gap * 2);
    for (const x of [-0.5, 0.5]) for (let k = 0; k < 6; k++) mince(g, x * (cw + gap) + (rnd() - 0.5) * gap, (rnd() - 0.5) * gap, s * 0.95, d, rnd);
    const pieces = [];
    for (const j of [0, 1]) for (const i of [0, 1, 2]) pieces.push([i, j, (rnd() - 0.5) * 0.05, (rnd() - 0.5) * s * 0.008]);
    for (const [i, j, rot, off] of pieces) {
      const cx = (i - 1) * (cw + gap), cy = (j - 0.5) * (ry + gap) + off;
      g.save();
      g.translate(cx, cy);
      g.rotate(rot * clamp(d));
      // Cut faces lean outwards at the bottom and right, so the filling shows there
      const lean = gap * 0.85;
      g.fillStyle = col(cooked([170, 104, 74], [104, 54, 26], [24, 15, 10], d));
      if (i < 2) g.fillRect(0, -ry * 0.47, cw / 2 + lean, ry * 0.94);
      if (j < 1) g.fillRect(-cw * 0.47, 0, cw * 0.94, ry / 2 + lean);
      for (let k = 0; k < 22; k++) {
        const t = rnd() - 0.5, u = rnd() * 0.95;
        if (i < 2) mince(g, cw / 2 + lean * u, t * ry * 0.92, s * 0.95, d, rnd);
        if (j < 1) mince(g, t * cw * 0.96, ry / 2 + lean * u, s * 0.95, d, rnd);
      }
      layer(g, Math.max(cw, ry), (h) => {
        h.save();
        h.beginPath();
        // Outer sides stay open so the ragged rim is kept
        const l = i ? -cw / 2 : -cw, r = i < 2 ? cw / 2 : cw, t = j ? -ry / 2 : -ry, b = j < 1 ? ry / 2 : ry;
        h.rect(l, t, r - l, b - t);
        h.clip();
        h.drawImage(whole, -side / 2 - (i - 1) * cw, -side / 2 - (j - 0.5) * ry);
        // Pillow: each piece bulges with filling
        h.globalCompositeOperation = 'source-atop';
        h.fillStyle = rad(h, -cw * 0.12, -ry * 0.16, 0, 0, 0, ry * 0.72, [0, 'rgba(255,246,214,0.24)'], [0.5, 'rgba(255,240,200,0)'], [0.72, 'rgba(60,24,4,0)'], [1, 'rgba(60,24,4,0.42)']);
        h.fillRect(-cw, -ry, cw * 2, ry * 2);
        h.restore();
      }, { blur: 0.03, dx: 0.014, dy: 0.02, a: 0.5 }, 1.5);
      g.restore();
    }
    // Crumbs that fell out
    for (let i = 0; i < 9; i++) {
      const a = rnd() * TAU;
      mince(g, Math.cos(a) * rx * 1.2, Math.sin(a) * ry * 1.17, s * 0.7 * clamp(d + 0.05), d, rnd);
    }
  }, SHADOW);
}, COOK);

register('roti_tisu', (ctx, s, o) => {
  const { d, rnd } = o, base = cooked([246, 236, 212], [232, 172, 82], [46, 28, 16], d);
  layer(ctx, s, (g) => {
    g.rotate(0.12);
    // Cone standing on its wide end, seen from above and slightly in front: tip up, frilled rim down.
    const tip = [-s * 0.02, -s * 0.42], n = 60, rim = [];
    const p = rnd() * TAU, q = rnd() * TAU;
    for (let i = 0; i <= n; i++) {
      const t = i / n, a = Math.PI * (1.02 - t * 1.04);
      const k = 1 + 0.02 * Math.sin(t * 22 + p) + 0.016 * Math.sin(t * 47 + q) + (rnd() - 0.5) * 0.022;
      rim.push([Math.cos(a) * s * 0.37 * k, s * 0.2 + Math.sin(a) * s * 0.2 * k]);
    }
    const cone = () => {
      g.beginPath();
      g.moveTo(tip[0], tip[1]);
      g.quadraticCurveTo(-s * 0.13, -s * 0.1, rim[0][0], rim[0][1]);
      rim.forEach(([x, y]) => g.lineTo(x, y));
      g.quadraticCurveTo(s * 0.11, -s * 0.1, tip[0], tip[1]);
      g.closePath();
    };
    cone();
    g.fillStyle = lin(g, -s * 0.36, 0, s * 0.38, 0, [0, col(tone(base, -0.12), 0.93)], [0.3, col(tone(base, 0.3), 0.9)], [0.62, col(base, 0.92)], [1, col(tone(base, -0.32), 0.96)]);
    g.fill();
    g.save();
    g.clip();
    // Fine folds, all running to the tip
    for (let i = 0; i < 64; i++) {
      const t = rnd(), e = rim[Math.floor(t * n)], e2 = rim[Math.min(n, Math.floor(t * n) + 1 + Math.floor(rnd() * 3))];
      const up = rnd() > 0.5, a = 0.05 + rnd() * 0.13, k0 = rnd() * rnd() * 0.5;
      const sx = lerp(tip[0], e[0], k0), sy = lerp(tip[1], e[1], k0);
      const bend = (t - 0.5) * -s * 0.09;
      g.fillStyle = lin(g, sx, sy, e[0], e[1], [0, up ? 'rgba(255,240,200,0)' : 'rgba(110,52,10,0)'], [0.6, up ? `rgba(255,240,200,${a * 2})` : `rgba(110,52,10,${a * 1.3})`], [1, up ? `rgba(255,240,200,${a * 1.2})` : `rgba(110,52,10,${a * 1.7})`]);
      g.beginPath();
      g.moveTo(sx, sy);
      g.quadraticCurveTo((sx + e[0]) / 2 + bend, (sy + e[1]) / 2, e[0], e[1]);
      g.lineTo(e2[0], e2[1]);
      g.quadraticCurveTo((sx + e2[0]) / 2 + bend, (sy + e2[1]) / 2, sx, sy);
      g.fill();
    }
    texture(g, -s * 0.5, -s * 0.5, s, s, noiseTex(256, 73, 12, 34, 1.7), 0.4, 'soft-light');
    g.save();
    g.translate(0, s * 0.12);
    blisters(g, 120, rnd, s * 0.38, s * 0.27, s, d, 0.6);
    g.restore();
    // The wrapped seam: the sheet winds round the cone
    const seam = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      seam.push([lerp(tip[0], s * 0.2, t) - Math.sin(t * Math.PI) * s * 0.1 + Math.sin(t * 15) * s * 0.004, lerp(tip[1], s * 0.4, t)]);
    }
    ridge(g, seam, s * 0.03, rnd, 1.1, 6, litAt(d));
    // Darker, crisper rim
    g.lineJoin = 'round';
    for (const [w, a] of [[0.07, 0.16], [0.03, 0.26], [0.01, 0.4]]) {
      g.strokeStyle = col(cooked([200, 170, 120], [136, 68, 20], [14, 9, 6], d), a);
      g.lineWidth = s * w;
      line(g, rim);
      g.stroke();
    }
    g.restore();
    shade(g, tip[0] + s * 0.012, tip[1] + s * 0.03, s * 0.02, s * 0.04, 0.25, 0.1);
    // Long sheen down the lit side
    gloss(g, -s * 0.13, s * 0.06, s * 0.2, s * 0.028, -1.15, 0.6 * wet(d));
    for (let i = 0; i < 12; i++) shine(g, (rnd() - 0.62) * s * 0.55, s * (0.02 + rnd() * 0.3), s * (0.012 + rnd() * 0.02), s * 0.006, -1.2 + rnd() * 0.5, 0.55 * wet(d));
  }, { blur: 0.06, dx: 0.035, dy: 0.04, a: 0.42 });
}, COOK);

register('tosai', (ctx, s, o) => {
  const { d, rnd } = o, R = s * 0.41, base = cooked([244, 238, 220], [240, 204, 134], [50, 31, 18], d);
  const side = Math.ceil(s), disc = makeCanvas(side, side), g0 = disc.getContext('2d');
  g0.translate(side / 2, side / 2);
  ragged(g0, R * 0.97, rnd, 0.014, 120);
  const edge = cooked([238, 228, 204], [170, 92, 34], [20, 12, 8], d);
  g0.fillStyle = rad(g0, 0, 0, 0, 0, 0, R, [0, col(tone(base, 0.32))], [0.45, col(tone(base, 0.08))], [0.85, col(mix(base, edge, 0.45))], [1, col(edge)]);
  g0.fill();
  g0.save();
  g0.globalCompositeOperation = 'source-atop';
  // The ladle's spiral: broad brown bands with pale valleys
  const sp = spiralPts(R * 0.95, 6, rnd, 0.012, 0.06);
  const band = cooked([222, 210, 182], [168, 88, 30], [16, 10, 7], d);
  g0.lineCap = 'round';
  for (let i = 0; i < sp.length - 1; i += 4) {
    const k = 0.45 + rnd() * 0.55, part = sp.slice(i, i + 5);
    for (const [w, a] of [[0.036, 0.13], [0.022, 0.2], [0.01, 0.26]]) {
      g0.lineWidth = s * w;
      g0.strokeStyle = col(band, a * k);
      line(g0, part);
      g0.stroke();
    }
    g0.lineWidth = s * 0.006;
    g0.strokeStyle = `rgba(255,250,226,${0.4 * k * litAt(d)})`;
    line(g0, part, -s * 0.013, -s * 0.014);
    g0.stroke();
  }
  // Lace: pinholes from the fermented batter, denser towards the rim
  scatter(620, rnd, R, R, (x, y, rot, _i, e) => {
    const r = s * (0.0022 + rnd() * 0.0045) * (0.6 + e * 0.7);
    ellipse(g0, x, y, r, r * 0.8, rot);
    g0.fillStyle = col(tone(band, -0.25), 0.2 + rnd() * 0.45);
    g0.fill();
    ellipse(g0, x + r * 0.7, y + r * 0.8, r * 0.6, r * 0.5, rot);
    g0.fillStyle = `rgba(255,248,222,${0.4 * litAt(d)})`;
    g0.fill();
  }, 0.42);
  blisters(g0, 40, rnd, R * 0.9, R * 0.9, s, d, 0.6);
  g0.restore();
  layer(ctx, s, (g) => {
    g.rotate(0.35);
    // The crisp edge lifts and folds over as it cooks.
    const cut = R * lerp(1.05, 0.44, clamp(d * 1.15 - 0.15));
    g.save();
    g.beginPath();
    g.rect(-s, -s, s + cut, s * 2);
    g.clip();
    g.drawImage(disc, -side / 2, -side / 2);
    g.restore();
    dome(g, 0, 0, R, 0.1, 0.16);
    layer(g, s, (h) => {
      h.beginPath();
      h.rect(-s, -s, s + cut, s * 2);
      h.clip();
      h.translate(2 * cut, 0);
      h.scale(-1, 1);
      h.drawImage(disc, -side / 2, -side / 2);
      h.setTransform(1, 0, 0, 1, h.canvas.width / 2, h.canvas.height / 2);
      h.globalCompositeOperation = 'source-atop';
      h.fillStyle = col(cooked([238, 230, 208], [196, 116, 44], [26, 16, 10], d), 0.42);
      h.fillRect(-s, -s, s * 2, s * 2);
      // Rounded fold: bright along the bend
      h.fillStyle = lin(h, cut - s * 0.13, 0, cut, 0, [0, 'rgba(255,240,200,0)'], [0.6, `rgba(255,240,200,${0.42 * litAt(d)})`], [0.85, 'rgba(120,60,14,0.05)'], [1, 'rgba(90,40,8,0.5)']);
      h.fillRect(cut - s * 0.13, -s, s * 0.14, s * 2);
    }, { blur: 0.03, dx: 0.004, dy: 0.012, a: 0.5 });
    for (let i = 0; i < 9; i++) shine(g, (rnd() * 1.1 - 0.85) * R, (rnd() * 1.4 - 0.75) * R, s * (0.02 + rnd() * 0.03), s * 0.01, rnd() * 3, 0.35 * wet(d));
  }, THIN);
}, COOK);

register('papadom_goreng', (ctx, s, o) => {
  const { d, rnd } = o, base = cooked([238, 218, 156], [240, 200, 112], [52, 32, 18], d);
  const puff = clamp(d * 1.2);
  for (const [cx, cy, R] of [[0.1, 0.09, 0.29], [-0.08, -0.07, 0.32]]) {
    layer(ctx, s, (g) => {
      g.translate(cx * s, cy * s);
      const r = R * s;
      ragged(g, r * lerp(0.86, 0.97, puff), rnd, lerp(0.006, 0.034, puff), 100);
      g.fillStyle = rad(g, -r * 0.2, -r * 0.2, 0, 0, 0, r, [0, col(tone(base, 0.24))], [0.7, col(base)], [1, col(tone(base, -0.2))]);
      g.fill();
      g.save();
      g.globalCompositeOperation = 'source-atop';
      // Warps: the disc buckles in the oil
      for (let i = 0; i < 7; i++) {
        const a = rnd() * TAU, x = Math.cos(a) * r * 0.75, y = Math.sin(a) * r * 0.75;
        soft(g, x, y, r * 0.42, r * 0.17, i % 2 ? [255, 246, 208] : [120, 62, 14], (i % 2 ? 0.5 * litAt(d) : 0.3) * puff, a);
      }
      // Bubbles, big ones last
      scatter(210, rnd, r * 0.95, r * 0.95, (x, y, rot, i) => {
        const q = rnd(), b = r * (0.014 + q * q * q * 0.12);
        const k = puff * (0.6 + rnd() * 0.4);
        soft(g, x + b * 0.35, y + b * 0.45, b * 1.1, b * 0.95, warm(base, 0.9), 0.45 * k, rot);
        ellipse(g, x, y, b, b * 0.85, rot);
        g.fillStyle = rad(g, x - b * 0.35, y - b * 0.4, 0, x, y, b, [0, col(tone(base, 0.5 * litAt(d)), k)], [0.55, col(tone(base, 0.12 * litAt(d)), k * 0.85)], [1, col(warm(base, 0.4), k * 0.55)]);
        g.fill();
        if (i % 3 === 0) gloss(g, x - b * 0.35, y - b * 0.38, b * 0.4, b * 0.24, -0.6, 0.75 * k * wet(d));
      });
      // Cumin and pepper specks
      scatter(70, rnd, r * 0.95, r * 0.95, (x, y, rot) => {
        ellipse(g, x, y, s * 0.006, s * 0.0028, rot);
        g.fillStyle = 'rgba(70,40,16,0.7)';
        g.fill();
      });
      blisters(g, 16, rnd, r * 1.02, r * 1.02, s, d < 1 ? d * 0.6 : d - 0.4, 0.7);
      g.restore();
      dome(g, 0, 0, r, 0.1, 0.24);
    }, SHADOW);
  }
}, COOK);

// ---------- bread ----------
// One thick slice, lying flat. top = crumb colour, crust = rim colour. marks 0..1 = grill lines.
function slice(g, s, w, o, top, crust, marks, soft2) {
  const { d, rnd } = o, h = w * 0.96, q = 9;
  layer(g, s, (c) => {
    // Side of the slice peeking out at the bottom right gives it thickness
    const t = s * (soft2 ? 0.034 : 0.022);
    c.save();
    c.translate(t * 0.6, t);
    squarish(c, w / 2, h / 2, rnd, 0.008, 60, q);
    c.fillStyle = lin(c, -w / 2, -h / 2, w / 2, h / 2, [0, col(tone(crust, 0.05))], [1, col(tone(crust, -0.32))]);
    c.fill();
    c.restore();
    squarish(c, w / 2, h / 2, rnd, 0.008, 60, q);
    c.fillStyle = col(crust);
    c.fill();
    squarish(c, w * 0.468, h * 0.468, rnd, 0.008, 60, q);
    c.save();
    c.clip();
    c.fillStyle = lin(c, -w / 2, -h / 2, w / 2, h / 2, [0, col(tone(top, 0.12))], [0.6, col(top)], [1, col(tone(top, -0.1))]);
    c.fillRect(-w, -h, w * 2, h * 2);
    texture(c, -w, -h, w * 2, h * 2, noiseTex(256, 74, 40, 40, 1.6), soft2 ? 0.25 : 0.4, 'soft-light');
    if (marks > 0) {
      // Toasting is uneven: darker towards the rim and in patches
      const e = cooked([230, 200, 150], [138, 70, 24], [10, 7, 5], d);
      c.fillStyle = rad(c, -w * 0.05, -h * 0.05, w * 0.2, 0, 0, w * 0.68, [0, col(e, 0)], [1, col(e, 0.75 * marks)]);
      c.fillRect(-w, -h, w * 2, h * 2);
    }
    // Crumb: open pores with a lit lower lip
    scatter(soft2 ? 420 : 560, rnd, w * 0.66, h * 0.66, (x, y, rot) => {
      const k = rnd(), r = s * (0.002 + k * k * k * 0.0085);
      ellipse(c, x, y, r * 1.3, r, rot);
      c.fillStyle = col(tone(top, -0.5), soft2 ? 0.2 : 0.38);
      c.fill();
      ellipse(c, x + r * 0.6, y + r * 0.8, r, r * 0.6, rot);
      c.fillStyle = `rgba(255,250,232,${(soft2 ? 0.55 : 0.26) * litAt(d)})`;
      c.fill();
    });
    if (marks > 0) {
      c.save();
      c.rotate(-0.75);
      const m = cooked([200, 150, 90], [74, 34, 12], [6, 4, 3], d);
      for (let i = -3; i <= 3; i++) {
        const pts = wavy(-w * 0.8, i * w * 0.185, w * 0.8, i * w * 0.185, s * 0.0014, rnd, 30);
        for (let k = 0; k < 30; k += 3) {
          const a = marks * (0.5 + rnd() * 0.5);
          c.lineCap = 'butt';
          for (const [lw, al] of [[0.03, 0.2], [0.019, 0.42], [0.01, 0.5]]) {
            c.lineWidth = s * lw;
            c.strokeStyle = col(m, al * a);
            line(c, pts.slice(k, k + 4));
            c.stroke();
          }
        }
      }
      c.restore();
    }
    c.restore();
    // Rounded crust edge
    squarish(c, w * 0.482, h * 0.482, rnd, 0.008, 60, q);
    c.lineWidth = s * 0.009;
    c.strokeStyle = lin(c, -w / 2, -h / 2, w / 2, h / 2, [0, `rgba(255,236,196,${d > 1.5 ? 0.15 : 0.55})`], [0.5, 'rgba(255,236,196,0)'], [1, 'rgba(50,20,4,0.4)']);
    c.stroke();
    dome(c, 0, 0, w * 0.74, soft2 ? 0.2 : 0.1, 0.16);
  }, SHADOW, 1.2);
}

// Butter and kaya are separate plated items (an order can leave them off), so the toast is painted bare.
register('roti_bakar', (ctx, s, o) => {
  const top = cooked([250, 243, 224], [214, 146, 66], [36, 23, 15], o.d);
  const crust = cooked([196, 132, 70], [140, 74, 28], [20, 13, 9], o.d);
  for (const [x, y, rot] of [[0.125, -0.115, 0.1], [-0.125, 0.115, -0.1]]) {
    ctx.save();
    ctx.translate(x * s, y * s);
    ctx.rotate(rot);
    slice(ctx, s, s * 0.5, o, top, crust, clamp(o.d * 1.1 - 0.1), false);
    ctx.restore();
  }
}, COOK);

register('roti_kukus', (ctx, s, o) => {
  const { d, rnd } = o;
  const top = cooked([240, 231, 208], [255, 252, 243], [122, 92, 58], d);
  const crust = cooked([198, 138, 80], [214, 160, 102], [74, 46, 26], d);
  for (const [x, y, rot] of [[0.12, -0.11, 0.07], [-0.12, 0.11, -0.08]]) {
    ctx.save();
    ctx.translate(x * s, y * s);
    ctx.rotate(rot);
    slice(ctx, s, s * (0.485 + 0.025 * clamp(d)), o, top, crust, 0, true);
    // Damp patches and tiny condensation beads; past perfect it turns soggy and stained
    const w = s * 0.2;
    for (let i = 0; i < 9; i++) {
      const px = (rnd() * 2 - 1) * w, py = (rnd() * 2 - 1) * w, r = s * (0.03 + rnd() * 0.05);
      soft(ctx, px, py, r, r * 0.7, [70, 42, 20], 0.55 * clamp(d - 1), rnd() * 3);
      gloss(ctx, px, py, r * 0.8, r * 0.35, -0.6, 0.5 * clamp(d) * wet(d));
    }
    for (let i = 0; i < 26; i++) {
      const px = (rnd() * 2 - 1) * w, py = (rnd() * 2 - 1) * w, r = s * (0.003 + rnd() * 0.004);
      shade(ctx, px + r * 0.4, py + r * 0.6, r * 1.3, r * 1.2, 0.28 * clamp(d) * wet(d));
      gloss(ctx, px - r * 0.2, py - r * 0.2, r, r, 0, 0.95 * clamp(d) * wet(d));
    }
    ctx.restore();
  }
}, COOK);

// A pleated bun. shine 0..1; stain 0..1 = over-steamed.
function bun(ctx, s, R, rnd, c, shine, stain) {
  layer(ctx, s, (g) => {
    blobPath(g, 0, 0, R, R * 0.97, rnd, 0.018, 18);
    g.fillStyle = rad(g, -R * 0.3, -R * 0.35, R * 0.05, 0, 0, R * 1.04, [0, col(tone(c, 0.35))], [0.55, col(c)], [0.86, col(tone(c, -0.12))], [1, col(mix(tone(c, -0.3), [150, 110, 70], 0.25))]);
    g.fill();
    g.save();
    g.clip();
    texture(g, -R, -R, R * 2, R * 2, noiseTex(256, 75, 30, 30, 1.3), 0.12 + stain * 0.5, 'soft-light');
    // Pleats: each one sweeps out from the twist and fades into the smooth side
    const n = 15, twist = 1.15;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * TAU + rnd() * 0.12, len = R * (0.66 + rnd() * 0.14);
      const at = (t, da) => { const a = a0 + da + twist * (1 - t) * (1 - t); return [Math.cos(a) * len * (0.09 + 0.91 * t), Math.sin(a) * len * (0.09 + 0.91 * t)]; };
      const da = (TAU / n) * 0.62;
      const m = at(0.55, 0), lit = clamp(0.5 - (m[0] + m[1]) / (R * 1.6), 0.15, 1);
      // Dark valley: a tapering wedge
      for (const [wid, al] of [[1, 0.13], [0.55, 0.17], [0.24, 0.26]]) {
        g.beginPath();
        for (let k = 0; k <= 12; k++) g.lineTo(...at(k / 12, 0));
        for (let k = 12; k >= 0; k--) g.lineTo(...at(k / 12, da * wid * Math.sin(Math.PI * Math.min(1, 0.25 + (1 - k / 12) * 0.75)) * (1 - (k / 12) * 0.75)));
        g.closePath();
        g.fillStyle = rad(g, 0, 0, R * 0.05, 0, 0, len, [0, `rgba(112,82,50,${al * 1.5})`], [0.6, `rgba(112,82,50,${al})`], [1, 'rgba(112,82,50,0)']);
        g.fill();
      }
      // Lit crest beside it
      g.lineCap = 'round';
      for (const [w, al] of [[0.07, 0.3], [0.03, 0.55]]) {
        g.beginPath();
        for (let k = 0; k <= 12; k++) g.lineTo(...at(k / 12, -0.07));
        g.lineWidth = R * w;
        g.strokeStyle = rad(g, 0, 0, R * 0.04, 0, 0, len * 0.95, [0, `rgba(255,255,255,${al * lit})`], [0.6, `rgba(255,255,255,${al * lit * 0.8})`], [1, 'rgba(255,255,255,0)']);
        g.stroke();
      }
    }
    // The pinched twist in the middle
    shade(g, R * 0.02, R * 0.03, R * 0.2, R * 0.18, 0.3);
    fillBlob(g, 0, 0, R * 0.1, R * 0.09, rnd, col(tone(c, -0.02)), 0.15, 9);
    ridge(g, spiralPts(R * 0.095, 1.4, rnd, 0.03, 0.15), R * 0.035, rnd, 0.8);
    gloss(g, -R * 0.03, -R * 0.035, R * 0.06, R * 0.04, -0.6, 0.7);
    // Over-steamed: yellow-brown wrinkled skin
    for (let i = 0; i < 26; i++) {
      const a = rnd() * TAU, r = R * Math.sqrt(rnd());
      soft(g, Math.cos(a) * r, Math.sin(a) * r, R * (0.12 + rnd() * 0.16), R * (0.1 + rnd() * 0.08), [66, 40, 18], 0.42 * stain, rnd() * 3);
    }
    g.restore();
    dome(g, 0, 0, R, 0.12 + shine * 0.14, 0.2);
    gloss(g, -R * 0.46, -R * 0.5, R * 0.26, R * 0.12, -0.75, 0.75 * shine);
    gloss(g, -R * 0.68, -R * 0.12, R * 0.1, R * 0.05, -1.3, 0.5 * shine);
  }, { blur: 0.05, dx: 0.022, dy: 0.032, a: 0.42 });
}

register('pau_mentah', (ctx, s, o) => {
  bun(ctx, s, s * 0.34, o.rnd, [240, 230, 206], 0, 0);
}, { group: 'cooked' });

register('pau_kukus', (ctx, s, o) => {
  const { d } = o;
  const R = s * (d < 1 ? lerp(0.34, 0.4, d) : lerp(0.4, 0.36, d - 1));
  bun(ctx, s, R, o.rnd, cooked([240, 230, 206], [253, 251, 245], [118, 86, 52], d), clamp(d) * wet(d), clamp(d - 1));
}, COOK);

// ---------- fried ----------
register('pisang_goreng', (ctx, s, o) => {
  const { d, rnd } = o, crust = cooked([240, 224, 178], [222, 146, 48], [48, 27, 13], d);
  for (const [cx, cy, rot, len, bend] of [[0.02, -0.215, -0.32, 0.6, 0.12], [-0.02, 0.0, -0.42, 0.66, 0.1], [0.03, 0.215, -0.26, 0.6, 0.13]]) {
    layer(ctx, s, (g) => {
      g.translate(cx * s, cy * s);
      g.rotate(rot);
      const L = len * s, W = s * 0.088;
      const spine = (t) => [(t - 0.5) * L, -Math.sin(t * Math.PI) * L * bend + L * bend * 0.6];
      // Lumpy batter body with a few crisp drips
      for (let i = 0; i <= 26; i++) {
        const t = i / 26, [x, y] = spine(t), r = W * (0.72 + 0.4 * Math.sin(Math.PI * clamp(t * 0.88 + 0.06))) * (0.93 + rnd() * 0.16);
        fillBlob(g, x, y, r, r, rnd, col(warm(crust, 0.3)), 0.1, 10);
      }
      for (let i = 0; i < 20; i++) {
        const [x, y] = spine(rnd()), sd = rnd() > 0.5 ? 1 : -1, r = s * (0.008 + rnd() * 0.016);
        fillBlob(g, x + (rnd() - 0.5) * W, y + sd * W * (0.9 + rnd() * 0.12), r * 1.7, r * 1.1, rnd, col(vary(tone(crust, -0.06), rnd, 0.14)), 0.35, 8);
      }
      g.save();
      g.globalCompositeOperation = 'source-atop';
      // Craggy crust, following the curve
      for (let i = 0; i < 700; i++) {
        const [x, y] = spine(rnd() * 1.22 - 0.11), v = (rnd() + rnd() - 1) * 1.35, k = rnd();
        const r = s * (0.004 + k * k * k * 0.016), px = x + (rnd() - 0.5) * s * 0.03, py = y + v * W;
        const c = vary(warm(crust, Math.abs(v) * 0.22), rnd, 0.1), a = rnd() * TAU;
        ellipse(g, px + r * 0.4, py + r * 0.5, r, r * 0.72, a);
        g.fillStyle = col(warm(crust, 0.8), 0.3);
        g.fill();
        ellipse(g, px, py, r, r * 0.72, a);
        g.fillStyle = col(c);
        g.fill();
      }
      // Lumps in the batter: a lit top and a warm hollow below it
      for (let i = 0; i < 34; i++) {
        const [x, y] = spine(rnd() * 1.1 - 0.05), v = (rnd() * 2 - 1) * 0.8, q = s * (0.012 + rnd() * 0.022);
        soft(g, x + q * 0.5, y + v * W + q * 0.6, q, q * 0.6, warm(crust, 0.9), 0.5, -0.3);
        soft(g, x - q * 0.1, y + v * W - q * 0.2, q, q * 0.65, tone(crust, 0.4 * litAt(d)), 0.6, -0.3);
      }
      // Deeper browning on the high spots, soft roundness across the width
      for (let i = 0; i < 16; i++) {
        const [x, y] = spine(rnd());
        soft(g, x, y + (rnd() - 0.5) * W * 1.6, s * (0.02 + rnd() * 0.03), s * 0.018, cooked([226, 190, 120], [160, 80, 22], [16, 9, 6], d), 0.5 * clamp(d), rnd() * 3);
      }
      for (let i = 0; i <= 18; i++) {
        const [x, y] = spine(i / 18);
        soft(g, x - s * 0.01, y - W * 0.5, W * 0.9, W * 0.5, [255, 240, 196], d > 1.6 ? 0.04 : 0.11);
        soft(g, x + s * 0.01, y + W * 0.95, W * 0.95, W * 0.55, [50, 20, 2], 0.24);
      }
      g.restore();
      for (let i = 0; i < 9; i++) {
        const [x, y] = spine(0.08 + rnd() * 0.84);
        gloss(g, x, y - W * (0.15 + rnd() * 0.55), s * (0.01 + rnd() * 0.014), s * 0.007, rnd() * 2 - 1, 0.7 * wet(d) * clamp(d + 0.2));
      }
    }, SHADOW, 1.5);
  }
}, COOK);

// One battered squid ring.
function squid(ctx, s, r, o) {
  const { d, rnd } = o, crust = cooked([248, 238, 206], [242, 188, 96], [52, 31, 17], d);
  const flat = 0.72 + rnd() * 0.24, rot = rnd() * TAU, w = r * 0.62, a0 = rnd() * TAU;
  layer(ctx, r * 2.6, (g) => {
    g.rotate(rot);
    const n = 34, pts = [];
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * TAU;
      pts.push([Math.cos(a) * r, Math.sin(a) * r * flat, w * (0.86 + rnd() * 0.28)]);
    }
    // White squid showing on the inner lip
    ellipse(g, 0, 0, r * 0.62, r * flat * 0.58);
    g.lineWidth = r * 0.17;
    g.strokeStyle = col(cooked([236, 226, 220], [252, 244, 226], [70, 46, 30], d));
    g.stroke();
    for (const [px, py, pw] of pts) fillBlob(g, px, py, pw * (0.56 + rnd() * 0.12), pw * (0.56 + rnd() * 0.12), rnd, col(warm(crust, 0.3)), 0.18, 8);
    g.save();
    g.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 210; i++) {
      const [px, py, pw] = pts[Math.floor(rnd() * n)], k = rnd(), q = s * (0.004 + k * k * k * 0.012);
      const cx = px + (rnd() - 0.5) * pw * 1.1, cy = py + (rnd() - 0.5) * pw * 1.1, a = rnd() * TAU;
      ellipse(g, cx + q * 0.45, cy + q * 0.55, q, q * 0.75, a);
      g.fillStyle = col(warm(crust, 0.8), 0.32);
      g.fill();
      ellipse(g, cx, cy, q, q * 0.75, a);
      g.fillStyle = col(vary(crust, rnd, 0.11));
      g.fill();
    }
    for (let i = 0; i < 7; i++) {
      const [px, py] = pts[Math.floor(rnd() * n)];
      soft(g, px, py, r * 0.3, r * 0.17, cooked([236, 220, 180], [190, 108, 34], [14, 9, 6], d), 0.5 * clamp(d), rnd() * 3);
    }
    // Tube roundness: light on the top-left of the tube, dark on the bottom-right, in page space
    const lx = Math.cos(-rot - 2.35), ly = Math.sin(-rot - 2.35);
    for (const [px, py, pw] of pts) {
      soft(g, px + lx * pw * 0.28, py + ly * pw * 0.28, pw * 0.42, pw * 0.42, [255, 248, 220], d > 1.6 ? 0.05 : 0.2);
      soft(g, px - lx * pw * 0.5, py - ly * pw * 0.5, pw * 0.45, pw * 0.45, [60, 26, 4], 0.2);
    }
    g.restore();
    for (let i = 0; i < 4; i++) {
      const [px, py, pw] = pts[Math.floor(rnd() * n)];
      gloss(g, px + lx * pw * 0.25, py + ly * pw * 0.25, s * 0.012, s * 0.007, rnd() * 3, 0.65 * wet(d));
    }
  }, { blur: 0.09, dx: 0.045, dy: 0.065, a: 0.5 }, 1.35);
}

// The crown of the squid: tapered legs that curl outwards from a knot.
function tentacles(ctx, s, x, y, rot, o) {
  const { d, rnd } = o, crust = cooked([244, 230, 204], [222, 150, 74], [46, 27, 15], d);
  ctx.save();
  ctx.translate(x, y);
  layer(ctx, s * 0.36, (g) => {
    g.rotate(rot);
    for (let k = 0; k < 7; k++) {
      const a = (k - 3) * 0.36 + (rnd() - 0.5) * 0.2, len = s * (0.095 + rnd() * 0.045), turn = (k < 3 ? -1 : 1) * (1.2 + rnd() * 1.6);
      let px = 0, py = 0;
      for (let i = 0; i <= 16; i++) {
        const t = i / 16, b = a + turn * t * t, w = s * lerp(0.017, 0.005, t), c = vary(crust, rnd, 0.14);
        px += (Math.cos(b) * len) / 16;
        py += (Math.sin(b) * len) / 16;
        fillBlob(g, px + w * 0.4, py + w * 0.5, w, w, rnd, col(tone(c, -0.5), 0.5), 0.2, 7);
        fillBlob(g, px, py, w, w, rnd, rad(g, px - w * 0.4, py - w * 0.4, 0, px, py, w * 1.1, [0, col(tone(c, 0.35 * litAt(d)))], [0.6, col(c)], [1, col(tone(c, -0.25))]), 0.2, 7);
      }
    }
  }, { blur: 0.06, dx: 0.03, dy: 0.05, a: 0.5 });
  ctx.restore();
}

register('sotong_goreng', (ctx, s, o) => {
  const { rnd } = o;
  const at = (x, y, r) => {
    ctx.save();
    ctx.translate(x * s, y * s);
    squid(ctx, s, r * s, o);
    ctx.restore();
  };
  shade(ctx, 0, s * 0.02, s * 0.36, s * 0.33, 0.4);
  // Tumbled, not arranged: three loose layers with different sizes
  const put = (list) => list.forEach(([x, y, r]) => at(x + (rnd() - 0.5) * 0.03, y + (rnd() - 0.5) * 0.03, r));
  put([[-0.24, -0.17, 0.105], [0.05, -0.27, 0.09], [0.26, -0.12, 0.11], [0.27, 0.13, 0.085], [0.1, 0.27, 0.105], [-0.17, 0.25, 0.09], [-0.29, 0.06, 0.1]]);
  tentacles(ctx, s, 0.2 * s, -0.24 * s, 0.4, o);
  tentacles(ctx, s, -0.27 * s, 0.17 * s, 2.7, o);
  put([[-0.13, -0.1, 0.12], [0.13, 0.09, 0.125], [-0.07, 0.14, 0.095], [0.1, -0.1, 0.085]]);
  tentacles(ctx, s, 0.0, 0.02 * s, 1.5, o);
}, COOK);

// ---------- rice, grill, sambal ----------
register('nasi_goreng', (ctx, s, o) => {
  const { d, rnd } = o, base = cooked([244, 236, 214], [222, 164, 94], [42, 26, 16], d), R = s * 0.385;
  layer(ctx, s, (g) => {
    blobPath(g, 0, 0, R * 0.9, R * 0.84, rnd, 0.1, 14);
    g.fillStyle = col(tone(base, -0.5));
    g.fill();
    const grain = (x, y, rot, k) => {
      const len = s * 0.0185 * (0.8 + rnd() * 0.4), wid = len * 0.43;
      ellipse(g, x + s * 0.004, y + s * 0.006, len, wid, rot);
      g.fillStyle = 'rgba(70,32,8,0.32)';
      g.fill();
      ellipse(g, x, y, len, wid, rot);
      g.fillStyle = col(vary(tone(base, k), rnd, 0.12));
      g.fill();
      ellipse(g, x - wid * 0.25, y - wid * 0.4, len * 0.55, wid * 0.25, rot);
      g.fillStyle = `rgba(255,246,220,${0.3 * wet(d)})`;
      g.fill();
    };
    const bits = (rr) => {
      // Kangkung: soft wilted leaves and stems
      scatter(9, rnd, R * rr, R * rr, (x, y, rot) => {
        const c = vary(cooked([82, 150, 60], [50, 98, 34], [24, 24, 14], d), rnd, 0.12), l = s * (0.042 + rnd() * 0.022);
        shade(g, x + s * 0.006, y + s * 0.01, l * 1.2, l * 0.7, 0.35, rot);
        fillBlob(g, x, y, l, l * 0.42, rnd, col(c), 0.22, 9, rot);
        strand(g, x - Math.cos(rot) * l * 1.5, y - Math.sin(rot) * l * 1.5, x + Math.cos(rot) * l * 0.7, y + Math.sin(rot) * l * 0.7, 0.12, s * 0.007, tone(c, 0.25), 0.25);
      });
      // Egg curds
      scatter(9, rnd, R * rr, R * rr, (x, y) => {
        const r = s * (0.026 + rnd() * 0.02), c = cooked([252, 226, 120], [248, 200, 82], [72, 48, 26], d);
        fillBlob(g, x + r * 0.2, y + r * 0.35, r, r * 0.75, rnd, 'rgba(50,20,4,0.4)', 0.25, 8);
        fillBlob(g, x, y, r, r * 0.75, rnd, col(vary(c, rnd, 0.1)), 0.28, 8);
        gloss(g, x - r * 0.3, y - r * 0.3, r * 0.5, r * 0.25, -0.6, 0.5 * wet(d));
      });
      // Ikan bilis
      scatter(10, rnd, R * rr, R * rr, (x, y, rot) => {
        const l = s * (0.07 + rnd() * 0.03), x1 = x + Math.cos(rot) * l, y1 = y + Math.sin(rot) * l;
        strand(g, x, y, x1, y1, 0.2, s * 0.018, vary(cooked([190, 176, 150], [150, 92, 40], [38, 24, 16], d), rnd, 0.1), 0.25);
        strand(g, x, y, lerp(x, x1, 0.7), lerp(y, y1, 0.7), 0.2, s * 0.004, cooked([236, 232, 220], [226, 206, 170], [70, 52, 38], d), 0);
      });
      // Chilli rings and slivers
      scatter(9, rnd, R * rr, R * rr, (x, y, rot, i) => {
        const c = cooked([224, 40, 26], [198, 32, 18], [52, 18, 12], d);
        if (i % 2) strand(g, x, y, x + Math.cos(rot) * s * 0.042, y + Math.sin(rot) * s * 0.042, 0.2, s * 0.014, c, 0.45);
        else {
          ellipse(g, x, y, s * 0.015, s * 0.012, rot);
          g.lineWidth = s * 0.007;
          g.strokeStyle = col(c);
          g.stroke();
        }
      });
    };
    scatter(620, rnd, R, R * 0.93, (x, y, rot, _i, e) => grain(x, y, rot, -0.16 - e * 0.12), 0.6);
    bits(0.86);
    scatter(560, rnd, R * 0.93, R * 0.87, (x, y, rot, _i, e) => grain(x, y, rot, 0.04 - e * 0.08), 0.6);
    bits(0.8);
    scatter(90, rnd, R * 0.85, R * 0.8, (x, y, rot) => grain(x, y, rot, 0.1), 0.6);
    dome(g, 0, 0, R, 0.14, 0.32);
    for (let i = 0; i < 12; i++) shine(g, (rnd() * 1.4 - 0.85) * R, (rnd() * 1.4 - 0.85) * R, s * 0.014, s * 0.007, rnd() * 3, 0.45 * wet(d));
  }, { blur: 0.04, dx: 0.015, dy: 0.02, a: 0.45 });
}, COOK);

register('satay_masak', (ctx, s, o) => {
  const { d, rnd } = o;
  const meat = cooked([238, 196, 116], [198, 120, 40], [38, 22, 13], d);
  const char = cooked([190, 130, 60], [48, 22, 10], [8, 6, 5], d);
  const stick = cooked([226, 196, 142], [208, 168, 106], [84, 58, 36], d);
  ctx.save();
  ctx.rotate(-0.5);
  for (let k = 0; k < 4; k++) {
    const y0 = (k - 1.5) * s * 0.15, slip = (rnd() - 0.5) * s * 0.05, tilt = (rnd() - 0.5) * 0.07;
    // Outer sticks are shorter so all four stay inside a round plate
    const half = s * (k === 0 || k === 3 ? 0.35 : 0.41);
    layer(ctx, s, (g) => {
      g.translate(slip * 0.4, y0);
      g.rotate(tilt);
      strand(g, -half, 0, half, 0, 0, s * 0.015, stick, 0.45);
      soft(g, -half, 0, s * 0.03, s * 0.012, [30, 16, 8], 0.6 * clamp(d));
      const n = 6, x0 = -half + s * 0.03, x1 = half - s * 0.24, step = (x1 - x0) / (n - 1);
      for (let i = 0; i < n; i++) {
        const cx = x0 + i * step + s * 0.015, cy = (rnd() - 0.5) * s * 0.016;
        const rx = step * (0.66 + rnd() * 0.16), ry = s * (0.05 + rnd() * 0.02), c = vary(meat, rnd, 0.09), sd = rnd();
        g.save();
        g.translate(cx, cy);
        layer(g, s * 0.2, (h) => {
          h.rotate((rnd() - 0.5) * 0.5);
          blobPath(h, 0, 0, rx, ry * 1.12, rnd, 0.24, 7, 0.4);
          h.fillStyle = rad(h, -rx * 0.3, -ry * 0.4, 0, 0, 0, rx * 1.15, [0, col(tone(c, 0.16))], [0.6, col(c)], [1, col(tone(c, -0.4))]);
          h.fill();
          h.save();
          h.clip();
          // Meat fibres and marinade grit
          for (let f = 0; f < 15; f++) {
            const fx = (rnd() * 2 - 1) * rx, fy = (rnd() * 2 - 1) * ry, up = rnd() > 0.5;
            h.strokeStyle = up ? `rgba(255,206,120,${d > 1.5 ? 0.08 : 0.34})` : 'rgba(76,28,4,0.34)';
            h.lineWidth = s * (0.0025 + rnd() * 0.004);
            h.beginPath();
            h.moveTo(fx - rx * 0.3, fy);
            h.quadraticCurveTo(fx, fy + (rnd() - 0.5) * ry * 0.5, fx + rx * 0.3, fy + (rnd() - 0.5) * ry * 0.3);
            h.stroke();
          }
          // Char bites the corners and the raised edges
          for (let f = 0; f < 9; f++) {
            const a = (f / 9) * TAU + sd * 3, q = rnd();
            soft(h, Math.cos(a) * rx * 0.92, Math.sin(a) * ry * 0.95, s * (0.016 + q * 0.03), s * (0.012 + q * 0.016), char, clamp(d * 1.1 - q * 0.35) * 0.95, a + 1.57);
          }
          for (let f = 0; f < 12; f++) {
            ellipse(h, (rnd() * 2 - 1) * rx, (rnd() * 2 - 1) * ry, s * 0.004, s * 0.0028, rnd() * 3);
            h.fillStyle = f % 3 ? col(char, 0.6) : 'rgba(250,206,90,0.6)';
            h.fill();
          }
          h.restore();
          gloss(h, -rx * 0.3, -ry * 0.42, rx * 0.4, ry * 0.2, -0.25, 0.7 * wet(d));
          gloss(h, rx * 0.3, -ry * 0.1, rx * 0.16, ry * 0.11, 0.3, 0.6 * wet(d));
        }, null, 1.4);
        g.restore();
      }
    }, SHADOW, 1.2);
  }
  ctx.restore();
}, COOK);

// A curled, peeled prawn: smooth tapered body with orange bands, thick at the head end, tail fan at the other.
function prawn(ctx, s, r, o) {
  const { d, rnd } = o;
  const body = cooked([184, 194, 198], [250, 164, 108], [66, 32, 20], d), band = cooked([118, 134, 150], [222, 74, 34], [28, 13, 9], d);
  layer(ctx, r * 3, (g) => {
    const a0 = -2.7, sweep = 3.7;
    const at = (t, off) => { const a = a0 + sweep * t, rr = r * (1 - t * 0.16) + off * r * lerp(0.42, 0.17, t * t); return [Math.cos(a) * rr, Math.sin(a) * rr * 0.92]; };
    const [tx, ty] = at(1, 0), ta = a0 + sweep + 1.5;
    for (const k of [-0.55, 0, 0.55]) {
      const a = ta + k;
      ellipse(g, tx + Math.cos(a) * r * 0.24, ty + Math.sin(a) * r * 0.24, r * 0.36, r * 0.14, a);
      g.fillStyle = lin(g, tx, ty, tx + Math.cos(a) * r * 0.5, ty + Math.sin(a) * r * 0.5, [0, col(tone(band, 0.12))], [1, col(tone(band, 0.3 * litAt(d)))]);
      g.fill();
    }
    g.beginPath();
    for (let i = 0; i <= 24; i++) g.lineTo(...at(i / 24, 1 + 0.1 * Math.abs(Math.sin((i / 24) * Math.PI * 6))));
    for (let i = 24; i >= 0; i--) g.lineTo(...at(i / 24, -1));
    g.closePath();
    g.fillStyle = col(body);
    g.fill();
    ellipse(g, ...at(0, 0), r * 0.4, r * 0.32, a0);
    g.fill();
    g.save();
    g.globalCompositeOperation = 'source-atop';
    g.lineCap = 'round';
    // Bands along the back, fading towards the belly
    for (let i = 0; i < 6; i++) {
      const t = 0.06 + i * 0.168, p = at(t, 1.15), q = at(t + 0.035, -0.9), m = at(t + 0.06, 0.1);
      for (const [w, al] of [[0.24, 0.35], [0.11, 0.6]]) {
        g.lineWidth = r * w;
        g.strokeStyle = lin(g, p[0], p[1], q[0], q[1], [0, col(band, al)], [0.6, col(band, al * 0.55)], [1, col(band, 0)]);
        g.beginPath();
        g.moveTo(...p);
        g.quadraticCurveTo(m[0], m[1], q[0], q[1]);
        g.stroke();
      }
    }
    // Round the tube: dark belly and back edge, light along the crown
    for (const [off, w, c] of [[-0.95, 0.3, 'rgba(90,20,4,0.28)'], [1.1, 0.16, 'rgba(90,20,4,0.26)'], [0.35, 0.22, `rgba(255,244,226,${0.34 * litAt(d)})`]]) {
      g.lineWidth = r * w;
      g.strokeStyle = c;
      line(g, Array.from({ length: 21 }, (_, i) => at(i / 20, off)));
      g.stroke();
    }
    g.restore();
    for (let i = 0; i < 4; i++) {
      const [x, y] = at(0.05 + i * 0.24 + rnd() * 0.05, 0.4);
      gloss(g, x, y, r * 0.2, r * 0.075, a0 + sweep * (0.05 + i * 0.24) + 1.57, 0.85 * wet(d));
    }
  }, { blur: 0.04, dx: 0.02, dy: 0.03, a: 0.55 }, 1.2);
}

register('sambal_udang_petai', (ctx, s, o) => {
  const { d, rnd } = o, R = s * 0.37, red = cooked([214, 52, 28], [150, 24, 12], [34, 13, 9], d);
  layer(ctx, s, (g) => {
    // Oil seeps out unevenly: thin, bright, see-through
    const oil = cooked([224, 96, 50], [236, 104, 14], [50, 24, 12], d);
    blobPath(g, 0, 0, R * 1.04, R * 0.96, rnd, 0.07, 15);
    g.fillStyle = rad(g, 0, 0, R * 0.7, 0, 0, R * 1.08, [0, col(tone(oil, -0.25), 0.95)], [0.7, col(oil, 0.85)], [1, col(oil, 0.45)]);
    g.fill();
    // Heaped paste with a broken, spoon-dropped edge
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * TAU + rnd() * 0.15, q = R * (0.07 + rnd() * 0.1);
      fillBlob(g, Math.cos(a) * R * (0.86 + rnd() * 0.1), Math.sin(a) * R * (0.78 + rnd() * 0.09), q, q * 0.8, rnd, col(vary(tone(red, -0.2), rnd, 0.12)), 0.25, 9);
    }
    blobPath(g, 0, 0, R * 0.94, R * 0.85, rnd, 0.06, 16);
    g.fillStyle = rad(g, -R * 0.25, -R * 0.25, 0, 0, 0, R, [0, col(tone(red, 0.14))], [0.65, col(red)], [1, col(tone(red, -0.3))]);
    g.fill();
    // Paste texture: pulp, seeds, cooked-down onion
    const paste = (n, rr) => scatter(n, rnd, R * rr, R * rr * 0.92, (x, y, rot) => {
      const k = rnd(), r = R * (0.014 + rnd() * 0.03);
      ellipse(g, x + r * 0.4, y + r * 0.5, r * 1.3, r * 0.8, rot);
      g.fillStyle = 'rgba(40,4,2,0.4)';
      g.fill();
      ellipse(g, x, y, k > 0.88 ? R * 0.018 : r * 1.3, k > 0.88 ? R * 0.012 : r * 0.8, rot);
      g.fillStyle = k > 0.88 ? col(cooked([250, 222, 150], [238, 196, 110], [80, 56, 36], d)) : col(vary(tone(red, k * 0.16), rnd, 0.18));
      g.fill();
    }, 0.6);
    paste(330, 0.94);
    scatter(11, rnd, R * 0.85, R * 0.78, (x, y, rot) => strand(g, x, y, x + Math.cos(rot) * R * 0.26, y + Math.sin(rot) * R * 0.26, 0.45, R * 0.045, cooked([214, 130, 160], [186, 70, 48], [44, 22, 16], d), 0.3));
    const petai = (x, y, rot) => {
      const l = s * (0.04 + rnd() * 0.008), c = vary(cooked([128, 192, 70], [112, 176, 48], [44, 44, 20], d), rnd, 0.1), split = rnd() > 0.6;
      g.save();
      g.translate(x, y);
      g.rotate(rot);
      shade(g, l * 0.15, l * 0.25, l * 1.25, l * 0.85, 0.5);
      blobPath(g, 0, 0, l, l * 0.62, rnd, 0.05, 12);
      g.fillStyle = rad(g, -l * 0.2, -l * 0.15, 0, 0, 0, l, [0, col(tone(c, 0.3))], [0.6, col(c)], [1, col(tone(c, -0.35))]);
      g.fill();
      // Seam of the split bean, or the smooth back
      g.lineWidth = l * 0.06;
      g.strokeStyle = split ? col(tone(c, -0.4), 0.45) : col(tone(c, 0.35), 0.3);
      g.beginPath();
      g.moveTo(-l * 0.82, l * 0.1);
      g.quadraticCurveTo(0, l * 0.62, l * 0.84, l * 0.08);
      g.stroke();
      g.restore();
      gloss(g, x - l * 0.25, y - l * 0.22, l * 0.4, l * 0.15, -0.5, 0.75 * wet(d));
    };
    scatter(11, rnd, R * 0.92, R * 0.84, (x, y, rot) => petai(x, y, rot), 0.35);
    [[-0.5, -0.4, 0.3], [0.44, -0.46, 1.9], [0.56, 0.32, 3.4], [-0.1, 0.52, 5.0], [-0.02, -0.06, 2.6]].forEach(([x, y, rot]) => {
      g.save();
      g.translate(x * R, y * R);
      g.rotate(rot + rnd() * 0.5);
      prawn(g, s, R * 0.285, o);
      g.restore();
    });
    [[-0.3, 0.02, 0.6], [0.32, -0.12, 2.2], [0.24, 0.42, 1.2], [-0.02, -0.68, 0.2], [-0.6, 0.55, 2.7], [0.8, -0.08, 1.4], [-0.82, 0.06, 1.8]].forEach(([x, y, rot]) => petai(x * R, y * R, rot + rnd() * 0.4));
    paste(26, 0.9);
    dome(g, 0, 0, R, 0.08, 0.26);
    for (let i = 0; i < 16; i++) shine(g, (rnd() * 1.6 - 0.9) * R, (rnd() * 1.6 - 0.9) * R * 0.9, R * (0.03 + rnd() * 0.05), R * 0.024, -0.6, 0.8 * wet(d));
  }, SHADOW);
}, COOK);

// ---------- eggs and paste ----------
register('telur_separuh', (ctx, s, o) => {
  const { d, rnd } = o;
  layer(ctx, s, (g) => {
    // Small white saucer: the eggs are runny, so they need it on the plate
    const R = s * 0.42;
    ellipse(g, 0, 0, R, R);
    g.fillStyle = lin(g, -R, -R, R, R, [0, '#ffffff'], [0.5, '#e9e8e4'], [1, '#bdbbb6']);
    g.fill();
    ellipse(g, 0, 0, R * 0.84, R * 0.84);
    g.fillStyle = lin(g, -R, -R, R, R, [0, '#b9b7b1'], [0.4, '#dcdad5'], [1, '#fbfaf7']);
    g.fill();
    g.save();
    ellipse(g, 0, 0, R * 0.83, R * 0.83);
    g.clip();
    // Thin watery white, clear at the rim of the pool
    const thin = cooked([232, 226, 196], [246, 243, 230], [120, 92, 60], d);
    blobPath(g, 0, 0, R * 0.78, R * 0.72, rnd, 0.05, 14);
    g.fillStyle = rad(g, 0, 0, 0, 0, 0, R * 0.8, [0, col(thin, 0.9)], [0.8, col(thin, lerp(0.45, 0.8, clamp(d)))], [1, col(tone(thin, -0.22), 0.6)]);
    g.fill();
    // Cloudy half-set curds of white
    const set = cooked([238, 232, 208], [255, 254, 247], [142, 108, 70], d);
    for (let i = 0; i < 46; i++) {
      const a = rnd() * TAU, r = R * 0.62 * Math.sqrt(rnd()), q = R * (0.07 + rnd() * 0.13), x = Math.cos(a) * r, y = Math.sin(a) * r * 0.92, k = lerp(0.12, 0.8, clamp(d));
      soft(g, x + q * 0.25, y + q * 0.35, q, q * 0.75, [120, 110, 84], 0.2 * k);
      soft(g, x, y, q, q * 0.75, set, k, rnd() * 3);
    }
    const yolk = cooked([252, 172, 24], [250, 148, 16], [116, 74, 28], d);
    for (const [x, y, r] of [[-0.27, -0.13, 0.31], [0.26, 0.15, 0.3]]) {
      const cx = x * R, cy = y * R, q = r * R;
      shade(g, cx + q * 0.12, cy + q * 0.18, q * 1.3, q * 1.22, 0.24);
      // A veil of white hugging the yolk
      soft(g, cx, cy, q * 1.42, q * 1.32, set, 0.75 * clamp(d + 0.1));
      blobPath(g, cx, cy, q, q * 0.95, rnd, 0.035, 14);
      g.fillStyle = rad(g, cx - q * 0.3, cy - q * 0.35, 0, cx, cy, q, [0, col(tone(yolk, 0.34))], [0.5, col(yolk)], [0.88, col(mix(yolk, [206, 84, 4], d > 1 ? 0 : 0.45))], [1, col(tone(yolk, -0.3))]);
      g.fill();
      soft(g, cx + q * 0.35, cy + q * 0.62, q * 0.5, q * 0.28, set, 0.5 * clamp(d), -0.5);
      gloss(g, cx - q * 0.36, cy - q * 0.42, q * 0.36, q * 0.2, -0.65, 0.95 * wet(d));
      gloss(g, cx + q * 0.42, cy + q * 0.3, q * 0.15, q * 0.08, -0.65, 0.6 * wet(d));
    }
    // One yolk has started to run into the white
    const run = clamp(d) * clamp(2 - d);
    for (let i = 0; i < 8; i++) soft(g, R * (-0.4 - i * 0.012), R * (0.08 + i * 0.045), R * (0.11 + i * 0.008), R * (0.08 + i * 0.004), mix(yolk, [255, 190, 60], i / 10), 0.6 * run, 0.4);
    gloss(g, -R * 0.47, R * 0.28, R * 0.06, R * 0.025, -0.9, 0.7 * run);
    // Dried brown skin once it is ruined
    for (let i = 0; i < 18; i++) soft(g, (rnd() * 1.4 - 0.7) * R, (rnd() * 1.3 - 0.65) * R, R * (0.12 + rnd() * 0.16), R * (0.09 + rnd() * 0.09), [40, 24, 12], 0.5 * clamp(d - 1), rnd() * 3);
    for (let i = 0; i < 9; i++) shine(g, (rnd() * 1.2 - 0.65) * R, (rnd() * 1.2 - 0.6) * R, R * (0.04 + rnd() * 0.06), R * 0.022, -0.6, 0.85 * wet(d));
    g.restore();
    g.lineWidth = R * 0.035;
    g.strokeStyle = lin(g, -R, -R, R, R, [0, 'rgba(255,255,255,0.95)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(90,84,74,0.35)']);
    ellipse(g, 0, 0, R * 0.97, R * 0.97);
    g.stroke();
    gloss(g, -R * 0.62, -R * 0.66, R * 0.22, R * 0.04, -0.78, 0.9);
  }, SHADOW);
}, COOK);

register('rempah_tumbuk', (ctx, s, o) => {
  const { rnd } = o, R = s * 0.36, base = [146, 52, 26];
  layer(ctx, s, (g) => {
    // Loose smear: many small dabs, so the edge stays soft and broken
    blobPath(g, 0, 0, R * 0.8, R * 0.68, rnd, 0.12, 13);
    g.fillStyle = col(tone(base, -0.3));
    g.fill();
    for (let i = 0; i < 60; i++) {
      const a = rnd() * TAU, e = Math.sqrt(rnd()), q = R * (0.12 + rnd() * 0.14);
      fillBlob(g, Math.cos(a) * e * R * 0.84, Math.sin(a) * e * R * 0.7 + Math.cos(a) * R * 0.08, q, q * 0.75, rnd, col(tone(base, -0.3)), 0.25, 9);
    }
    for (let i = 0; i < 90; i++) {
      const a = rnd() * TAU, r = s * (0.004 + rnd() * rnd() * 0.017);
      fillBlob(g, Math.cos(a) * R * (0.82 + rnd() * 0.26), Math.sin(a) * R * (0.7 + rnd() * 0.26), r, r * 0.75, rnd, col(vary(base, rnd, 0.2)), 0.3, 7);
    }
    const lump = (x, y, r, c, a = 0.5) => {
      fillBlob(g, x + r * 0.4, y + r * 0.5, r, r * 0.78, rnd, `rgba(36,8,2,${a})`, 0.25, 7);
      fillBlob(g, x, y, r, r * 0.78, rnd, col(c), 0.28, 7);
    };
    g.save();
    g.globalCompositeOperation = 'source-atop';
    // Coarse pulp, from dark belacan to red chilli
    scatter(520, rnd, R * 1.02, R * 0.86, (x, y) => {
      const k = rnd(), c = k < 0.36 ? [138, 66, 42] : k < 0.8 ? [186, 62, 30] : [214, 92, 44];
      lump(x, y, s * (0.006 + rnd() * rnd() * 0.02), vary(c, rnd, 0.16));
    }, 0.6);
    // Torn chilli skin
    scatter(26, rnd, R * 0.9, R * 0.72, (x, y, rot) => {
      const l = s * (0.022 + rnd() * 0.026);
      strand(g, x, y, x + Math.cos(rot) * l, y + Math.sin(rot) * l, 0.35, s * 0.012, rnd() > 0.25 ? [206, 34, 20] : [92, 120, 40], 0.5);
    });
    // Garlic bits and seeds
    scatter(24, rnd, R * 0.88, R * 0.7, (x, y) => lump(x, y, s * (0.007 + rnd() * 0.009), vary([240, 220, 172], rnd, 0.08), 0.55));
    scatter(75, rnd, R * 0.95, R * 0.76, (x, y, rot) => {
      ellipse(g, x + s * 0.002, y + s * 0.003, s * 0.0075, s * 0.0055, rot);
      g.fillStyle = 'rgba(40,10,2,0.5)';
      g.fill();
      ellipse(g, x, y, s * 0.007, s * 0.005, rot);
      g.fillStyle = '#efcf8a';
      g.fill();
    });
    // Hollows and humps left by the pestle
    for (let i = 0; i < 9; i++) {
      const x = (rnd() * 1.3 - 0.65) * R, y = (rnd() * 1.1 - 0.55) * R, q = R * (0.16 + rnd() * 0.16);
      soft(g, x + q * 0.4, y + q * 0.5, q, q * 0.6, [30, 6, 2], 0.42, 0.4);
      soft(g, x - q * 0.2, y - q * 0.3, q, q * 0.55, [240, 130, 80], 0.2, 0.4);
    }
    g.restore();
    dome(g, 0, 0, R, 0.1, 0.3);
    for (let i = 0; i < 18; i++) shine(g, (rnd() * 1.5 - 0.85) * R, (rnd() * 1.2 - 0.7) * R, s * (0.007 + rnd() * 0.012), s * 0.006, -0.6, 0.5);
  }, SHADOW);
}, { group: 'cooked' });
