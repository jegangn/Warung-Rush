// Raw and tray ingredients, ikan to petis. Food only: the game draws the steel tray underneath.
import { register } from '../registry.js';
import { TAU, col, mix, tone, vary, lerp, blobPath, roundRect, ellipse, gloss, shade, dome, layer, scatter, noiseTex, texture, strand, curl, lin, rad } from '../paint.js';

const tray = (id, fn) => register(id, fn, { group: 'tray' });
const SOFT = { blur: 0.035, dx: 0.012, dy: 0.018, a: 0.42 };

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

// One piece in a heap, d = its longest side. draw() works in the piece's own rotated frame;
// the dome is added after, unrotated, so every piece is lit from the same side.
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

const fill = (g, c, a = 1) => {
  g.fillStyle = Array.isArray(c) ? col(c, a) : c;
  g.fill();
};
const dot = (g, x, y, rx, ry, rot, c, a = 1) => {
  ellipse(g, x, y, rx, ry, rot);
  fill(g, c, a);
};
const line = (g, w, style, ...p) => {
  g.lineWidth = w;
  g.strokeStyle = style;
  g.beginPath();
  g.moveTo(p[0], p[1]);
  if (p.length > 4) g.quadraticCurveTo(p[2], p[3], p[4], p[5]);
  else g.lineTo(p[2], p[3]);
  g.stroke();
};
// Is the local -y side of something turned by rot facing the light?
const litUp = (rot) => 0.8 * Math.cos(rot) - 0.6 * Math.sin(rot) > 0;

// Evenly spread heap positions (golden-angle spiral), rim first so the middle lies on top.
function heap(n, rnd, rx, ry, fn) {
  for (let i = n - 1; i >= 0; i--) {
    const r = Math.sqrt((i + 0.35) / n), a = i * 2.39996 + rnd() * 0.5;
    fn(Math.cos(a) * r * rx + (rnd() - 0.5) * rx * 0.12, Math.sin(a) * r * ry + (rnd() - 0.5) * ry * 0.12, rnd() * TAU, i, r);
  }
}

// Soft 3D rope along a path: thin, light strokes stacked on wide, dark ones.
function tube(g, trace, w, dark, light, steps = 9) {
  g.lineCap = g.lineJoin = 'round';
  for (let k = 0; k < steps; k++) {
    const t = k / (steps - 1);
    g.lineWidth = w * (1 - t * 0.85);
    g.strokeStyle = col(mix(dark, light, t));
    g.save();
    g.translate(-w * 0.14 * t, -w * 0.18 * t);
    trace(g);
    g.stroke();
    g.restore();
  }
}

// Liquid seen from above: deep centre, thin see-through edge that follows the outline, reflections.
function pool(g, R, rnd, { deep, mid, edge, wob = 0.07, shine = 0.5 }) {
  puddle(g, R, R * 0.96, rnd, wob);
  fill(g, rad(g, R * 0.08, R * 0.1, 0, 0, 0, R, [0, col(deep)], [0.6, col(mix(deep, mid, 0.35))], [1, col(mid)]));
  g.save();
  g.clip(); // the outline stays the current path, so the strokes below hug it
  for (const [w, a] of [[0.26, 0.16], [0.17, 0.25], [0.1, 0.4], [0.045, 0.75]]) {
    g.lineWidth = R * w;
    g.strokeStyle = col(edge, a);
    g.stroke();
  }
  g.lineCap = 'round';
  for (const [r, w, a, from, to] of [[0.8, 0.09, 0.3, 1.08, 1.42], [0.8, 0.035, 0.7, 1.12, 1.36], [0.85, 0.05, 0.16, 0.1, 0.42]]) {
    g.lineWidth = R * w;
    g.strokeStyle = `rgba(255,255,255,${a * shine})`;
    g.beginPath();
    g.arc(0, 0, R * r, Math.PI * from, Math.PI * to);
    g.stroke();
  }
  gloss(g, -R * 0.3, -R * 0.34, R * 0.42, R * 0.17, -0.7, shine * 0.75);
  gloss(g, R * 0.3, R * 0.36, R * 0.4, R * 0.1, -0.7, shine * 0.22);
  g.restore();
}

// Outline of something that has spread by itself: long, slow curves.
function puddle(g, rx, ry, rnd, wob = 0.07, x = 0, y = 0) {
  const p = rnd() * TAU, q = rnd() * TAU, r = rnd() * TAU;
  g.beginPath();
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * TAU, k = 1 + wob * (0.5 * Math.sin(a * 2 + p) + 0.4 * Math.sin(a * 3 + q) + 0.25 * Math.sin(a * 5 + r));
    g.lineTo(x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k);
  }
  g.closePath();
}

// Juice or oil film under wet food: a stain that fades out, with a few stray drops.
function film(g, rx, ry, rnd, c, a) {
  g.save();
  g.scale(1, ry / rx);
  ellipse(g, 0, 0, rx, rx);
  fill(g, rad(g, 0, 0, 0, 0, 0, rx, [0, col(tone(c, -0.3), a)], [0.75, col(tone(c, -0.15), a * 0.8)], [1, col(c, 0)]));
  g.restore();
  for (let i = 0; i < 9; i++) {
    const t = rnd() * TAU, k = 0.86 + rnd() * 0.22, x = Math.cos(t) * rx * k, y = Math.sin(t) * ry * k, r = rx * (0.014 + rnd() * 0.028);
    puddle(g, r, r * 0.85, rnd, 0.2, x, y);
    fill(g, lin(g, x - r, y - r, x + r, y + r, [0, col(tone(c, -0.35), 0.8)], [1, col(tone(c, 0.35), 0.75)]));
    dot(g, x - r * 0.35, y - r * 0.35, r * 0.24, r * 0.2, 0, [255, 255, 255], 0.9);
  }
}

// Long leaf from its stalk end (0,0) along +x.
function leaf(g, x, y, rot, len, wid, c, bend = 0) {
  const up = litUp(rot);
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  const b = len * bend;
  const half = (k) => {
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(-len * 0.02, k * wid * 0.75, len * 0.3, b * 0.6 + k * wid * 0.62, len, b);
    g.quadraticCurveTo(len * 0.5, b * 0.75, 0, 0);
  };
  g.save();
  g.translate(len * 0.02, len * 0.03);
  for (const k of [-1, 1]) {
    half(k);
    fill(g, 'rgba(5,20,5,0.35)');
  }
  g.restore();
  for (const k of [-1, 1]) {
    half(k);
    const lit = (k < 0) === up;
    fill(g, lin(g, 0, 0, 0, k * wid * 0.55, [0, col(tone(c, lit ? 0.02 : -0.25))], [1, col(tone(c, lit ? 0.2 : -0.06))]));
    g.save();
    g.clip();
    for (let i = 1; i < 8; i++) {
      const vx = (i / 8) * len * 0.85;
      line(g, len * 0.008, 'rgba(205,235,150,0.28)', vx, b * (i / 8), vx + len * 0.1, k * wid * 0.25, vx + len * 0.2, k * wid * 0.6);
    }
    g.restore();
  }
  line(g, len * 0.016, 'rgba(200,226,150,0.8)', 0, 0, len * 0.5, b * 0.75, len * 0.97, b);
  g.restore();
}

// Butt-ended flat shred with a lit and a shaded long edge.
function strip(g, x, y, rot, len, w, c, bend, hi = 0.3) {
  const dx = Math.cos(rot) * len / 2, dy = Math.sin(rot) * len / 2, mx = x - dy * bend, my = y + dx * bend;
  const go = (o, lw, style) => line(g, lw, style, x - dx + o, y - dy + o, mx + o, my + o, x + dx + o, y + dy + o);
  g.lineCap = 'butt';
  go(w * 0.22, w * 1.1, 'rgba(96,48,4,0.32)');
  go(0, w, col(tone(c, -0.1)));
  go(-w * 0.07, w * 0.78, col(c));
  go(-w * 0.18, w * 0.2, `rgba(255,255,255,${hi})`);
}

// ---------- fish ----------
tray('ikan', (ctx, s, o) => {
  hd(ctx, s, (g) => {
    g.rotate(-0.42);
    const L = s * 0.42, H = s * 0.135;
    const fin = (c, pts) => {
      g.beginPath();
      g.moveTo(pts[0] * L, pts[1] * H);
      g.quadraticCurveTo(pts[2] * L, pts[3] * H, pts[4] * L, pts[5] * H);
      g.quadraticCurveTo(pts[6] * L, pts[7] * H, pts[8] * L, pts[9] * H);
      fill(g, c);
      g.save();
      g.clip();
      for (let i = 0; i <= 12; i++) line(g, s * 0.0025, i % 2 ? 'rgba(240,240,220,0.4)' : 'rgba(20,35,35,0.4)', lerp(pts[0], pts[8], i / 12) * L, lerp(pts[1], pts[9], i / 12) * H, pts[4] * L * lerp(0.75, 1.1, i / 12), pts[5] * H * 1.05);
      g.restore();
    };
    // Tail fork, back fins, belly fins
    fin('#6d7a68', [0.66, -0.1, 0.82, -0.5, 1.02, -1.15, 0.86, -0.3, 0.8, 0.05]);
    fin('#7f8a74', [0.66, 0.1, 0.82, 0.5, 1.0, 1.1, 0.86, 0.3, 0.8, -0.05]);
    fin('#566861', [-0.32, -0.8, -0.24, -1.45, -0.14, -1.5, -0.06, -1.1, 0.08, -0.85]);
    fin('#566861', [0.2, -0.75, 0.24, -1.1, 0.29, -1.12, 0.34, -0.8, 0.46, -0.55]);
    fin('#c9c4a8', [0.18, 0.8, 0.24, 1.1, 0.3, 1.12, 0.34, 0.8, 0.46, 0.5]);
    fin('#cfcab0', [-0.42, 0.85, -0.34, 1.25, -0.26, 1.28, -0.26, 1.0, -0.24, 0.85]);
    for (let i = 0; i < 4; i++) for (const k of [-1, 1]) fin('#7d8874', [0.5 + i * 0.045, k * (0.42 - i * 0.06), 0.53 + i * 0.045, k * 0.62, 0.56 + i * 0.045, k * (0.6 - i * 0.06), 0.55 + i * 0.045, k * 0.4, 0.54 + i * 0.045, k * (0.34 - i * 0.05)]);
    // Body
    const body = () => {
      g.beginPath();
      g.moveTo(-L, H * 0.08);
      g.bezierCurveTo(-L * 0.84, -H * 0.85, -L * 0.5, -H * 1.02, -L * 0.15, -H);
      g.bezierCurveTo(L * 0.25, -H * 0.95, L * 0.5, -H * 0.35, L * 0.74, -H * 0.16);
      g.lineTo(L * 0.74, H * 0.16);
      g.bezierCurveTo(L * 0.5, H * 0.4, L * 0.25, H * 0.95, -L * 0.15, H * 1.02);
      g.bezierCurveTo(-L * 0.5, H * 1.05, -L * 0.85, H * 0.75, -L, H * 0.08);
      g.closePath();
    };
    body();
    fill(g, lin(g, 0, -H, 0, H, [0, '#24454c'], [0.2, '#3f6d6e'], [0.36, '#7fa39a'], [0.46, '#c3c096'], [0.54, '#dfe3dd'], [0.75, '#eef0ec'], [0.9, '#cfd2cf'], [1, '#9fa5a4']));
    g.save();
    g.clip();
    // Scales: fine rows of tiny arcs
    g.lineWidth = s * 0.0022;
    for (let r = 0; r < 24; r++) {
      for (let k = 0; k < 62; k++) {
        const x = -L * 0.46 + (k + (r % 2) * 0.5) * L * 0.02, y = -H + (r + 0.5) * (H / 12);
        g.strokeStyle = `rgba(${o.rnd() > 0.45 ? '255,255,255' : '30,50,55'},${0.1 + o.rnd() * 0.24})`;
        g.beginPath();
        g.arc(x, y, H * 0.055, -1.2, 1.2);
        g.stroke();
      }
    }
    // Dark wavy marks and spots on the back
    for (let i = 0; i < 17; i++) {
      const x = -L * 0.42 + i * L * 0.062;
      line(g, s * 0.007, 'rgba(12,34,42,0.42)', x, -H * 1.05, x + L * 0.045, -H * 0.72, x + L * 0.005, -H * 0.42 + i * H * 0.012);
    }
    for (let i = 0; i < 9; i++) dot(g, -L * 0.36 + i * L * 0.105, -H * 0.3 + i * H * 0.024, s * 0.006, s * 0.0045, 0, [25, 45, 48], 0.5);
    line(g, s * 0.004, 'rgba(120,105,45,0.35)', -L * 0.45, -H * 0.12, 0, -H * 0.1, L * 0.74, 0);
    // Head
    g.beginPath();
    g.moveTo(-L * 0.52, -H * 1.1);
    g.quadraticCurveTo(-L * 0.4, 0, -L * 0.56, H * 1.1);
    g.lineTo(-L * 1.1, H);
    g.lineTo(-L * 1.1, -H);
    fill(g, lin(g, 0, -H, 0, H, [0, 'rgba(24,50,54,0.65)'], [0.4, 'rgba(140,160,150,0.55)'], [0.6, 'rgba(222,220,204,0.75)'], [1, 'rgba(180,180,172,0.7)']));
    for (const [d, w, c] of [[0, 0.013, 'rgba(25,38,40,0.4)'], [-0.012, 0.005, 'rgba(255,255,255,0.6)'], [0.004, 0.004, 'rgba(110,35,32,0.55)']]) line(g, s * w, c, -L * 0.53 + d * L, -H * 0.82, -L * 0.4 + d * L, 0, -L * 0.57 + d * L, H * 0.85);
    line(g, s * 0.005, 'rgba(40,50,50,0.35)', -L * 0.67, -H * 0.4, -L * 0.6, H * 0.1, -L * 0.7, H * 0.6);
    line(g, s * 0.006, 'rgba(35,38,36,0.7)', -L * 1.01, H * 0.12, -L * 0.93, H * 0.3, -L * 0.84, H * 0.36);
    gloss(g, -L * 0.62, H * 0.15, s * 0.04, s * 0.022, 0.3, 0.6);
    // Knife scores: pale pink flesh between a dark and a lit lip
    for (const x of [-0.2, 0.03, 0.26]) {
      const h = H * (0.68 - Math.max(0, x) * 0.8);
      const cut = (w, c, d = 0) => line(g, s * w, c, x * L + s * 0.028 + d, -h, x * L + d, 0, x * L - s * 0.032 + d, h);
      const slit = (w, c, k, d = 0) => {
        // Lens shape: open in the middle, closed at both ends
        g.beginPath();
        g.moveTo(x * L + s * 0.028 * k + d, -h * k);
        g.quadraticCurveTo(x * L + s * w + d, 0, x * L - s * 0.032 * k + d, h * k);
        g.quadraticCurveTo(x * L - s * w + d, 0, x * L + s * 0.028 * k + d, -h * k);
        fill(g, c);
      };
      g.lineCap = 'round';
      cut(0.004, 'rgba(255,255,250,0.7)', s * 0.006);
      slit(0.015, 'rgba(70,40,40,0.75)', 1);
      slit(0.011, '#c08c86', 0.9, s * 0.002);
      slit(0.004, '#8d4a48', 0.75, -s * 0.001);
    }
    // Silver sheen
    gloss(g, -L * 0.05, -H * 0.42, L * 0.6, H * 0.14, 0.03, 0.55);
    gloss(g, -L * 0.1, H * 0.4, L * 0.5, H * 0.18, -0.02, 0.6);
    body();
    g.lineWidth = s * 0.02;
    g.strokeStyle = 'rgba(15,28,32,0.16)';
    g.stroke();
    g.restore();
    // Side fin
    fin('rgba(176,176,140,0.85)', [-0.44, -0.02, -0.32, -0.2, -0.2, 0.12, -0.32, 0.3, -0.44, 0.2]);
    // Eye
    const ex = -L * 0.79, ey = -H * 0.14, er = s * 0.024;
    dot(g, ex, ey, er * 1.2, er * 1.12, 0, [70, 84, 80], 0.8);
    dot(g, ex, ey, er, er * 0.96, 0, rad(g, ex, ey, er * 0.4, ex, ey, er, [0, '#b9a765'], [0.6, '#dcd8bc'], [1, '#8f978c']));
    dot(g, ex, ey, er * 0.56, er * 0.56, 0, [10, 14, 18]);
    dot(g, ex - er * 0.24, ey - er * 0.2, er * 0.17, er * 0.17, 0, [255, 255, 255], 0.95);
  });
});

tray('ikan_bilis', (ctx, s, o) => {
  hd(ctx, s, (g) => {
    shade(g, 0, s * 0.01, s * 0.32, s * 0.28, 0.35);
    heap(62, o.rnd, s * 0.29, s * 0.26, (x, y, rot) => {
      const len = s * (0.15 + o.rnd() * 0.05), w = len * 0.115, b = (o.rnd() - 0.5) * len * 0.35, up = litUp(rot) ? 1 : -1;
      const c = vary(mix([160, 158, 146], [168, 148, 112], o.rnd()), o.rnd, 0.14);
      const body = () => {
        g.beginPath();
        g.moveTo(-len / 2, 0);
        g.bezierCurveTo(-len * 0.38, -w * 0.9, -len * 0.1, b - w * 1.05, len * 0.42, -w * 0.2);
        g.lineTo(len * 0.53, -w * 0.75);
        g.lineTo(len * 0.49, 0);
        g.lineTo(len * 0.53, w * 0.75);
        g.lineTo(len * 0.42, w * 0.2);
        g.bezierCurveTo(-len * 0.1, b + w * 1.05, -len * 0.38, w * 0.9, -len / 2, 0);
      };
      g.save();
      g.translate(x + s * 0.005, y + s * 0.008);
      g.rotate(rot);
      body();
      fill(g, 'rgba(25,20,12,0.42)');
      g.restore();
      g.save();
      g.translate(x, y);
      g.rotate(rot);
      body();
      fill(g, lin(g, 0, b * 0.5 - w * up, 0, b * 0.5 + w * up, [0, col(tone(c, 0.12))], [0.5, col(c)], [1, col(tone(c, -0.42))]));
      g.lineCap = 'round';
      // Silver flank band, dried creases, eye
      line(g, w * 0.55, 'rgba(232,232,222,0.7)', -len * 0.24, b * 0.22, 0, b * 0.72, len * 0.38, 0);
      line(g, w * 0.16, 'rgba(70,62,46,0.55)', -len * 0.24, b * 0.22 - w * 0.4, 0, b * 0.72 - w * 0.42, len * 0.38, -w * 0.1);
      line(g, w * 0.2, 'rgba(80,60,40,0.5)', -len * 0.27, -w * 0.5 + b * 0.2, -len * 0.27, w * 0.5 + b * 0.2);
      dot(g, -len * 0.39, b * 0.08, w * 0.3, w * 0.3, 0, [238, 232, 212]);
      dot(g, -len * 0.39, b * 0.08, w * 0.18, w * 0.18, 0, [22, 20, 20]);
      g.restore();
    });
    dome(g, 0, 0, s * 0.38, 0.1, 0.26);
  });
});

// ---------- meat and beans ----------
tray('inti_ayam', (ctx, s, o) => {
  hd(ctx, s, (g) => {
    const R = s * 0.36;
    puddle(g, R, R * 0.92, o.rnd, 0.06);
    fill(g, rad(g, 0, 0, 0, 0, 0, R, [0, '#7c4e24'], [0.8, '#8d5c2b'], [1, '#b17d40']));
    dome(g, 0, 0, R, 0.05, 0.3);
    const onion = (x, y, rot) => {
      const r = s * (0.012 + o.rnd() * 0.006);
      g.lineWidth = r * 0.65;
      ellipse(g, x + r * 0.3, y + r * 0.4, r, r * 0.75, rot);
      g.strokeStyle = 'rgba(40,20,5,0.4)';
      g.stroke();
      ellipse(g, x, y, r, r * 0.75, rot);
      g.strokeStyle = col(vary([106, 152, 66], o.rnd, 0.2));
      g.stroke();
    };
    heap(112, o.rnd, R * 0.9, R * 0.82, (x, y, rot, i) => {
      const d = s * (0.075 + o.rnd() * 0.035), c = vary(mix([228, 198, 156], [190, 138, 84], o.rnd()), o.rnd, 0.05);
      piece(g, x, y, d, rot, (p) => {
        // Diced: four or five blunt corners, a flat cut top and sauce in the hollows
        const n = o.rnd() > 0.5 ? 4 : 5, pts = [];
        for (let k = 0; k < n; k++) pts.push([Math.cos((k / n) * TAU) * d * (0.4 + o.rnd() * 0.12), Math.sin((k / n) * TAU) * d * (0.34 + o.rnd() * 0.12)]);
        const cube = (q, st) => {
          p.beginPath();
          pts.forEach((_, k) => {
            const a = pts[k], b = pts[(k + 1) % n];
            p[k ? 'lineTo' : 'moveTo'](lerp(a[0], b[0], 0.2) * q, lerp(a[1], b[1], 0.2) * q);
            p.lineTo(lerp(a[0], b[0], 0.8) * q, lerp(a[1], b[1], 0.8) * q);
            const e = pts[(k + 2) % n];
            p.quadraticCurveTo(b[0] * q, b[1] * q, lerp(b[0], e[0], 0.2) * q, lerp(b[1], e[1], 0.2) * q);
          });
          p.closePath();
          fill(p, st);
        };
        cube(1, tone(mix(c, [150, 92, 40], 0.4), -0.08));
        cube(0.78, c);
        p.save();
        p.globalCompositeOperation = 'source-atop';
        for (let k = 0; k < 7; k++) dot(p, (o.rnd() - 0.5) * d, (o.rnd() - 0.5) * d, d * (0.05 + o.rnd() * 0.14), d * 0.04, o.rnd() * 0.6, k % 2 ? [150, 92, 42] : [250, 234, 206], 0.35);
        p.restore();
      }, 0.18, 0.4);
      if (i % 4 === 0) onion(x + s * 0.02, y - s * 0.012, rot);
      if (o.rnd() > 0.5) gloss(g, x - d * 0.12, y - d * 0.15, d * 0.2, d * 0.08, -0.6, 0.7);
    });
    dome(g, 0, 0, R, 0.08, 0.26);
  });
});

tray('kacang_merah', (ctx, s, o) => {
  hd(ctx, s, (g) => {
    pool(g, s * 0.36, o.rnd, { deep: [40, 9, 9], mid: [82, 20, 16], edge: [150, 58, 36], wob: 0.05, shine: 0.3 });
    heap(54, o.rnd, s * 0.275, s * 0.26, (x, y, rot) => {
      const d = s * (0.112 + o.rnd() * 0.018), c = vary(mix([98, 20, 24], [128, 34, 30], o.rnd()), o.rnd, 0.1);
      piece(g, x, y, d, rot, (p) => {
        // Kidney outline with the pale eye in the dent
        p.beginPath();
        p.moveTo(-d * 0.48, -d * 0.02);
        p.bezierCurveTo(-d * 0.5, -d * 0.36, d * 0.5, -d * 0.36, d * 0.48, -d * 0.02);
        p.bezierCurveTo(d * 0.48, d * 0.3, d * 0.2, d * 0.28, 0, d * 0.17);
        p.bezierCurveTo(-d * 0.2, d * 0.28, -d * 0.48, d * 0.3, -d * 0.48, -d * 0.02);
        fill(p, c);
        p.save();
        p.clip();
        for (let k = 0; k < 9; k++) line(p, d * 0.018, `rgba(${k % 2 ? '30,3,6' : '205,105,85'},0.25)`, -d * 0.45, (o.rnd() - 0.5) * d * 0.5, 0, -d * 0.2 + o.rnd() * d * 0.3, d * 0.45, (o.rnd() - 0.5) * d * 0.5);
        p.restore();
        dot(p, 0, d * 0.13, d * 0.075, d * 0.025, 0, [226, 190, 160], 0.85);
      }, 0.3, 0.55, 0.6);
      gloss(g, x - d * 0.13, y - d * 0.13, d * 0.17, d * 0.065, -0.6, 0.9);
    });
    dome(g, 0, 0, s * 0.36, 0.04, 0.22);
  });
});

tray('kacang_tumbuk', (ctx, s, o) => {
  hd(ctx, s, (g) => {
    const R = s * 0.36;
    const crumb = (x, y, r) => {
      const k = o.rnd();
      const c = k > 0.9 ? [142, 74, 38] : vary(mix([226, 190, 132], [190, 138, 78], o.rnd()), o.rnd, 0.1);
      const n = 5, a0 = o.rnd() * TAU, pts = [];
      for (let i = 0; i < n; i++) pts.push([Math.cos(a0 + (i / n) * TAU) * r * (0.7 + o.rnd() * 0.5), Math.sin(a0 + (i / n) * TAU) * r * (0.6 + o.rnd() * 0.45)]);
      const poly = (q, dx, dy, st) => {
        g.beginPath();
        q.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](x + p[0] + dx, y + p[1] + dy));
        g.closePath();
        fill(g, st);
      };
      poly(pts, r * 0.3, r * 0.42, 'rgba(60,30,8,0.42)');
      poly(pts, 0, 0, col(tone(c, -0.18)));
      // Broken face catching the light
      poly(pts.map((p) => [p[0] * 0.66 - r * 0.15, p[1] * 0.66 - r * 0.18]), 0, 0, col(tone(c, 0.2)));
    };
    scatter(900, o.rnd, R * 0.86, R * 0.8, (x, y) => crumb(x, y, s * (0.007 + o.rnd() * 0.009)), 0.6);
    scatter(230, o.rnd, R * 0.8, R * 0.8, (x, y) => crumb(x, y, s * (0.013 + o.rnd() * 0.015)), 0.62);
    scatter(24, o.rnd, R, R * 0.95, (x, y) => crumb(x, y, s * 0.009), 0.1);
    dome(g, 0, 0, R, 0.16, 0.34);
  }, { blur: 0.025, dx: 0.01, dy: 0.015, a: 0.4 });
});

// ---------- corn ----------
function kernel(g, x, y, d, rot, rnd) {
  const c = vary(mix([244, 200, 62], [234, 172, 38], rnd()), rnd, 0.06);
  piece(g, x, y, d, rot, (p) => {
    p.beginPath();
    p.moveTo(-d * 0.46, 0);
    p.bezierCurveTo(-d * 0.46, -d * 0.2, d * 0.1, -d * 0.44, d * 0.36, -d * 0.3);
    p.bezierCurveTo(d * 0.52, -d * 0.18, d * 0.52, d * 0.18, d * 0.36, d * 0.3);
    p.bezierCurveTo(d * 0.1, d * 0.44, -d * 0.46, d * 0.2, -d * 0.46, 0);
    fill(p, lin(p, -d * 0.46, 0, d * 0.45, 0, [0, '#f6ebc0'], [0.22, col(tone(c, 0.35))], [0.5, col(c)], [1, col(tone(c, -0.06))]));
    line(p, d * 0.05, 'rgba(170,105,10,0.35)', d * 0.3, -d * 0.14, d * 0.22, 0, d * 0.3, d * 0.14);
  }, 0.32, 0.36);
  gloss(g, x - d * 0.12, y - d * 0.16, d * 0.17, d * 0.09, -0.6, 0.9);
}

tray('jagung', (ctx, s, o) => {
  hd(ctx, s, (g) => {
    puddle(g, s * 0.3, s * 0.27, o.rnd, 0.08);
    fill(g, '#9c6a14');
    heap(125, o.rnd, s * 0.315, s * 0.285, (x, y, rot) => kernel(g, x, y, s * (0.082 + o.rnd() * 0.014), rot, o.rnd));
    dome(g, 0, 0, s * 0.38, 0.08, 0.28);
  });
});

tray('jagung_tongkol', (ctx, s, o) => {
  hd(ctx, s, (g) => {
    g.rotate(-0.5);
    const L = s * 0.4, H = s * 0.115;
    // Husk leaves and cut stalk behind the thick end
    roundRect(g, L * 0.8, -s * 0.03, s * 0.09, s * 0.06, s * 0.015);
    fill(g, lin(g, 0, -s * 0.03, 0, s * 0.03, [0, '#c3cf92'], [1, '#76874a']));
    for (const [r, w, len, c] of [[3.02, 0.13, 0.27, [96, 138, 62]], [3.3, 0.13, 0.26, [84, 126, 54]], [2.86, 0.09, 0.2, [140, 170, 92]], [3.44, 0.09, 0.19, [126, 158, 80]]]) leaf(g, L * 1.02, 0, r, s * len, s * w, c, (r - Math.PI) * 0.4);
    const half = (x) => H * (x < -0.55 ? Math.sqrt(Math.max(0.06, 1 - ((-0.55 - x) / 0.5) ** 2)) : lerp(1, 0.94, (x + 0.55) / 1.4));
    g.beginPath();
    for (let i = 0; i <= 40; i++) g.lineTo(lerp(-1, 0.72, i / 40) * L, -half(lerp(-1, 0.72, i / 40)));
    for (let i = 40; i >= 0; i--) g.lineTo(lerp(-1, 0.72, i / 40) * L, half(lerp(-1, 0.72, i / 40)));
    fill(g, '#a8863c');
    // Rows of kernels wrapped round the cob: outer rows are narrower
    const rows = 9, cols = 29;
    for (let r = 0; r < rows; r++) {
      const th0 = ((r + 0.06) / rows - 0.5) * Math.PI, th1 = ((r + 0.94) / rows - 0.5) * Math.PI;
      for (let k = 0; k < cols; k++) {
        const x = lerp(-0.99, 0.72, (k + 0.5 + (r % 2) * 0.3) / cols) + (o.rnd() - 0.5) * 0.006;
        const h = half(x), y0 = Math.sin(th0) * h, y1 = Math.sin(th1) * h, w = L * 0.055, hh = y1 - y0;
        const c = vary(mix([246, 226, 146], [240, 206, 104], o.rnd()), o.rnd, 0.05);
        const X = x * L, Y = (y0 + y1) / 2;
        roundRect(g, X - w / 2, y0, w, hh, Math.min(w, hh) * 0.42);
        fill(g, rad(g, X - w * 0.15, Y - hh * 0.2, 0, X, Y, Math.max(w, hh) * 0.7, [0, col(tone(c, 0.35))], [0.55, col(c)], [1, col(tone(c, -0.3))]));
        if (r < 6) gloss(g, X - w * 0.12, Y - hh * 0.2, w * 0.24, Math.max(0.3, hh * 0.13), 0, 0.8);
      }
    }
    // Husk collar gripping the thick end, one leaf peeled forward
    for (const [r, w, len, c] of [[2.72, 0.09, 0.23, [118, 154, 74]], [3.56, 0.09, 0.24, [92, 134, 58]], [3.12, 0.12, 0.17, [150, 178, 100]]]) leaf(g, L * 0.98, 0, r, s * len, s * w, c, (Math.PI - r) * 0.5);
    // Cylinder shading
    g.save();
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = lin(g, 0, -H, 0, H, [0, 'rgba(90,50,0,0.22)'], [0.22, 'rgba(255,255,255,0.12)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(60,30,0,0.5)']);
    g.fillRect(-L * 1.05, -H * 1.05, L * 1.8, H * 2.1);
    g.restore();
    // Silk at the tip
    for (let i = 0; i < 9; i++) strand(g, -L * 0.94, (i - 4) * s * 0.004, -L * (1.02 + o.rnd() * 0.06), (o.rnd() - 0.5) * s * 0.09, 0.3, s * 0.0035, [204, 178, 110], 0);
  });
});

// ---------- greens ----------
tray('kangkung', (ctx, s, o) => {
  hd(ctx, s, (g) => {
    const stem = (x, y, rot, len, w) => {
      const c = vary([158, 190, 106], o.rnd, 0.12), dx = Math.cos(rot) * len / 2, dy = Math.sin(rot) * len / 2;
      strand(g, x - dx, y - dy, x + dx, y + dy, (o.rnd() - 0.5) * 0.12, w, c, 0.4);
      // Hollow cut ends
      for (const k of [-1, 1]) {
        dot(g, x + k * dx, y + k * dy, w * 0.34, w * 0.54, rot, tone(c, 0.35));
        dot(g, x + k * dx, y + k * dy, w * 0.17, w * 0.3, rot, [62, 84, 36]);
      }
    };
    const green = () => vary(mix([62, 116, 48], [40, 86, 38], o.rnd()), o.rnd, 0.08);
    const spray = (n, r) => {
      for (let i = 0; i < n; i++) {
        const a = -0.55 + (o.rnd() - 0.5) * 1.5 + (o.rnd() > 0.72 ? Math.PI : 0);
        const len = s * (0.24 + o.rnd() * 0.12), x = (o.rnd() - 0.5) * r, y = (o.rnd() - 0.5) * r;
        leaf(g, x - Math.cos(a) * len * 0.42, y - Math.sin(a) * len * 0.42, a, len, s * (0.055 + o.rnd() * 0.035), green(), (o.rnd() - 0.5) * 0.35);
      }
    };
    spray(12, s * 0.34);
    for (let i = 0; i < 9; i++) stem((o.rnd() - 0.6) * s * 0.36, (o.rnd() - 0.35) * s * 0.4, -0.55 + (o.rnd() - 0.5) * 0.9, s * (0.2 + o.rnd() * 0.12), s * 0.025);
    spray(10, s * 0.28);
    for (let i = 0; i < 4; i++) stem((o.rnd() - 0.5) * s * 0.3, (o.rnd() - 0.4) * s * 0.34, -0.55 + (o.rnd() - 0.5) * 1.1, s * (0.18 + o.rnd() * 0.08), s * 0.024);
    spray(4, s * 0.2);
    dome(g, 0, 0, s * 0.42, 0.1, 0.24);
  });
});

tray('kobis', (ctx, s, o) => {
  hd(ctx, s, (g) => {
    shade(g, 0, 0, s * 0.34, s * 0.31, 0.3);
    for (let pass = 0; pass < 3; pass++) {
      scatter(52, o.rnd, s * 0.27, s * 0.25, (x, y, rot, i) => {
        const t = o.rnd();
        const c = vary(tone(t > 0.55 ? [240, 242, 220] : t > 0.18 ? [208, 224, 164] : [160, 192, 110], -0.16 + pass * 0.08), o.rnd, 0.05);
        const w = s * (0.011 + o.rnd() * 0.015), len = s * (0.13 + o.rnd() * 0.15);
        curl(g, x, y, rot, len, w, c, o.rnd, 0.4, 0.2);
        // Rib line on the wide ribbons
        if (i % 5 === 0) strand(g, x - Math.cos(rot) * len * 0.2, y - Math.sin(rot) * len * 0.2, x + Math.cos(rot) * len * 0.2, y + Math.sin(rot) * len * 0.2, 0.3, s * 0.022, tone(c, 0.3), 0.55);
      }, 0.7);
    }
    dome(g, 0, 0, s * 0.38, 0.1, 0.28);
  });
});

tray('kucai', (ctx, s, o) => {
  hd(ctx, s, (g) => {
    shade(g, 0, 0, s * 0.3, s * 0.26, 0.3);
    heap(74, o.rnd, s * 0.27, s * 0.23, (x, y) => {
      // Cut as a bunch, so most blades still lie roughly the same way
      const rot = -0.5 + (o.rnd() - 0.5) * (o.rnd() > 0.65 ? 3 : 1.2), len = s * (0.2 + o.rnd() * 0.05), w = s * (0.03 + o.rnd() * 0.012);
      const c = vary(mix([50, 104, 42], [98, 150, 62], o.rnd() ** 1.6), o.rnd, 0.08), pale = o.rnd() > 0.75, up = litUp(rot) ? -1 : 1, b = (o.rnd() - 0.5) * w * 2.6;
      g.save();
      g.translate(x, y);
      g.rotate(rot);
      const blade = (dy) => {
        g.beginPath();
        g.moveTo(-len / 2, -w / 2 + dy);
        g.quadraticCurveTo(0, b - w / 2 + dy, len / 2 - w * 0.2, -w * 0.42 + dy);
        g.lineTo(len / 2, w * 0.4 + dy);
        g.quadraticCurveTo(0, b + w / 2 + dy, -len / 2 + w * 0.15, w / 2 + dy);
        g.closePath();
      };
      g.save();
      g.rotate(-rot);
      g.translate(s * 0.004, s * 0.006);
      g.rotate(rot);
      blade(0);
      fill(g, 'rgba(8,22,6,0.4)');
      g.restore();
      blade(0);
      // Flat blade: long gradient, no round edge, faint parallel veins and a centre fold
      fill(g, lin(g, -len / 2, 0, len / 2, 0, [0, pale ? '#d3dcae' : col(tone(c, 0.12))], [0.3, col(c)], [1, col(tone(c, -0.14))]));
      g.save();
      g.clip();
      g.fillStyle = up < 0 ? 'rgba(235,255,190,0.16)' : 'rgba(0,20,0,0.18)';
      g.beginPath();
      g.moveTo(-len / 2, -w);
      g.lineTo(-len / 2, 0);
      g.quadraticCurveTo(0, b, len / 2, 0);
      g.lineTo(len / 2, -w - Math.abs(b));
      g.lineTo(0, -w - Math.abs(b));
      g.fill();
      for (let k = -2; k <= 2; k++) line(g, s * 0.0016, k ? 'rgba(200,232,150,0.22)' : 'rgba(215,240,165,0.5)', -len / 2, k * w * 0.18, 0, b + k * w * 0.18, len / 2, k * w * 0.16);
      gloss(g, (o.rnd() - 0.5) * len * 0.5, b * 0.4, len * 0.16, w * 0.22, 0, 0.35);
      g.restore();
      g.restore();
    });
    dome(g, 0, 0, s * 0.37, 0.06, 0.22);
  });
});

tray('petai', (ctx, s, o) => {
  hd(ctx, s, (g) => {
    heap(27, o.rnd, s * 0.27, s * 0.245, (x, y, rot, i) => {
      const d = s * (0.145 + o.rnd() * 0.02), split = i % 5 === 1, c = vary(mix([132, 176, 62], [98, 150, 48], o.rnd()), o.rnd, 0.07);
      const almond = (p, k) => {
        p.beginPath();
        p.moveTo(-d * 0.45 * k, 0);
        p.bezierCurveTo(-d * 0.42 * k, -d * 0.4 * k, d * 0.14 * k, -d * 0.44 * k, d * 0.5 * k, d * 0.02);
        p.bezierCurveTo(d * 0.16 * k, d * 0.42 * k, -d * 0.42 * k, d * 0.38 * k, -d * 0.45 * k, 0);
      };
      piece(g, x, y, d, rot, (p) => {
        almond(p, 1);
        fill(p, split ? tone(c, 0.06) : c);
        p.save();
        p.clip();
        if (split) {
          almond(p, 0.88);
          fill(p, rad(p, 0, 0, 0, 0, 0, d * 0.45, [0, '#d5dfa0'], [0.7, '#c3d488'], [1, '#a6c266']));
          dot(p, d * 0.37, d * 0.01, d * 0.05, d * 0.03, 0, [226, 214, 150]);
          dot(p, 0, 0, d * 0.24, d * 0.12, 0, [160, 188, 92], 0.4);
        } else {
          // Smooth plump face, mottled, with a paler rim and the dark stalk scar
          p.lineWidth = d * 0.09;
          p.strokeStyle = 'rgba(210,232,140,0.35)';
          p.stroke();
          for (let k = 0; k < 9; k++) shade(p, (o.rnd() - 0.5) * d * 0.7, (o.rnd() - 0.5) * d * 0.5, d * 0.14, d * 0.08, 0.1, o.rnd() * 3);
          dot(p, d * 0.45, d * 0.015, d * 0.05, d * 0.035, 0, [92, 84, 34], 0.85);
        }
        p.restore();
      }, split ? 0.1 : 0.2, split ? 0.2 : 0.34);
      gloss(g, x - d * 0.13, y - d * 0.15, d * 0.16, d * 0.05, -0.6, split ? 0.4 : 0.7);
    });
  });
});

// ---------- pastes, powder, liquids ----------
tray('kaya', (ctx, s, o) => {
  hd(ctx, s, (g) => {
    const R = s * 0.35, c = [178, 156, 76];
    puddle(g, R, R * 0.9, o.rnd, 0.16);
    fill(g, rad(g, -R * 0.2, -R * 0.2, 0, 0, 0, R, [0, col(tone(c, 0.08))], [0.75, col(c)], [1, '#9c8640']));
    g.save();
    g.clip();
    g.lineWidth = R * 0.06;
    g.strokeStyle = 'rgba(214,204,120,0.4)';
    g.stroke();
    // Knife swirl: one slack, uneven turn and a half that sinks back into the jam
    const p1 = o.rnd() * TAU;
    const trace = (p, from = 0, to = 1) => {
      p.beginPath();
      for (let i = 0; i <= 80; i++) {
        const t = lerp(from, to, i / 80), a = 0.3 + t * 9.2, r = R * (0.72 * (1 - t) ** 0.8 + 0.06) * (1 + 0.1 * Math.sin(a * 1.7 + p1));
        p.lineTo(Math.cos(a) * r - R * 0.03, Math.sin(a) * r * 0.84);
      }
    };
    g.lineCap = 'round';
    for (let k = 0; k < 14; k++) {
      // Many faint strokes: a soft bank of jam, shadow on the far side
      const t = k / 13, w = R * 0.34 * (1 - t * 0.86);
      for (const [d, st] of [[0.05, 'rgba(84,72,16,0.055)'], [-0.045, 'rgba(240,226,142,0.085)']]) {
        g.save();
        g.translate(R * d * (1 + t * 0.4), R * d * (1.2 + t * 0.4));
        trace(g);
        g.lineWidth = w;
        g.strokeStyle = st;
        g.stroke();
        g.restore();
      }
    }
    scatter(420, o.rnd, R, R * 0.92, (x, y) => dot(g, x, y, s * (0.002 + o.rnd() * 0.002), s * 0.0022, 0, o.rnd() > 0.5 ? [238, 226, 156] : [96, 96, 32], 0.4));
    texture(g, -R, -R, R * 2, R * 2, noiseTex(256, 41, 30, 30, 1.2), 0.22, 'soft-light');
    // Wet light along the lit bank
    for (const [a, b, w, k] of [[0.29, 0.44, 0.05, 0.2], [0.31, 0.41, 0.022, 0.65], [0.72, 0.84, 0.04, 0.25], [0.74, 0.81, 0.02, 0.7], [0.02, 0.09, 0.02, 0.2]]) {
      g.save();
      g.translate(-R * 0.07, -R * 0.09);
      trace(g, a, b);
      g.lineWidth = R * w;
      g.strokeStyle = `rgba(255,255,236,${k})`;
      g.stroke();
      g.restore();
    }
    g.restore();
    for (let i = 0; i < 7; i++) gloss(g, (o.rnd() - 0.65) * R, (o.rnd() - 0.65) * R, R * (0.05 + o.rnd() * 0.06), R * 0.03, -0.6, 0.7);
    dome(g, 0, 0, R, 0.08, 0.36);
  });
});

tray('mayonis', (ctx, s, o) => {
  hd(ctx, s, (g) => {
    // One squeezed line swinging side to side down the tray, passes just touching
    const p1 = o.rnd() * TAU, N = 260;
    const trace = (p, from = 0, to = 1) => {
      p.beginPath();
      for (let i = Math.round(from * N); i <= to * N; i++) {
        const t = i / N, a = t * Math.PI * 9.3 - 1.2, amp = s * (0.262 + 0.02 * Math.sin(t * 11 + p1)) * Math.min(1, 0.62 + t * 2.4, 1.5 - t * 0.85);
        p.lineTo(Math.sin(a) * amp + s * 0.012 * Math.sin(t * 7 + p1), s * (-0.25 + t * 0.5) + s * 0.012 * Math.sin(a * 0.5 + p1) - Math.sin(a) * s * 0.012);
      }
    };
    tube(g, trace, s * 0.066, [204, 186, 138], [247, 240, 214], 14);
    // Fold shadows under each pass, then broken wet shine on top
    g.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const f = o.rnd() * 0.94, wide = o.rnd() > 0.5;
      g.save();
      g.translate(-s * 0.011, -s * 0.014);
      trace(g, f, f + 0.012 + o.rnd() * 0.035);
      g.lineWidth = s * (wide ? 0.014 : 0.006);
      g.strokeStyle = `rgba(255,255,255,${wide ? 0.4 : 0.95})`;
      g.stroke();
      g.restore();
    }
  }, { blur: 0.03, dx: 0.014, dy: 0.02, a: 0.5 });
});

tray('petis', (ctx, s, o) => {
  hd(ctx, s, (g) => {
    const R = s * 0.31;
    blobPath(g, 0, 0, R * 1.06, R * 0.94, o.rnd, 0.13, 11);
    fill(g, rad(g, 0, 0, R * 0.3, 0, 0, R * 1.08, [0, '#1d0f0a'], [0.8, '#2f170e'], [1, '#6b3518']));
    // Folds of paste falling off the spoon
    tube(g, (p) => {
      p.beginPath();
      for (let i = 0; i <= 70; i++) {
        const t = i / 70, a = 2.4 + t * 9.6, r = R * (0.68 * (1 - t) ** 0.9);
        p.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.82);
      }
      p.lineTo(R * 0.12, -R * 0.1);
    }, R * 0.34, [18, 8, 6], [78, 42, 28], 12);
    dome(g, 0, 0, R, 0.05, 0.35);
    // Sticky highlights riding on the folds
    for (const [r, from, to, w, a] of [[0.74, 1.05, 1.5, 0.05, 0.75], [0.7, 1.6, 1.74, 0.035, 0.5], [0.42, 1.0, 1.42, 0.045, 0.8], [0.18, 1.05, 1.6, 0.04, 0.75], [0.62, 0.2, 0.42, 0.03, 0.3]]) {
      g.lineCap = 'round';
      for (const [k, b] of [[2.6, 0.22], [1, 1]]) {
        g.lineWidth = R * w * k;
        g.strokeStyle = `rgba(255,240,225,${a * b})`;
        g.beginPath();
        g.ellipse(-R * 0.03, -R * 0.04, R * r, R * r * 0.82, 0, Math.PI * from, Math.PI * to);
        g.stroke();
      }
    }
    for (let i = 0; i < 6; i++) gloss(g, (o.rnd() - 0.6) * R * 1.3, (o.rnd() - 0.6) * R, R * 0.07, R * 0.035, -0.6, 0.7);
  });
});

tray('kicap', (ctx, s, o) => {
  hd(ctx, s, (g) => pool(g, s * 0.36, o.rnd, { deep: [14, 7, 5], mid: [36, 15, 8], edge: [132, 56, 22], wob: 0.09, shine: 0.85 }), { ...SOFT, blur: 0.02, a: 0.35 });
});

tray('kopi_pekat', (ctx, s, o) => {
  hd(ctx, s, (g) => {
    const R = s * 0.36;
    pool(g, R, o.rnd, { deep: [20, 11, 7], mid: [44, 25, 14], edge: [118, 74, 38], wob: 0.015, shine: 0.65 });
    // Thin froth hugging the edge: a soft tan band, then fine bubbles, a few adrift
    const band = (a) => 0.45 + 0.4 * Math.sin(a * 2 + 1) + 0.15 * Math.sin(a * 5);
    for (let i = 0; i < 260; i++) {
      const a = (i / 260) * TAU, w = R * (0.015 + 0.045 * band(a));
      dot(g, Math.cos(a) * (R * 0.965 - w), Math.sin(a) * (R * 0.965 - w) * 0.96, w * 1.1, w * 1.1, 0, [158, 110, 64], 0.16);
    }
    const bubble = (x, y, r) => {
      dot(g, x, y, r, r, 0, vary([150, 102, 58], o.rnd, 0.14), 0.6);
      g.lineWidth = Math.max(0.25, r * 0.22);
      g.strokeStyle = 'rgba(214,172,118,0.55)';
      g.stroke();
      dot(g, x - r * 0.3, y - r * 0.3, r * 0.25, r * 0.25, 0, [255, 246, 228], 0.8);
    };
    for (let i = 0; i < 620; i++) {
      const a = o.rnd() * TAU, r = R * (0.955 - o.rnd() ** 1.6 * 0.13 * Math.max(0.12, band(a)));
      bubble(Math.cos(a) * r, Math.sin(a) * r * 0.96, s * (0.0018 + o.rnd() ** 4 * 0.007));
    }
    for (let i = 0; i < 18; i++) bubble(R * (0.3 + o.rnd() * 0.25), R * (0.3 + o.rnd() * 0.2), s * (0.002 + o.rnd() ** 2 * 0.004));
  }, { ...SOFT, blur: 0.02, a: 0.35 });
});

tray('lada_putih', (ctx, s, o) => {
  hd(ctx, s, (g) => {
    const R = s * 0.31, c = [206, 192, 164];
    // No outline: the heap is thousands of grains that thin out to a dusting
    for (let i = 0; i < 5200; i++) {
      const a = o.rnd() * TAU, lobe = 1 + 0.06 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 5 + 2);
      const r = R * lobe * Math.min(1.35, 0.62 + Math.abs(o.rnd() + o.rnd() + o.rnd() - 1.5) * 0.52);
      dot(g, Math.cos(a) * r, Math.sin(a) * r * 0.92, s * 0.0034, s * 0.0028, 0, vary(c, o.rnd, 0.12), 0.9);
    }
    fill((ellipse(g, 0, 0, R * 0.9, R * 0.82), g), rad(g, 0, 0, R * 0.55, 0, 0, R * 0.9, [0, col(c)], [1, col(c, 0)]));
    // Low cone: lit top-left slope, shaded bottom-right slope, blunt peak
    g.save();
    g.globalCompositeOperation = 'source-atop';
    shade(g, R * 0.4, R * 0.42, R * 0.85, R * 0.6, 0.27, -0.78);
    gloss(g, -R * 0.34, -R * 0.34, R * 0.72, R * 0.45, -0.78, 0.55);
    gloss(g, -R * 0.04, -R * 0.06, R * 0.24, R * 0.16, -0.78, 0.4);
    // Slip lines down the slope
    for (let i = 0; i < 26; i++) {
      const a = o.rnd() * TAU, r0 = R * (0.1 + o.rnd() * 0.2), r1 = R * (0.55 + o.rnd() * 0.35);
      shade(g, Math.cos(a) * (r0 + r1) / 2, Math.sin(a) * (r0 + r1) / 2 * 0.92, (r1 - r0) / 2, R * 0.045, 0.045, a);
    }
    g.restore();
    scatter(3600, o.rnd, R * 1.02, R * 0.94, (x, y) => {
      const k = o.rnd(), r = s * (0.0014 + o.rnd() * 0.0018);
      dot(g, x, y, r, r, 0, k > 0.96 ? [92, 74, 52] : k > 0.45 ? [242, 233, 212] : [146, 126, 96], k > 0.96 ? 0.7 : 0.45);
    });
  }, { blur: 0.02, dx: 0.008, dy: 0.012, a: 0.32 });
});

// ---------- cheese, shellfish, fish sausage ----------
tray('keju', (ctx, s, o) => {
  hd(ctx, s, (g) => {
    shade(g, 0, 0, s * 0.3, s * 0.27, 0.35);
    for (let pass = 0; pass < 3; pass++) {
      scatter(170, o.rnd, s * (0.3 - pass * 0.03), s * (0.27 - pass * 0.03), (x, y, rot, _i, edge) => {
        // Flat, blunt, matt shreds that sag over each other
        const c = vary(tone(mix([252, 214, 144], [244, 188, 104], o.rnd()), -0.1 + pass * 0.05 - edge * 0.04), o.rnd, 0.035);
        strip(g, x, y, rot, s * (0.06 + o.rnd() * 0.09), s * (0.012 + o.rnd() * 0.007), c, (o.rnd() - 0.5) * 0.9, 0.18);
      }, 0.62);
    }
    dome(g, 0, 0, s * 0.37, 0.1, 0.26);
  });
});

tray('kerang', (ctx, s, o) => {
  hd(ctx, s, (g) => {
    film(g, s * 0.36, s * 0.32, o.rnd, [150, 62, 34], 0.45);
    heap(27, o.rnd, s * 0.27, s * 0.245, (x, y, rot) => {
      const d = s * (0.15 + o.rnd() * 0.03), c = vary(mix([222, 122, 62], [196, 78, 42], o.rnd()), o.rnd, 0.08);
      piece(g, x, y, d, rot, (p) => {
        // Soft dark belly and frill at one end, smooth orange tongue at the other
        puddle(p, d * 0.47, d * 0.33, o.rnd, 0.22);
        fill(p, lin(p, -d * 0.45, 0, d * 0.45, 0, [0, '#2c1613'], [0.35, '#54271c'], [0.6, col(tone(c, -0.3))], [1, col(tone(c, -0.12))]));
        p.save();
        p.clip();
        for (let k = 0; k < 16; k++) dot(p, -d * (0.1 + o.rnd() * 0.38), (o.rnd() - 0.5) * d * 0.6, d * (0.03 + o.rnd() * 0.05), d * 0.025, o.rnd() * 3, k % 3 ? [24, 12, 12] : [140, 84, 62], 0.55);
        p.restore();
        p.beginPath();
        const u = (o.rnd() - 0.5) * d * 0.16;
        p.moveTo(-d * 0.2, u);
        p.bezierCurveTo(-d * 0.16, -d * 0.3, d * 0.34, -d * 0.36, d * 0.46, u * 0.5);
        p.bezierCurveTo(d * 0.42, d * 0.24, -d * 0.12, d * 0.26, -d * 0.2, u);
        fill(p, rad(p, d * 0.12, -d * 0.06, 0, d * 0.12, 0, d * 0.36, [0, col(tone(c, 0.22))], [0.6, col(c)], [1, col(tone(c, -0.28))]));
        p.lineCap = 'round';
        line(p, d * 0.03, 'rgba(120,36,16,0.4)', -d * 0.08, u + d * 0.08, d * 0.12, d * 0.15, d * 0.32, d * 0.07);
        line(p, d * 0.022, 'rgba(255,212,165,0.4)', -d * 0.04, u - d * 0.05, d * 0.14, -d * 0.13, d * 0.34, -d * 0.03);
      }, 0.2, 0.42);
      gloss(g, x - d * 0.1, y - d * 0.13, d * 0.14, d * 0.055, -0.6, 0.95);
      gloss(g, x + d * 0.12, y + d * 0.02, d * 0.07, d * 0.04, -0.4, 0.7);
    });
  });
});

tray('keropok_lekor', (ctx, s, o) => {
  hd(ctx, s, (g) => {
    [[-0.02, -0.205, 0.72], [0.02, -0.07, 0.8], [-0.02, 0.07, 0.78], [0.02, 0.205, 0.7], [0.0, 0.0, 0.7]].forEach(([x, y, l], i) => {
      const len = s * l, w = s * 0.125, rot = i === 4 ? -0.62 : (o.rnd() - 0.5) * 0.12;
      piece(g, x * s, y * s, len, rot, (p) => {
        const c = vary([176, 160, 138], o.rnd, 0.05), b = (o.rnd() - 0.5) * w * 0.4;
        // Hand-rolled: blunt ends, slightly uneven thickness
        const n = 12, up = [], dn = [];
        for (let k = 0; k <= n; k++) {
          const t = k / n, e = Math.min(1, Math.sqrt(Math.min(t, 1 - t) * 9 + 0.12)), h = w * 0.5 * e * (0.93 + o.rnd() * 0.12), yy = b * Math.sin(t * Math.PI);
          up.push([(t - 0.5) * len * 0.96, yy - h]);
          dn.unshift([(t - 0.5) * len * 0.96, yy + h]);
        }
        const q = [...up, ...dn];
        p.beginPath();
        q.forEach((a, k) => {
          const m = q[(k + 1) % q.length];
          if (!k) p.moveTo((a[0] + q[q.length - 1][0]) / 2, (a[1] + q[q.length - 1][1]) / 2);
          p.quadraticCurveTo(a[0], a[1], (a[0] + m[0]) / 2, (a[1] + m[1]) / 2);
        });
        p.closePath();
        fill(p, lin(p, 0, -w * 0.55, 0, w * 0.6, [0, col(tone(c, 0.04))], [0.3, col(tone(c, 0.2))], [0.6, col(c)], [1, col(tone(c, -0.45))]));
        p.save();
        p.clip();
        // Fish-paste grain, then dusted flour
        for (let k = 0; k < 190; k++) dot(p, (o.rnd() - 0.5) * len, (o.rnd() - 0.5) * w, s * (0.002 + o.rnd() * 0.004), s * 0.002, o.rnd() * 3, o.rnd() > 0.35 ? [128, 112, 92] : [88, 76, 64], 0.24);
        for (let k = 0; k < 15; k++) gloss(p, (o.rnd() - 0.5) * len * 0.9, (o.rnd() - 0.65) * w * 0.8, s * (0.015 + o.rnd() * 0.035), s * (0.007 + o.rnd() * 0.012), (o.rnd() - 0.5) * 0.5, 0.4);
        for (let k = 0; k < 170; k++) dot(p, (o.rnd() - 0.5) * len, (o.rnd() - 0.6) * w, s * 0.0022, s * 0.002, 0, [250, 246, 236], 0.55);
        for (let k = 0; k < 6; k++) {
          const cx = (o.rnd() - 0.5) * len * 0.8;
          line(p, s * 0.0025, 'rgba(70,55,40,0.35)', cx, -w * 0.2, cx + s * 0.012, 0, cx - s * 0.004, w * (0.1 + o.rnd() * 0.2));
        }
        p.restore();
      }, 0.04, 0.1, 0);
    });
  });
});

// ---------- noodles ----------
// Strand bent round an arc, for coils: underside, body, highlight like curl().
function coil(g, x, y, rx, ry, rot, a0, a1, w, c, hi) {
  g.lineCap = 'round';
  for (const [d, k, st] of [[0.28, 1.3, col(tone(c, -0.6), 0.5)], [0, 1, col(c)], [-0.2, 0.28, `rgba(255,255,255,${hi})`]]) {
    g.lineWidth = w * k;
    g.strokeStyle = st;
    g.beginPath();
    g.ellipse(x + d * w, y + d * w, rx, ry, rot, a0, a1);
    g.stroke();
  }
}

tray('mee_kuning', (ctx, s, o) => {
  hd(ctx, s, (g) => {
    const R = s * 0.37, w = s * 0.027;
    puddle(g, R * 0.68, R * 0.62, o.rnd);
    fill(g, '#8a6420');
    const pick = (pass) => vary(tone(mix([240, 206, 104], [230, 186, 78], o.rnd()), -0.26 + pass * 0.12), o.rnd, 0.05);
    for (let pass = 0; pass < 3; pass++) {
      scatter(24, o.rnd, R * 0.48, R * 0.44, (x, y, rot) => curl(g, x, y, rot, R * (0.65 + o.rnd() * 0.4), w, pick(pass), o.rnd, 0.2 + pass * 0.13, 0.26), 0.7);
      // Loose loops, the way the noodles come out of the bag
      scatter(20, o.rnd, R * 0.44, R * 0.4, (x, y, rot) => {
        const r = R * (0.24 + o.rnd() * 0.26), a = o.rnd() * TAU;
        coil(g, x, y, r, r * (0.55 + o.rnd() * 0.35), rot, a, a + 2.4 + o.rnd() * 2.6, w, pick(pass), 0.2 + pass * 0.14);
      }, 0.7);
    }
    dome(g, 0, 0, R, 0.1, 0.3);
    for (let i = 0; i < 12; i++) gloss(g, (o.rnd() - 0.6) * R, (o.rnd() - 0.6) * R * 0.9, s * 0.02, s * 0.007, o.rnd() * 3, 0.7);
  });
});

tray('mee_laksa', (ctx, s, o) => {
  hd(ctx, s, (g) => {
    const R = s * 0.37, w = s * 0.028, rot = -0.35;
    ellipse(g, 0, 0, R * 0.92, R * 0.76, rot);
    fill(g, '#8d8a7c');
    const pick = (k) => vary(tone([232, 229, 214], k), o.rnd, 0.035);
    // Neat coil: arcs around one centre, rim first, slightly out of true
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < 74; i++) {
        const r = R * lerp(0.94, 0.16, (i + o.rnd() * 5) / 78), a = o.rnd() * TAU;
        coil(g, (o.rnd() - 0.5) * R * 0.12, (o.rnd() - 0.5) * R * 0.12, r, r * 0.8, rot + (o.rnd() - 0.5) * 0.3, a, a + 1.6 + o.rnd() * 2.4, w, pick(-0.12 + pass * 0.1), 0.5 + pass * 0.3);
      }
    }
    // Loose ends lying across
    for (let i = 0; i < 5; i++) curl(g, R * (o.rnd() - 0.4) * 0.6, R * (o.rnd() - 0.4) * 0.7, rot + (o.rnd() - 0.5), R * 1.1, w, pick(0.02), o.rnd, 0.8, 0.07);
    dome(g, 0, 0, R, 0.06, 0.28);
  });
});

tray('kuey_teow', (ctx, s, o) => {
  hd(ctx, s, (g) => {
    const R = s * 0.37;
    puddle(g, R * 0.6, R * 0.52, o.rnd, 0.08);
    fill(g, '#b4ad9a');
    // Flat ribbon as a filled band: smooth, faintly see-through, one lit edge
    const ribbon = (x, y, rot, len, w, c) => {
      const amp = len * (0.1 + o.rnd() * 0.14), f = 3.4 + o.rnd() * 2.6, ph = o.rnd() * TAU, tw = o.rnd() * TAU;
      const mid = [], N = 26;
      for (let i = 0; i <= N; i++) {
        const t = i / N - 0.5;
        mid.push([t * len, Math.sin(t * f + ph) * amp, w * 0.5 * (0.86 + 0.16 * Math.sin(t * 7 + tw))]);
      }
      const cs = Math.cos(rot), sn = Math.sin(rot);
      const at = (i, k) => {
        const a = mid[Math.max(0, i - 1)], b = mid[Math.min(N, i + 1)], m = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const u = mid[i][0] - ((b[1] - a[1]) / m) * mid[i][2] * k, v = mid[i][1] + ((b[0] - a[0]) / m) * mid[i][2] * k;
        return [x + cs * u - sn * v, y + sn * u + cs * v];
      };
      const band = (k0, k1, st, dx = 0, dy = 0) => {
        g.beginPath();
        for (let i = 0; i <= N; i++) g.lineTo(at(i, k0)[0] + dx, at(i, k0)[1] + dy);
        for (let i = N; i >= 0; i--) g.lineTo(at(i, k1)[0] + dx, at(i, k1)[1] + dy);
        g.closePath();
        fill(g, st);
      };
      const l = litUp(rot) ? -1 : 1, X = cs * len / 2, Y = sn * len / 2;
      for (const [d, a] of [[0.16, 0.12], [0.1, 0.16], [0.05, 0.2]]) band(-1.04, 1.04, `rgba(56,46,30,${a})`, w * d * 0.8, w * d * 1.2);
      band(-1, 1, lin(g, x - X, y - Y, x + X, y + Y, [0, col(tone(c, -0.06))], [0.3, col(tone(c, 0.35))], [0.55, col(tone(c, -0.05))], [0.8, col(tone(c, 0.25))], [1, col(tone(c, -0.1))]));
      band(-l * 0.72, -l, 'rgba(120,108,80,0.2)');
      band(l * 0.86, l, 'rgba(255,255,255,0.85)');
      // One long wet streak
      const i0 = 3 + ((o.rnd() * 12) | 0);
      g.lineCap = 'round';
      g.beginPath();
      for (let i = i0; i < i0 + 8; i++) g.lineTo(...at(i, l * 0.35));
      g.lineWidth = w * 0.16;
      g.strokeStyle = 'rgba(255,255,255,0.6)';
      g.stroke();
    };
    for (let pass = 0; pass < 3; pass++) {
      scatter(17, o.rnd, R * 0.52, R * 0.47, (x, y, rot) => {
        ribbon(x, y, rot, R * (0.75 + o.rnd() * 0.42), s * (0.07 + o.rnd() * 0.02), vary(tone([236, 231, 214], -0.12 + pass * 0.05), o.rnd, 0.03));
      }, 0.75);
    }
    dome(g, 0, 0, R, 0.04, 0.24);
  });
});

// ---------- fruit, butter, rice cake, papadom ----------
tray('limau', (ctx, s, o) => {
  hd(ctx, s, (g) => {
    const R = s * 0.165;
    const whole = (x, y, r) => piece(g, x, y, r * 2, 0, (p) => {
      blobPath(p, 0, 0, r * 0.98, r * 0.95, o.rnd, 0.02, 16);
      fill(p, rad(p, -r * 0.3, -r * 0.3, 0, 0, 0, r, [0, '#86ac44'], [0.6, '#5c8a30'], [1, '#3b6722']));
      p.save();
      p.clip();
      dot(p, r * 0.5, r * 0.3, r * 0.5, r * 0.4, 0.5, rad(p, r * 0.5, r * 0.3, 0, r * 0.5, r * 0.3, r * 0.5, [0, 'rgba(206,176,50,0.4)'], [1, 'rgba(206,176,50,0)']));
      // Oil pores
      scatter(230, o.rnd, r, r, (a, b) => {
        dot(p, a, b, r * 0.022, r * 0.022, 0, [28, 58, 14], 0.4);
        dot(p, a - r * 0.012, b - r * 0.014, r * 0.012, r * 0.012, 0, [214, 236, 150], 0.45);
      });
      p.restore();
      dot(p, r * 0.12, -r * 0.1, r * 0.1, r * 0.09, 0, [92, 84, 44]);
      dot(p, r * 0.11, -r * 0.11, r * 0.05, r * 0.045, 0, [170, 158, 96]);
    }, 0.25, 0.45, 0.5);
    const cut = (x, y, r, rot) => {
      piece(g, x, y, r * 2, rot, (p) => {
        blobPath(p, 0, 0, r * 0.98, r * 0.96, o.rnd, 0.02, 16);
        fill(p, '#55822e');
        ellipse(p, 0, 0, r * 0.915, r * 0.895);
        fill(p, '#e9dfa4');
        ellipse(p, 0, 0, r * 0.85, r * 0.83);
        fill(p, '#f0cf86');
        const n = 9;
        for (let i = 0; i < n; i++) {
          const a0 = (i / n) * TAU + 0.05, a1 = ((i + 1) / n) * TAU - 0.05, am = (a0 + a1) / 2, r1 = r * (0.79 + o.rnd() * 0.03);
          p.beginPath();
          p.moveTo(Math.cos(am) * r * 0.1, Math.sin(am) * r * 0.1);
          p.lineTo(Math.cos(a0) * r1 * 0.93, Math.sin(a0) * r1 * 0.93);
          p.quadraticCurveTo(Math.cos(am) * r1 * 1.1, Math.sin(am) * r1 * 1.1, Math.cos(a1) * r1 * 0.93, Math.sin(a1) * r1 * 0.93);
          p.closePath();
          fill(p, rad(p, 0, 0, r * 0.1, 0, 0, r * 0.82, [0, '#f0a63c'], [0.6, '#e88e22'], [1, '#d97a18']));
          p.save();
          p.clip();
          // Juice sacs pointing at the core
          for (let k = 0; k < 15; k++) {
            const a = lerp(a0, a1, o.rnd()), q = r * (0.2 + o.rnd() * 0.58);
            dot(p, Math.cos(a) * q, Math.sin(a) * q, r * 0.085, r * 0.03, a, o.rnd() > 0.45 ? [255, 206, 104] : [196, 98, 14], 0.45);
          }
          p.restore();
          if (i % 4 === 1) {
            dot(p, Math.cos(am) * r * 0.36 + r * 0.015, Math.sin(am) * r * 0.36 + r * 0.02, r * 0.105, r * 0.055, am, [110, 60, 10], 0.5);
            dot(p, Math.cos(am) * r * 0.36, Math.sin(am) * r * 0.36, r * 0.1, r * 0.052, am, [240, 230, 190]);
          }
        }
        dot(p, 0, 0, r * 0.07, r * 0.06, 0, [246, 232, 184]);
      }, 0.05, 0.16, 0.5);
      for (const [dx, dy, k] of [[-0.35, -0.38, 0.24], [0.2, -0.5, 0.13], [-0.5, 0.15, 0.12], [0.35, 0.3, 0.14]]) gloss(g, x + dx * r, y + dy * r, r * k, r * k * 0.4, -0.6, 0.75);
    };
    whole(s * 0.03, -s * 0.185, R);
    gloss(g, s * 0.03 - R * 0.36, -s * 0.185 - R * 0.4, R * 0.26, R * 0.15, -0.7, 0.75);
    cut(-s * 0.185, s * 0.1, R * 1.04, 0.3);
    cut(s * 0.18, s * 0.13, R, 1.1);
  });
});

tray('mentega', (ctx, s, o) => {
  hd(ctx, s, (g) => {
    // Melted sheen under the pats
    film(g, s * 0.32, s * 0.27, o.rnd, [255, 232, 150], 0.45);
    const pat = (x, y, w, h, rot) => piece(g, x, y, s * 0.42, 0, (p) => {
      // Straight down with a hint of the two shaded sides, bottom-right
      const t = s * 0.032;
      p.rotate(rot);
      for (let k = 8; k >= 0; k--) {
        roundRect(p, -w / 2 + (k / 8) * t * 0.55, -h / 2 + (k / 8) * t, w, h, s * 0.032);
        fill(p, mix([238, 210, 124], [196, 150, 58], k / 8));
      }
      roundRect(p, -w / 2, -h / 2, w, h, s * 0.032);
      fill(p, lin(p, -w / 2, -h / 2, w / 2, h / 2, [0, '#fbeeb6'], [0.5, '#f6e196'], [1, '#ecd07a']));
      p.save();
      p.clip();
      texture(p, -w, -h, w * 2, h * 2, noiseTex(256, 43, 60, 40, 1.3), 0.25, 'soft-light');
      // Knife drag lines
      for (let k = 0; k < 6; k++) {
        const yy = (o.rnd() - 0.5) * h;
        line(p, s * 0.0025, k % 2 ? 'rgba(255,252,225,0.4)' : 'rgba(190,140,50,0.14)', -w / 2, yy, 0, yy + s * 0.008, w / 2, yy - s * 0.003);
      }
      p.restore();
      roundRect(p, -w / 2 + s * 0.006, -h / 2 + s * 0.006, w - s * 0.012, h - s * 0.012, s * 0.027);
      p.lineWidth = s * 0.008;
      p.strokeStyle = lin(p, -w / 2, -h / 2, w / 2, h / 2, [0, 'rgba(255,255,240,0.9)'], [0.5, 'rgba(255,255,240,0)'], [1, 'rgba(170,120,40,0.3)']);
      p.stroke();
    }, 0.06, 0.05, 0.45);
    pat(-s * 0.1, -s * 0.075, s * 0.29, s * 0.25, -0.22);
    pat(s * 0.1, s * 0.085, s * 0.28, s * 0.25, 0.3);
    gloss(g, -s * 0.15, -s * 0.13, s * 0.07, s * 0.025, -0.6, 0.65);
    gloss(g, s * 0.05, s * 0.03, s * 0.07, s * 0.022, -0.6, 0.65);
    for (let i = 0; i < 6; i++) gloss(g, s * (0.05 + o.rnd() * 0.12), s * (0.05 + o.rnd() * 0.12), s * 0.008, s * 0.006, 0, 0.9);
  });
});

tray('nanas', (ctx, s, o) => {
  hd(ctx, s, (g) => {
    film(g, s * 0.36, s * 0.32, o.rnd, [226, 184, 76], 0.3);
    heap(20, o.rnd, s * 0.24, s * 0.21, (x, y) => {
      const d = s * (0.21 + o.rnd() * 0.05), w = s * (0.078 + o.rnd() * 0.02), rot = -0.45 + (o.rnd() - 0.5) * 2.2, c = vary(mix([252, 228, 126], [245, 208, 88], o.rnd()), o.rnd, 0.04);
      piece(g, x, y, d, rot, (p) => {
        // Hand-cut stick: thin at the core end, wide and scalloped where the rind was
        const j = () => 0.86 + o.rnd() * 0.28, a = w * 0.3 * j(), b = w * 0.5 * j();
        const shape = (m) => {
          p.beginPath();
          p.moveTo(-d * 0.47, -a * m);
          p.quadraticCurveTo(0, -w * 0.42 * m, d * 0.4, -b * m);
          p.quadraticCurveTo(d * 0.5, -b * 0.55 * m, d * 0.44, 0);
          p.quadraticCurveTo(d * 0.51, b * 0.55 * m, d * 0.39, b * m);
          p.quadraticCurveTo(0, w * 0.4 * m, -d * 0.46, a * m);
          p.quadraticCurveTo(-d * 0.49, 0, -d * 0.47, -a * m);
          p.closePath();
        };
        shape(1);
        fill(p, lin(p, -d / 2, 0, d / 2, 0, [0, col(tone(c, 0.42))], [0.3, col(c)], [0.8, col(mix(c, [240, 186, 52], 0.55))], [1, '#d99a2e']));
        p.save();
        p.clip();
        // Fibres fan out from the core, with juice between them
        for (let i = 0; i < 44; i++) {
          const f = (o.rnd() - 0.5) * 2, t0 = o.rnd() * 0.8 - 0.46, t1 = t0 + 0.08 + o.rnd() * 0.25;
          const yy = (t) => f * lerp(a, b, t + 0.5);
          line(p, w * (0.018 + o.rnd() * 0.03), i % 2 ? 'rgba(255,252,220,0.55)' : 'rgba(204,138,22,0.34)', t0 * d, yy(t0), t1 * d, yy(t1));
        }
        for (let i = 0; i < 3; i++) dot(p, d * (0.1 + o.rnd() * 0.3), (o.rnd() - 0.5) * w * 0.7, w * 0.12, w * 0.05, 0, [206, 140, 30], 0.4);
        shape(1);
        p.lineWidth = w * 0.1;
        p.strokeStyle = 'rgba(255,246,190,0.45)';
        p.stroke();
        p.restore();
      }, 0.12, 0.3, 0.5);
      for (let i = 0; i < 3; i++) {
        const k = (o.rnd() - 0.5) * d * 0.6;
        gloss(g, x + k * Math.cos(rot) - w * 0.08, y + k * Math.sin(rot) - w * 0.14, w * (0.12 + o.rnd() * 0.16), w * 0.08, rot, 0.9);
      }
    });
  });
});

tray('nasi_impit', (ctx, s, o) => {
  hd(ctx, s, (g) => {
    const w = s * 0.18, t = s * 0.045;
    [[-0.22, -0.17, 0.1], [0.0, -0.215, -0.12], [0.215, -0.14, 0.2], [-0.235, 0.06, -0.16], [0.225, 0.095, -0.08], [-0.1, 0.225, 0.14], [0.12, 0.235, 0.3], [-0.01, 0.01, 0.42]].forEach(([x, y, rot]) => {
      piece(g, x * s, y * s, w * 1.5, 0, (p) => {
        const face = (dx, dy, c, r = w * 0.13) => {
          p.save();
          p.translate(dx, dy);
          p.rotate(rot);
          roundRect(p, -w / 2, -w / 2, w, w, r);
          fill(p, c);
          p.restore();
        };
        // Extruded side towards the bottom-right, then the top
        for (let k = 10; k > 0; k--) face((k / 10) * t * 0.6, (k / 10) * t, tone([202, 197, 180], -0.16 * (k / 10)));
        face(0, 0, [240, 238, 227]);
        p.rotate(rot);
        p.save();
        p.clip();
        // Pressed grains, all but merged
        scatter(130, o.rnd, w * 0.7, w * 0.7, (gx, gy, gr) => {
          dot(p, gx + w * 0.012, gy + w * 0.018, w * 0.088, w * 0.036, gr, [150, 138, 104], 0.27);
          dot(p, gx, gy, w * 0.084, w * 0.032, gr, vary([249, 246, 233], o.rnd, 0.03), 0.8);
        });
        p.restore();
        for (let k = 0; k < 9; k++) shade(p, (o.rnd() - 0.5) * w * 0.8, (o.rnd() - 0.5) * w * 0.8, w * 0.03, w * 0.022, 0.4);
        roundRect(p, -w / 2 + w * 0.03, -w / 2 + w * 0.03, w * 0.94, w * 0.94, w * 0.11);
        p.lineWidth = w * 0.05;
        p.strokeStyle = lin(p, -w / 2, -w / 2, w / 2, w / 2, [0, 'rgba(255,255,255,0.8)'], [0.5, 'rgba(255,255,255,0)'], [1, 'rgba(120,110,85,0.25)']);
        p.stroke();
      }, 0.06, 0.08, 0.45);
    });
  });
});

tray('papadom', (ctx, s, o) => {
  hd(ctx, s, (g) => {
    const r = s * 0.29;
    [[0.085, 0.075], [-0.085, 0.045], [0.05, -0.075], [-0.025, -0.02]].forEach(([x, y], i) => {
      const c = vary([228, 204, 138], o.rnd, 0.05);
      g.save();
      g.translate(x * s, y * s);
      hd(g, r * 2, (p) => {
        blobPath(p, 0, 0, r, r * 0.97, o.rnd, 0.018, 20);
        fill(p, rad(p, -r * 0.2, -r * 0.2, 0, 0, 0, r, [0, col(tone(c, 0.12))], [0.8, col(c)], [1, col(tone(c, -0.12))]));
        p.save();
        p.clip();
        p.lineWidth = r * 0.035;
        p.strokeStyle = 'rgba(255,244,200,0.55)';
        p.stroke();
        texture(p, -r, -r, r * 2, r * 2, noiseTex(256, 47, 64, 64, 1.3), 0.28, 'soft-light');
        texture(p, -r, -r, r * 2, r * 2, noiseTex(256, 48, 5, 5, 1.6), 0.28, 'soft-light');
        // Slow warps in the dried sheet
        for (let k = 0; k < 5; k++) {
          const a = o.rnd() * TAU, q = r * (0.3 + o.rnd() * 0.4), wx = Math.cos(a) * q, wy = Math.sin(a) * q;
          dot(p, wx + r * 0.05, wy + r * 0.06, r * 0.34, r * 0.34, 0, rad(p, wx + r * 0.05, wy + r * 0.06, 0, wx + r * 0.05, wy + r * 0.06, r * 0.34, [0, 'rgba(150,104,34,0.24)'], [1, 'rgba(150,104,34,0)']));
          gloss(p, wx - r * 0.1, wy - r * 0.1, r * 0.3, r * 0.12, a, 0.24);
        }
        // Lentil flour dust and cracked black pepper, cumin
        scatter(330, o.rnd, r, r, (a, b) => dot(p, a, b, r * 0.007, r * 0.007, 0, o.rnd() > 0.5 ? [250, 236, 190] : [178, 142, 76], 0.5));
        scatter(66, o.rnd, r * 0.96, r * 0.96, (a, b, rot) => {
          const k = o.rnd();
          dot(p, a, b, r * (0.01 + k * 0.02), r * (0.008 + k * 0.006), rot, k > 0.6 ? [84, 62, 34] : [48, 38, 28], 0.85);
        });
        p.restore();
      }, { blur: 0.03, dx: 0.014, dy: 0.02, a: i ? 0.45 : 0 }, 1.2);
      g.restore();
    });
  });
});
