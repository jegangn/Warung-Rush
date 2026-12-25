// Tray ingredients, P to U: raw food as it sits in a steel tray or lands in the pan. No container drawn.
import { register } from '../registry.js';
import { TAU, makeCanvas, rng, col, mix, tone, vary, lerp, blobPath, ellipse, gloss, shade, dome, layer, scatter, noiseTex, texture, strand, rad, lin } from '../paint.js';

const tray = (id, fn) => register(id, fn, { group: 'tray' });
const SOFT = { blur: 0.035, dx: 0.012, dy: 0.018, a: 0.42 };

// ---------- helpers ----------
const fill = (g, c, a = 1) => {
  g.fillStyle = Array.isArray(c) ? col(c, a) : c;
  g.fill();
};

// Lights whatever is on this layer from its own outline: lit top-left edge, dark bottom-right edge.
// Works in canvas space, so a rotated piece still gets its light from the top-left.
function puff(g, depth, light = 0.5, dark = 0.5, dc = [0, 0, 0], lc = [255, 255, 255]) {
  const { width: w, height: h } = g.canvas;
  const hole = makeCanvas(w, h);
  const q = hole.getContext('2d');
  q.fillRect(0, 0, w, h);
  q.globalCompositeOperation = 'destination-out';
  q.drawImage(g.canvas, 0, 0);
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.shadowBlur = depth * 2.4;
  // The hole itself is drawn off-canvas; only its shadow lands on the food.
  for (const [k, c, a] of [[-1, dc, dark], [1, lc, light]]) {
    g.shadowColor = col(c, a);
    g.shadowOffsetX = w * 2 + depth * k;
    g.shadowOffsetY = depth * k;
    g.drawImage(hole, -w * 2, 0);
  }
  g.restore();
}

// One piece of food with its own volume and contact shadow. draw() works in the piece's rotated frame.
function bit(ctx, x, y, rot, size, draw, { depth = 0.05, light = 0.45, dark = 0.45, sh = 0.45 } = {}) {
  ctx.save();
  ctx.translate(x, y);
  layer(ctx, size, (g) => {
    g.save();
    g.rotate(rot);
    draw(g);
    g.restore();
    puff(g, size * depth, light, dark);
  }, { blur: 0.06, dx: 0.025, dy: 0.04, a: sh }, 1.5);
  ctx.restore();
}

// Closed shape of changing width along a centre line. at(t) => [x, y], w(t) = half width, t 0..1.
function ribbon(g, at, w, n = 28) {
  const L = [], R = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, [x, y] = at(t);
    const a = at(Math.max(0, t - 0.01)), b = at(Math.min(1, t + 0.01));
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, k = w(t);
    L.push([x - (dy / d) * k, y + (dx / d) * k]);
    R.push([x + (dy / d) * k, y - (dx / d) * k]);
  }
  g.beginPath();
  L.concat(R.reverse()).forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
  g.closePath();
}

// Soft-edged curved reflection that tapers at both ends.
function glint(g, r, a0, a1, w, a = 0.6, c = [255, 255, 255]) {
  g.save();
  g.shadowColor = col(c, a);
  g.shadowBlur = w * 1.4;
  ribbon(g, (t) => [Math.cos(lerp(a0, a1, t)) * r, Math.sin(lerp(a0, a1, t)) * r * 0.93], (t) => w * Math.sin(Math.PI * t) ** 0.8);
  fill(g, c, a);
  g.restore();
}

const dot = (g, x, y, r, c, a = 1) => {
  ellipse(g, x, y, r, r);
  fill(g, c, a);
};

function bubble(g, x, y, r, c, a = 0.5) {
  ellipse(g, x, y, r, r);
  g.fillStyle = col(tone(c, 0.25), a * 0.5);
  g.fill();
  g.lineWidth = Math.max(0.5, r * 0.28);
  g.strokeStyle = col(tone(c, -0.35), a);
  g.stroke();
  gloss(g, x - r * 0.35, y - r * 0.35, r * 0.6, r * 0.5, 0, 0.95);
}

// A pool of liquid. stops: [t, colour, alpha] from the centre out. thick: height of the rounded edge.
// inside(g, R, edge) paints under the surface, top(g, R, edge) on it. shine: strength of the reflection.
function pool(ctx, s, o, p) {
  const R = s * (p.r || 0.385);
  const seed = o.rnd() * 1e9;
  const edge = (g, k = 1) => blobPath(g, 0, 0, R * k, R * 0.93 * k, rng(seed), p.wob ?? 0.055, 12, 0.3);
  layer(ctx, s, (g) => {
    edge(g);
    g.fillStyle = rad(g, R * 0.05, R * 0.05, 0, 0, 0, R * 1.02, ...p.stops.map(([t, c, a = 1]) => [t, col(c, a)]));
    g.fill();
    g.save();
    g.clip();
    p.inside?.(g, R, edge);
    if (p.glow) {
      // Light that has passed through the liquid gathers on the far side.
      g.fillStyle = rad(g, R * 0.5, R * 0.52, 0, R * 0.5, R * 0.52, R * 0.75, [0, col(p.glow, 0.6)], [1, col(p.glow, 0)]);
      g.fillRect(-R * 1.2, -R * 1.2, R * 2.4, R * 2.4);
    }
    g.restore();
    puff(g, R * (p.thick ?? 0.04), p.light ?? 0.4, p.dark ?? 0.35, p.dc);
    p.top?.(g, R, edge);
    const a = p.shine ?? 0.6;
    const q = rng(seed + 1), a0 = Math.PI * (1.0 + q() * 0.14), a1 = a0 + Math.PI * (0.22 + q() * 0.22), r = R * (0.7 + q() * 0.1);
    glint(g, r, a0, a1, R * (0.025 + q() * 0.018), a);
    glint(g, r * 0.9, a0 + 0.12, a0 + 0.5 + q() * 0.4, R * 0.012, a * 0.6);
    glint(g, r * 1.02, a1 + 0.1, a1 + 0.2 + q() * 0.3, R * 0.018, a * 0.75);
    glint(g, R * 0.84, Math.PI * 0.14, Math.PI * (0.26 + q() * 0.14), R * 0.013, a * 0.45);
  }, p.shadow || SOFT);
}

// Chilli seeds, pulp and skin suspended in a sauce.
const flecks = (g, o, R, n, size, colours) => scatter(n, o.rnd, R * 0.95, R * 0.88, (x, y, rot) => {
  const r = R * size * (0.5 + o.rnd());
  ellipse(g, x + r * 0.3, y + r * 0.4, r, r * 0.6, rot);
  fill(g, [0, 0, 0], 0.25);
  ellipse(g, x, y, r, r * 0.6, rot);
  const c = colours[(o.rnd() * colours.length) | 0];
  fill(g, vary(c, o.rnd, 0.1), 0.85);
});

// ---------- liquids and pastes ----------
tray('santan', (ctx, s, o) => pool(ctx, s, o, {
  stops: [[0, [240, 236, 224]], [0.7, [247, 244, 234]], [0.93, [252, 250, 243]], [1, [238, 234, 221]]],
  thick: 0.05, light: 0.7, dark: 0.32, dc: [96, 84, 58], shine: 0.95,
  inside(g, R) {
    // Slow cream swirls where the fat has separated a little
    for (let i = 0; i < 7; i++) {
      const r = R * (0.2 + i * 0.1), a = o.rnd() * TAU;
      glint(g, r, a, a + 1.2 + o.rnd() * 1.6, R * 0.022, 0.4, i % 2 ? [255, 255, 252] : [214, 207, 186]);
    }
  },
  top(g, R) {
    for (let i = 0; i < 16; i++) {
      const a = 0.5 + o.rnd() * 1.3, r = R * (0.8 + o.rnd() * 0.1);
      bubble(g, Math.cos(a) * r, Math.sin(a) * r * 0.93, R * (0.012 + o.rnd() * 0.022), [226, 220, 202], 0.55);
    }
  },
}));

tray('susu_cair', (ctx, s, o) => pool(ctx, s, o, {
  wob: 0.13, r: 0.375,
  stops: [[0, [243, 228, 196]], [0.75, [246, 233, 204]], [0.93, [248, 238, 214], 0.93], [1, [240, 230, 208], 0.62]],
  thick: 0.02, light: 0.6, dark: 0.3, dc: [110, 84, 44], shine: 0.9,
  shadow: { blur: 0.02, dx: 0.006, dy: 0.009, a: 0.35 },
  top(g, R) {
    // Thin liquid: ripples and stray drops
    for (let i = 0; i < 3; i++) {
      const r = R * (0.2 + i * 0.2), a = o.rnd() * TAU;
      glint(g, r, a, a + 2.6, R * 0.02, 0.16, [196, 168, 118]);
      glint(g, r - R * 0.034, a + 0.2, a + 2.3, R * 0.02, 0.3);
    }
    [[0.86, -0.78, 0.055], [0.98, -0.6, 0.03], [-0.86, 0.8, 0.045]].forEach(([x, y, r]) => {
      blobPath(g, x * R, y * R, r * R * 1.2, r * R, o.rnd, 0.08, 8);
      fill(g, [246, 234, 208], 0.92);
      gloss(g, (x - 0.015) * R, (y - 0.015) * R, r * R * 0.5, r * R * 0.3, -0.6, 0.95);
    });
  },
}));

tray('susu_pekat', (ctx, s, o) => pool(ctx, s, o, {
  wob: 0.045, r: 0.365,
  stops: [[0, [243, 220, 158]], [0.6, [245, 224, 166]], [0.9, [249, 232, 184]], [1, [232, 205, 140]]],
  thick: 0.1, light: 0.75, dark: 0.45, dc: [128, 84, 22], shine: 1,
  shadow: { blur: 0.045, dx: 0.02, dy: 0.028, a: 0.48 },
  top(g, R) {
    // The poured ribbon folds back and forth on itself before it sinks in.
    const n = 6;
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1), y0 = lerp(-0.36, 0.3, k) * R, dir = i % 2 ? -1 : 1, x0 = -dir * lerp(0.46, 0.2, k) * R, x1 = dir * lerp(0.43, 0.14, k) * R;
      layer(g, R * 1.6, (q) => {
        q.lineCap = 'round';
        q.strokeStyle = col([247, 227, 174]);
        q.lineWidth = R * lerp(0.13, 0.19, k);
        q.beginPath();
        q.moveTo(x0, y0);
        q.bezierCurveTo(x0 * 0.4, y0 + R * 0.1, x1 * 0.5, y0 + R * 0.12, x1, y0 + R * 0.13);
        q.stroke();
        puff(q, R * 0.028, 0.85, 0.3, [140, 92, 24]);
      }, { blur: 0.025, dx: 0.006, dy: 0.014, a: 0.2 });
    }
    for (let i = 0; i < 6; i++) gloss(g, (o.rnd() - 0.55) * R * 0.6, (o.rnd() - 0.6) * R * 0.7, R * 0.075, R * 0.025, -0.15, 0.95);
  },
}));

tray('sirap', (ctx, s, o) => pool(ctx, s, o, {
  stops: [[0, [128, 6, 34], 0.97], [0.5, [152, 8, 38], 0.94], [0.8, [186, 18, 52], 0.84], [0.94, [208, 40, 72], 0.68], [1, [224, 84, 108], 0.5]],
  thick: 0.035, light: 0.55, dark: 0.4, dc: [70, 0, 18], glow: [246, 74, 106], shine: 0.85,
  top(g, R) {
    for (let i = 0; i < 9; i++) {
      const a = o.rnd() * TAU, r = R * (0.62 + o.rnd() * 0.28);
      bubble(g, Math.cos(a) * r, Math.sin(a) * r * 0.93, R * (0.01 + o.rnd() * 0.018), [212, 50, 84], 0.6);
    }
  },
}));

tray('teh_pekat', (ctx, s, o) => pool(ctx, s, o, {
  stops: [[0, [46, 14, 5], 0.98], [0.5, [78, 26, 8], 0.97], [0.82, [132, 54, 16], 0.93], [0.94, [182, 86, 24], 0.8], [1, [204, 118, 44], 0.55]],
  thick: 0.025, light: 0.4, dark: 0.35, dc: [40, 10, 0], glow: [206, 100, 30], shine: 0.7,
  inside(g, R) {
    // Tea dust settled on the bottom
    scatter(70, o.rnd, R * 0.6, R * 0.55, (x, y, rot) => {
      ellipse(g, x, y, R * (0.006 + o.rnd() * 0.012), R * 0.006, rot);
      fill(g, [22, 6, 2], 0.5);
    });
  },
  top(g, R) {
    for (let i = 0; i < 34; i++) {
      const a = o.rnd() < 0.7 ? 2.2 + o.rnd() * 0.9 : o.rnd() * TAU, r = R * (0.84 + o.rnd() * 0.1);
      bubble(g, Math.cos(a) * r, Math.sin(a) * r * 0.93, R * (0.01 + o.rnd() * 0.024), [196, 122, 62], 0.6);
    }
  },
}));

tray('sos_cili', (ctx, s, o) => pool(ctx, s, o, {
  wob: 0.085, r: 0.37,
  stops: [[0, [196, 44, 18]], [0.7, [208, 52, 20]], [0.94, [220, 72, 28]], [1, [190, 48, 18]]],
  thick: 0.075, light: 0.5, dark: 0.5, dc: [84, 8, 0], shine: 0.9,
  inside(g, R) {
    texture(g, -R * 1.1, -R * 1.1, R * 2.2, R * 2.2, noiseTex(256, 71, 48, 48, 1.4), 0.2, 'soft-light');
    flecks(g, o, R, 50, 0.013, [[226, 110, 50], [150, 22, 8], [238, 176, 92]]);
  },
  top(g, R) {
    // Thick sauce keeps the fold it was poured with
    const turn = (t) => lerp(0.9, 7.4, t), rr = (t) => R * lerp(0.6, 0.1, t);
    for (const [d, c, a, w] of [[0.05, [120, 16, 2], 0.3, 0.05], [-0.015, [228, 80, 34], 0.55, 0.055], [-0.045, [255, 170, 130], 0.35, 0.012]]) {
      g.save();
      g.translate(R * d, R * d);
      g.shadowColor = col(c, a);
      g.shadowBlur = R * 0.09;
      ribbon(g, (t) => [Math.cos(turn(t)) * rr(t), Math.sin(turn(t)) * rr(t) * 0.86], (t) => R * w * Math.sin(Math.PI * Math.min(1, t * 1.1 + 0.02)) ** 0.5, 90);
      fill(g, c, a);
      g.restore();
    }
    gloss(g, -R * 0.06, -R * 0.1, R * 0.11, R * 0.04, -0.5, 0.85);
  },
}));

tray('sos_mee', (ctx, s, o) => pool(ctx, s, o, {
  wob: 0.09, r: 0.38,
  stops: [[0, [74, 18, 9]], [0.7, [92, 25, 12]], [0.88, [122, 38, 14]], [0.93, [176, 72, 18], 0.95], [1, [204, 104, 26], 0.8]],
  thick: 0.045, light: 0.35, dark: 0.45, shine: 0.6,
  inside(g, R) {
    texture(g, -R * 1.1, -R * 1.1, R * 2.2, R * 2.2, noiseTex(256, 72, 40, 40, 1.6), 0.4, 'soft-light');
    flecks(g, o, R * 0.92, 130, 0.02, [[134, 34, 16], [48, 10, 5], [160, 52, 20], [38, 8, 4]]);
    flecks(g, o, R * 0.88, 34, 0.019, [[232, 190, 116], [218, 164, 88]]);
    // Chilli skins
    scatter(14, o.rnd, R * 0.75, R * 0.7, (x, y, rot) => {
      blobPath(g, x, y, R * 0.045, R * 0.024, o.rnd, 0.35, 7, rot);
      fill(g, vary([172, 36, 18], o.rnd, 0.15), 0.9);
    });
  },
  top(g, R) {
    // Oil beads gather near the rim
    scatter(30, o.rnd, R * 0.9, R * 0.84, (x, y, _r, _i, e) => {
      if (e < 0.55) return;
      const r = R * (0.012 + o.rnd() * 0.034);
      ellipse(g, x, y, r * 1.1, r);
      g.fillStyle = rad(g, x + r * 0.3, y + r * 0.3, 0, x, y, r * 1.1, [0, 'rgba(242,142,44,0.85)'], [1, 'rgba(150,50,10,0.8)']);
      g.fill();
      gloss(g, x - r * 0.35, y - r * 0.35, r * 0.5, r * 0.35, -0.6, 0.95);
    }, 0.4);
  },
}));

// Ring cut from a bird chilli.
function chilliRing(g, x, y, r, c, rot, squash) {
  const e = 1 - squash;
  ellipse(g, x + r * 0.2, y + r * 0.3, r, r * e, rot);
  fill(g, [0, 0, 0], 0.4);
  ellipse(g, x, y, r, r * e, rot);
  fill(g, c);
  ellipse(g, x, y, r * 0.66, r * 0.66 * e, rot);
  fill(g, mix(c, [60, 20, 8], 0.65));
  for (let i = 0; i < 3; i++) dot(g, x + Math.cos(i * 2.1 + rot) * r * 0.32, y + Math.sin(i * 2.1 + rot) * r * 0.32 * e, r * 0.17, [240, 216, 152]);
  gloss(g, x - r * 0.5, y - r * 0.55 * e, r * 0.38, r * 0.2, -0.6, 0.85);
}

tray('sambal_kicap', (ctx, s, o) => pool(ctx, s, o, {
  stops: [[0, [26, 10, 5]], [0.7, [40, 15, 7]], [0.91, [78, 32, 12], 0.97], [1, [138, 72, 28], 0.78]],
  thick: 0.03, light: 0.35, dark: 0.35, shine: 0.6,
  inside(g, R) {
    flecks(g, o, R * 0.9, 70, 0.02, [[120, 30, 14], [70, 60, 20], [92, 46, 20]]);
  },
  top(g, R) {
    scatter(66, o.rnd, R * 0.76, R * 0.7, (x, y, rot, i) => {
      const r = R * (0.05 + o.rnd() * 0.028);
      const c = vary(i % 3 === 0 ? [92, 130, 38] : [188, 30, 20], o.rnd, 0.14);
      if (i % 4 === 1) {
        // Garlic
        blobPath(g, x + r * 0.15, y + r * 0.2, r * 0.7, r * 0.5, o.rnd, 0.25, 6, rot);
        fill(g, [0, 0, 0], 0.4);
        blobPath(g, x, y, r * 0.7, r * 0.5, o.rnd, 0.25, 6, rot);
        fill(g, vary([226, 200, 146], o.rnd, 0.1));
        gloss(g, x - r * 0.2, y - r * 0.2, r * 0.3, r * 0.15, -0.6, 0.7);
      } else if (i % 4 === 2) dot(g, x, y, r * 0.22, [234, 206, 140]);
      else if (i % 4 === 3) {
        // Pounded skin
        blobPath(g, x, y, r * 1.2, r * 0.42, o.rnd, 0.3, 8, rot);
        fill(g, tone(c, -0.08));
        gloss(g, x - r * 0.2, y - r * 0.2, r * 0.5, r * 0.14, rot, 0.6);
      } else chilliRing(g, x, y, r, c, rot, o.rnd() * 0.45);
    }, 0.6);
  },
}));

tray('tepung_goreng', (ctx, s, o) => pool(ctx, s, o, {
  wob: 0.1, r: 0.38,
  stops: [[0, [231, 213, 170]], [0.7, [236, 220, 180]], [0.95, [242, 229, 194]], [1, [220, 200, 154]]],
  thick: 0.06, light: 0.6, dark: 0.4, dc: [108, 80, 30], shine: 0.5,
  inside(g, R) {
    texture(g, -R * 1.1, -R * 1.1, R * 2.2, R * 2.2, noiseTex(256, 73, 5, 5, 1.3), 0.16, 'soft-light');
    // Broad folds left by the whisk
    for (let i = 0; i < 4; i++) {
      const r = R * (0.24 + i * 0.16), a = o.rnd() * TAU, b = a + 1.6 + o.rnd() * 1.2;
      glint(g, r + R * 0.035, a, b, R * 0.03, 0.3, [184, 154, 96]);
      glint(g, r - R * 0.02, a, b, R * 0.03, 0.5, [253, 246, 224]);
    }
  },
  top(g, R) {
    // Flour lumps and air bubbles
    scatter(20, o.rnd, R * 0.78, R * 0.72, (x, y, rot) => {
      const r = R * (0.02 + o.rnd() * 0.035);
      shade(g, x + r * 0.4, y + r * 0.5, r * 1.5, r * 1.3, 0.3);
      blobPath(g, x, y, r, r * 0.8, o.rnd, 0.2, 7, rot);
      g.fillStyle = rad(g, x - r * 0.4, y - r * 0.4, 0, x, y, r * 1.1, [0, 'rgb(254,248,230)'], [1, 'rgb(226,206,160)']);
      g.fill();
    });
    scatter(46, o.rnd, R * 0.88, R * 0.82, (x, y) => bubble(g, x, y, R * (0.009 + o.rnd() ** 2 * 0.032), [222, 202, 156], 0.6), 0.4);
  },
}));

tray('rempah', (ctx, s, o) => {
  layer(ctx, s, (g) => {
    const R = s * 0.36, base = [206, 142, 30];
    const seed = o.rnd() * 1e9;
    blobPath(g, 0, 0, R * 1.02, R * 0.94, rng(seed), 0.09, 13);
    fill(g, [204, 128, 16], 0.85);
    blobPath(g, 0, 0, R * 0.98, R * 0.9, rng(seed), 0.09, 13);
    fill(g, tone(base, -0.3));
    // Coarse pounded paste: lit crumbs over a damp base
    scatter(1500, o.rnd, R * 0.98, R * 0.9, (x, y, rot, _i, e) => {
      const r = R * (0.01 + o.rnd() ** 2 * 0.034);
      ellipse(g, x + r * 0.45, y + r * 0.55, r, r * 0.8, rot);
      fill(g, tone(base, -0.6), 0.32);
      ellipse(g, x, y, r, r * 0.75, rot);
      fill(g, vary(mix(base, o.rnd() > 0.6 ? [176, 98, 24] : [224, 170, 52], o.rnd() * 0.8), o.rnd, 0.08 + e * 0.04), 0.8);
    }, 0.55);
    // Smears of smooth ground paste between the coarse bits
    scatter(60, o.rnd, R * 0.86, R * 0.78, (x, y, rot) => {
      blobPath(g, x, y, R * (0.06 + o.rnd() * 0.08), R * (0.03 + o.rnd() * 0.05), o.rnd, 0.3, 9, rot);
      fill(g, vary([216, 156, 36], o.rnd, 0.1), 0.6);
    });
    // Clumps: soft lit rises and dark hollows
    scatter(34, o.rnd, R * 0.8, R * 0.72, (x, y) => {
      const r = R * (0.1 + o.rnd() * 0.1);
      shade(g, x + r * 0.6, y + r * 0.7, r, r * 0.8, 0.3);
      g.fillStyle = rad(g, x, y, 0, x, y, r, [0, 'rgba(240,186,84,0.4)'], [1, 'rgba(240,186,84,0)']);
      g.fillRect(x - r, y - r, r * 2, r * 2);
    });
    // Serai fibres, coriander husk, chilli
    scatter(34, o.rnd, R * 0.82, R * 0.76, (x, y, rot) => {
      const l = R * (0.1 + o.rnd() * 0.14);
      strand(g, x, y, x + Math.cos(rot) * l, y + Math.sin(rot) * l, (o.rnd() - 0.5) * 0.7, R * 0.011, vary([224, 204, 134], o.rnd, 0.12), 0.3);
    });
    scatter(46, o.rnd, R * 0.88, R * 0.8, (x, y, rot, i) => {
      const r = R * (0.022 + o.rnd() * 0.026);
      blobPath(g, x, y, r * 1.3, r * 0.7, o.rnd, 0.3, 6, rot);
      fill(g, vary(i % 4 ? [168, 32, 16] : [82, 50, 22], o.rnd, 0.12), 0.95);
      if (i % 4) gloss(g, x - r * 0.3, y - r * 0.3, r * 0.5, r * 0.25, rot, 0.5);
    });
    dome(g, 0, 0, R * 1.02, 0.2, 0.36);
    puff(g, R * 0.05, 0.25, 0.4, [50, 20, 0]);
    for (let i = 0; i < 34; i++) gloss(g, (o.rnd() - 0.56) * R * 1.4, (o.rnd() - 0.56) * R * 1.3, R * (0.03 + o.rnd() * 0.04), R * 0.02, -0.6 + o.rnd(), 0.75);
  }, SOFT);
});

// ---------- eggs ----------
// Raw or barely set yolk: a tight glossy dome.
function yolk(g, x, y, r, o) {
  g.save();
  g.translate(x, y);
  layer(g, r * 2, (q) => {
    blobPath(q, 0, 0, r, r * 0.97, o.rnd, 0.015, 16);
    q.fillStyle = rad(q, -r * 0.25, -r * 0.3, r * 0.05, 0, 0, r * 1.05, [0, 'rgb(252,186,48)'], [0.55, 'rgb(244,158,24)'], [0.88, 'rgb(222,120,12)'], [1, 'rgb(192,92,8)']);
    q.fill();
    puff(q, r * 0.12, 0.25, 0.3, [120, 40, 0]);
    // Light comes through the far side
    gloss(q, r * 0.38, r * 0.42, r * 0.42, r * 0.24, -0.75, 0.24);
  }, { blur: 0.08, dx: 0.03, dy: 0.045, a: 0.35 });
  glint(g, r * 0.62, Math.PI * 1.1, Math.PI * 1.45, r * 0.075, 0.9);
  gloss(g, -r * 0.05, -r * 0.62, r * 0.07, r * 0.05, 0, 0.9);
  g.restore();
}

tray('telur', (ctx, s, o) => {
  layer(ctx, s, (g) => {
    const R = s * 0.4;
    // Thin white: nearly clear, seen mostly by its edge
    blobPath(g, 0, 0, R, R * 0.9, o.rnd, 0.1, 10);
    g.fillStyle = rad(g, 0, 0, R * 0.2, 0, 0, R, [0, 'rgba(240,232,196,0.62)'], [0.8, 'rgba(236,232,208,0.4)'], [1, 'rgba(246,244,230,0.66)']);
    g.fill();
    puff(g, R * 0.035, 0.95, 0.4, [70, 66, 40]);
    // Thick white: a cloudier raised ring around the yolk
    g.save();
    g.translate(-R * 0.05, -R * 0.02);
    layer(g, R * 1.5, (q) => {
      blobPath(q, 0, 0, R * 0.7, R * 0.62, o.rnd, 0.045, 9);
      q.fillStyle = rad(q, 0, 0, R * 0.3, 0, 0, R * 0.7, [0, 'rgba(246,236,196,0.72)'], [1, 'rgba(248,244,222,0.42)']);
      q.fill();
      puff(q, R * 0.05, 0.85, 0.32, [90, 80, 40]);
    }, { blur: 0.03, dx: 0.01, dy: 0.015, a: 0.25 });
    g.restore();
    // Chalaza: twisted white cord beside the yolk
    for (let i = 0; i < 9; i++) gloss(g, R * (0.24 + i * 0.026), R * (0.2 + i * 0.012 + (i % 2) * 0.022), R * 0.06, R * 0.03, i % 2 ? 0.7 : -0.3, 0.6);
    yolk(g, -R * 0.07, -R * 0.04, R * 0.34, o);
    glint(g, R * 0.8, Math.PI * 1.08, Math.PI * 1.36, R * 0.032, 0.9);
    glint(g, R * 0.56, Math.PI * 1.5, Math.PI * 1.78, R * 0.022, 0.8);
    glint(g, R * 0.82, Math.PI * 0.2, Math.PI * 0.42, R * 0.018, 0.75);
    [[0.6, -0.42], [0.68, -0.3], [-0.5, 0.58], [-0.42, 0.63], [0.2, 0.7]].forEach(([x, y]) => bubble(g, x * R, y * R, R * (0.014 + o.rnd() * 0.018), [214, 210, 186], 0.6));
  }, { blur: 0.02, dx: 0.008, dy: 0.012, a: 0.45 });
});

tray('telur_mata', (ctx, s, o) => {
  layer(ctx, s, (g) => {
    const R = s * 0.4, seed = o.rnd() * 1e9;
    const edge = (k, w = 0.11) => blobPath(g, 0, 0, R * k, R * 0.92 * k, rng(seed), w, 17);
    // Crisp brown lace: rim first, then the white set over it
    edge(1);
    fill(g, [168, 98, 34]);
    g.save();
    g.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 520; i++) {
      const a = o.rnd() * TAU, r = R * (0.84 + o.rnd() * 0.24), q = R * (0.01 + o.rnd() * 0.024);
      blobPath(g, Math.cos(a) * r, Math.sin(a) * r * 0.92, q, q * 0.8, o.rnd, 0.3, 7);
      fill(g, vary(mix([214, 148, 62], [98, 46, 12], o.rnd()), o.rnd, 0.1), 0.85);
    }
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 150; i++) {
      const a = o.rnd() * TAU, r = R * (0.96 + o.rnd() * 0.14), q = R * (0.008 + o.rnd() * 0.022);
      dot(g, Math.cos(a) * r, Math.sin(a) * r * 0.92, q, [0, 0, 0]);
    }
    g.restore();
    edge(0.93);
    g.save();
    g.clip();
    g.fillStyle = rad(g, -R * 0.1, -R * 0.1, R * 0.1, 0, 0, R * 0.98, [0, 'rgb(253,251,243)'], [0.72, 'rgb(250,246,232)'], [0.86, 'rgb(240,218,166)'], [0.95, 'rgb(208,148,66)'], [1, 'rgb(160,92,30)']);
    g.fillRect(-R, -R, R * 2, R * 2);
    // Blistered white: low bumps, each with a lit and a shaded side
    scatter(70, o.rnd, R * 0.86, R * 0.8, (x, y, rot, _i, e) => {
      if (e < 0.42) return;
      const r = R * (0.03 + o.rnd() * 0.055);
      blobPath(g, x + r * 0.2, y + r * 0.25, r, r * 0.8, o.rnd, 0.2, 8, rot);
      fill(g, [150, 112, 56], 0.2);
      blobPath(g, x, y, r * 0.92, r * 0.72, o.rnd, 0.2, 8, rot);
      fill(g, e > 0.84 ? [232, 192, 122] : [255, 253, 246], 0.65);
    }, 0.4);
    // Oil holes at the edge
    for (let i = 0; i < 60; i++) {
      const a = o.rnd() * TAU, r = R * (0.8 + o.rnd() * 0.13), q = R * (0.008 + o.rnd() * 0.02);
      dot(g, Math.cos(a) * r, Math.sin(a) * r * 0.92, q, [116, 58, 16], 0.65);
      dot(g, Math.cos(a) * r + q * 0.4, Math.sin(a) * r * 0.92 + q * 0.4, q * 0.6, [226, 166, 82], 0.7);
    }
    g.restore();
    puff(g, R * 0.03, 0.35, 0.45, [60, 24, 0]);
    // Raised thick white under the yolk
    shade(g, R * 0.06, R * 0.07, R * 0.56, R * 0.52, 0.14);
    blobPath(g, -R * 0.02, -R * 0.03, R * 0.5, R * 0.47, o.rnd, 0.07, 12);
    g.fillStyle = rad(g, -R * 0.15, -R * 0.18, 0, 0, 0, R * 0.52, [0, 'rgba(255,255,255,1)'], [0.8, 'rgba(253,251,243,0.9)'], [1, 'rgba(248,243,226,0.1)']);
    g.fill();
    yolk(g, -R * 0.03, -R * 0.03, R * 0.33, o);
    for (let i = 0; i < 12; i++) {
      const a = o.rnd() * TAU, r = R * (0.52 + o.rnd() * 0.24);
      gloss(g, Math.cos(a) * r, Math.sin(a) * r, R * 0.05, R * 0.02, -0.6, 0.85);
    }
  }, { blur: 0.03, dx: 0.012, dy: 0.018, a: 0.45 });
});

// ---------- bread ----------
// Crumb pores for a cut bread face. Clip first.
const crumb = (g, o, rx, ry, n, size, dark, light) => scatter(n, o.rnd, rx, ry, (x, y, rot) => {
  const r = size * (0.35 + o.rnd() ** 2 * 1.3);
  ellipse(g, x, y, r, r * 0.65, rot);
  fill(g, dark, 0.2 + o.rnd() * 0.25);
  ellipse(g, x + r * 0.35, y + r * 0.45, r * 0.8, r * 0.4, rot);
  fill(g, light, 0.4);
}, 0.5);

tray('roti_burger', (ctx, s, o) => {
  [[0.205, -0.03, 0.3], [-0.205, 0.03, -0.2]].forEach(([x, y, rot]) => {
    const r = s * 0.205;
    bit(ctx, x * s, y * s, rot, r * 2, (g) => {
      const ca = Math.cos(rot), sa = Math.sin(rot), h = r * 0.075;
      for (let i = 5; i >= 0; i--) {
        ellipse(g, (ca + sa) * h * i / 5, (ca - sa) * h * i / 5, r, r * 0.97);
        fill(g, mix([190, 112, 40], [112, 54, 16], i / 5));
      }
      blobPath(g, 0, 0, r, r * 0.97, o.rnd, 0.01, 16);
      g.fillStyle = rad(g, 0, 0, r * 0.8, 0, 0, r, [0, 'rgb(206,140,66)'], [0.6, 'rgb(186,112,42)'], [1, 'rgb(142,76,24)']);
      g.fill();
      // Cut face, toasted in butter
      blobPath(g, 0, 0, r * 0.93, r * 0.9, o.rnd, 0.025, 16);
      g.save();
      g.clip();
      g.fillStyle = rad(g, -r * 0.05, 0, 0, 0, 0, r * 0.9, [0, 'rgb(251,241,216)'], [0.7, 'rgb(248,234,200)'], [0.9, 'rgb(240,216,166)'], [1, 'rgb(222,176,108)']);
      g.fillRect(-r, -r, r * 2, r * 2);
      texture(g, -r, -r, r * 2, r * 2, noiseTex(256, 74, 26, 26, 1.7), 0.45, 'soft-light');
      // Patchy browning
      scatter(26, o.rnd, r * 0.8, r * 0.76, (px, py) => {
        const q = r * (0.12 + o.rnd() * 0.18);
        g.fillStyle = rad(g, px, py, 0, px, py, q, [0, 'rgba(186,112,42,0.3)'], [1, 'rgba(178,106,40,0)']);
        g.fillRect(px - q, py - q, q * 2, q * 2);
      }, 0.3);
      crumb(g, o, r * 0.92, r * 0.88, 700, r * 0.022, [166, 122, 66], [255, 250, 232]);
      g.restore();
      glint(g, r * 0.95, Math.PI * 1.05, Math.PI * 1.5, r * 0.018, 0.5);
    }, { depth: 0.03, light: 0.3, dark: 0.45 });
  });
});

tray('roti_putih', (ctx, s, o) => {
  const a = s * 0.27;
  // Square loaf slice with slightly soft corners
  const slice = (g, k) => {
    const rr = a * k;
    g.beginPath();
    g.moveTo(-rr * 0.8, -rr);
    g.bezierCurveTo(-rr * 0.3, -rr * 1.05, rr * 0.3, -rr * 1.05, rr * 0.8, -rr);
    g.bezierCurveTo(rr * 1.0, -rr, rr * 1.03, -rr * 0.85, rr * 0.98, -rr * 0.62);
    g.bezierCurveTo(rr * 0.94, -rr * 0.2, rr * 0.95, rr * 0.4, rr * 0.97, rr * 0.8);
    g.quadraticCurveTo(rr * 0.97, rr * 0.97, rr * 0.8, rr * 0.97);
    g.quadraticCurveTo(0, rr * 0.94, -rr * 0.8, rr * 0.97);
    g.quadraticCurveTo(-rr * 0.97, rr * 0.97, -rr * 0.97, rr * 0.8);
    g.bezierCurveTo(-rr * 0.95, rr * 0.4, -rr * 0.94, -rr * 0.2, -rr * 0.98, -rr * 0.62);
    g.bezierCurveTo(-rr * 1.03, -rr * 0.85, -rr, -rr, -rr * 0.8, -rr);
    g.closePath();
  };
  [[-0.1, -0.09, -0.16], [0.1, 0.09, 0.1]].forEach(([x, y, rot]) => {
    bit(ctx, x * s, y * s, rot, a * 2, (g) => {
      // Thickness: crust side seen below the face
      for (let i = 6; i >= 0; i--) {
        g.save();
        g.translate(i * a * 0.012, i * a * 0.014);
        slice(g, 1);
        fill(g, mix([186, 118, 54], [128, 72, 28], i / 6));
        g.restore();
      }
      slice(g, 0.945);
      g.save();
      g.clip();
      g.fillStyle = rad(g, -a * 0.1, -a * 0.1, a * 0.2, 0, 0, a * 1.35, [0, 'rgb(250,244,228)'], [0.62, 'rgb(246,237,215)'], [0.8, 'rgb(238,222,188)'], [1, 'rgb(222,190,138)']);
      g.fillRect(-a, -a * 1.1, a * 2, a * 2.2);
      texture(g, -a, -a * 1.1, a * 2, a * 2.2, noiseTex(256, 75, 32, 32, 1.5), 0.3, 'soft-light');
      texture(g, -a, -a * 1.1, a * 2, a * 2.2, noiseTex(256, 76, 3, 3, 1.4), 0.25, 'soft-light');
      crumb(g, o, a * 1.3, a * 1.3, 900, a * 0.02, [168, 140, 92], [255, 253, 244]);
      g.restore();
    }, { depth: 0.012, light: 0.4, dark: 0.35 });
  });
});

// ---------- pieces ----------
tray('pisang', (ctx, s, o) => {
  const L = s * 0.58, W = s * 0.071;
  [[-0.2, -0.03], [-0.068, 0.025], [0.07, -0.025], [0.205, 0.02]].forEach(([x, y], i) => {
    const len = L * (0.94 + o.rnd() * 0.12), bend = len * (0.12 + o.rnd() * 0.04);
    const at = (k) => (t) => [(t - 0.5) * len * k, bend * (4 * (t - 0.5) ** 2 - 0.4)];
    const w = (k) => (t) => W * k * (1 - Math.abs(2 * t - 1) ** 3.2) ** 0.62 * (1 - 0.14 * t);
    bit(ctx, x * s, y * s, Math.PI / 2 + 0.3 + (o.rnd() - 0.5) * 0.12, len, (g) => {
      // Round back of the banana, just visible around the cut face
      ribbon(g, at(1), w(1), 40);
      fill(g, vary([226, 188, 104], o.rnd, 0.04));
      ribbon(g, at(0.975), w(0.88), 40);
      g.save();
      g.clip();
      g.fillStyle = lin(g, -len / 2, 0, len / 2, 0, [0, 'rgb(236,208,136)'], [0.15, 'rgb(249,232,178)'], [0.8, 'rgb(247,228,170)'], [1, 'rgb(228,194,118)']);
      g.fillRect(-len, -len, len * 2, len * 2);
      g.lineCap = 'round';
      // Long fibres
      for (let k = 0; k < 26; k++) {
        const off = (o.rnd() - 0.5) * W * 1.7, a = o.rnd() * 0.6, b = a + 0.15 + o.rnd() * 0.3;
        g.strokeStyle = o.rnd() > 0.5 ? 'rgba(200,154,66,0.26)' : 'rgba(255,250,222,0.5)';
        g.lineWidth = s * 0.0035;
        g.beginPath();
        for (let t = a; t <= Math.min(0.97, b); t += 0.04) g.lineTo(at(1)(t)[0], at(1)(t)[1] + off);
        g.stroke();
      }
      // Core: darker translucent strip with a line of tiny seeds each side
      ribbon(g, at(0.84), w(0.42), 40);
      fill(g, [222, 178, 88], 0.6);
      ribbon(g, at(0.8), w(0.16), 40);
      fill(g, [246, 224, 156], 0.9);
      for (let k = 0; k < 30; k++) {
        const t = 0.12 + (k / 30) * 0.76, [px, py] = at(1)(t), side = k % 2 ? 1 : -1;
        ellipse(g, px, py + side * W * (0.22 + o.rnd() * 0.08), s * 0.0055, s * 0.0032, side * 0.6);
        fill(g, [118, 78, 34], 0.45);
      }
      g.restore();
      gloss(g, -len * 0.18, -W * 0.45, len * 0.13, W * 0.16, 0.15, 0.55);
      gloss(g, len * 0.2, -W * 0.1, len * 0.09, W * 0.12, -0.2, 0.4);
      if (i % 2) dot(g, len * 0.36, bend * 0.2, s * 0.007, [128, 84, 36], 0.45);
    }, { depth: 0.016, light: 0.4, dark: 0.5 });
  });
});

function satay(ctx, s, o, { meat, alt, marinade, fat }) {
  ctx.save();
  ctx.rotate(0.32);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * s * 0.142, y0 = (o.rnd() - 0.5) * s * 0.035, tilt = (o.rnd() - 0.5) * 0.09;
    ctx.save();
    ctx.translate(x, y0);
    ctx.rotate(tilt);
    // Bamboo stick with a sharpened tip
    layer(ctx, s, (g) => {
      const w = s * 0.0085;
      g.beginPath();
      g.moveTo(-w, s * 0.4);
      g.lineTo(-w, -s * 0.34);
      g.lineTo(0, -s * 0.39);
      g.lineTo(w, -s * 0.34);
      g.lineTo(w, s * 0.4);
      g.closePath();
      g.fillStyle = lin(g, -w, 0, w, 0, [0, '#ecd6a0'], [0.45, '#d8b676'], [1, '#9c7638']);
      g.fill();
      for (let k = 0; k < 8; k++) {
        g.fillStyle = 'rgba(110,72,26,0.35)';
        g.fillRect((o.rnd() - 0.5) * w * 1.6, s * (0.1 + o.rnd() * 0.25), s * 0.002, s * 0.06);
      }
    }, { blur: 0.015, dx: 0.012, dy: 0.014, a: 0.5 }, 1);
    // Meat, threaded tight
    const n = 6;
    for (let k = 0; k < n; k++) {
      const y = lerp(0.135, -0.3, k / (n - 1)) * s, sz = s * 0.128;
      const c = vary(mix(meat, alt, o.rnd() * 0.7), o.rnd, 0.07);
      bit(ctx, (o.rnd() - 0.5) * s * 0.016, y, (o.rnd() - 0.5) * 0.7, sz, (g) => {
        const rx = sz * (0.42 + o.rnd() * 0.08), ry = sz * (0.35 + o.rnd() * 0.06);
        // Squarish chunk: eight points pushed out at the corners
        const pts = rng(o.rnd() * 1e9);
        g.beginPath();
        const P = [];
        for (let q = 0; q < 10; q++) {
          const a = (q / 10) * TAU, e = 0.62;
          const ca = Math.cos(a), sa = Math.sin(a), j = 0.9 + pts() * 0.2;
          P.push([Math.sign(ca) * Math.abs(ca) ** e * rx * j, Math.sign(sa) * Math.abs(sa) ** e * ry * j]);
        }
        P.forEach((p, q) => {
          const m = P[(q + 1) % 10];
          const mx = (p[0] + m[0]) / 2, my = (p[1] + m[1]) / 2;
          if (!q) g.moveTo((P[9][0] + p[0]) / 2, (P[9][1] + p[1]) / 2);
          g.quadraticCurveTo(p[0], p[1], mx, my);
        });
        g.closePath();
        fill(g, c);
        g.save();
        g.clip();
        // Muscle grain
        const ga = (o.rnd() - 0.5) * 1.2;
        for (let q = 0; q < 16; q++) {
          const gx = (o.rnd() - 0.5) * sz, gy = (o.rnd() - 0.5) * sz * 0.8, l = sz * (0.12 + o.rnd() * 0.25);
          g.strokeStyle = o.rnd() > 0.5 ? col(tone(c, -0.35), 0.35) : col(tone(c, 0.35), 0.35);
          g.lineWidth = sz * 0.025;
          g.beginPath();
          g.moveTo(gx, gy);
          g.lineTo(gx + Math.cos(ga) * l, gy + Math.sin(ga) * l);
          g.stroke();
        }
        if (o.rnd() < fat) {
          blobPath(g, (o.rnd() - 0.5) * rx, (o.rnd() - 0.5) * ry * 1.4, rx * (0.35 + o.rnd() * 0.3), ry * (0.08 + o.rnd() * 0.12), o.rnd, 0.35, 9, ga);
          fill(g, [228, 188, 158], 0.7);
        }
        // Turmeric marinade collects in patches
        scatter(5, o.rnd, rx, ry, (px, py, r2) => {
          blobPath(g, px, py, sz * 0.15, sz * 0.09, o.rnd, 0.3, 7, r2);
          fill(g, marinade, 0.38);
        });
        scatter(16, o.rnd, rx, ry, (px, py, r2, q) => {
          ellipse(g, px, py, sz * (0.012 + o.rnd() * 0.02), sz * 0.011, r2);
          fill(g, [[96, 52, 14], [236, 188, 76], [150, 40, 18]][q % 3], 0.75);
        });
        g.restore();
      }, { depth: 0.1, light: 0.32, dark: 0.55, sh: 0.55 });
      for (let q = 0; q < 3; q++) gloss(ctx, (o.rnd() - 0.65) * sz * 0.6, y + (o.rnd() - 0.65) * sz * 0.5, sz * (0.07 + o.rnd() * 0.07), sz * 0.035, -0.9 + o.rnd() * 0.5, 0.75);
    }
    ctx.restore();
  }
  ctx.restore();
}
tray('satay_ayam', (ctx, s, o) => satay(ctx, s, o, { meat: [220, 160, 62], alt: [226, 164, 106], marinade: [208, 134, 14], fat: 0.15 }));
tray('satay_daging', (ctx, s, o) => satay(ctx, s, o, { meat: [122, 42, 30], alt: [96, 30, 22], marinade: [190, 116, 24], fat: 0.4 }));

// Squid ring: an uneven hoop, white flesh, purple-flecked skin on the outside.
function squidRing(ctx, x, y, r, o) {
  const k = 0.74 + o.rnd() * 0.2, rot = o.rnd() * TAU;
  bit(ctx, x, y, rot, r * 2, (g) => {
    const seed = o.rnd() * 1e9;
    const hoop = (q, m) => blobPath(q, 0, 0, r * m, r * m * k, rng(seed), 0.07, 11);
    hoop(g, 1);
    g.fillStyle = rad(g, 0, 0, r * 0.5, 0, 0, r, [0, 'rgb(250,246,240)'], [0.7, 'rgb(240,234,228)'], [1, 'rgb(212,190,196)']);
    g.fill();
    for (let i = 0; i < 90; i++) {
      const a = o.rnd() * TAU, d = r * (0.88 + o.rnd() * 0.12);
      g.save();
      g.globalCompositeOperation = 'source-atop';
      dot(g, Math.cos(a) * d, Math.sin(a) * d * k, r * (0.008 + o.rnd() * 0.026), vary([126, 58, 84], o.rnd, 0.2), 0.6);
      g.restore();
    }
    g.save();
    g.globalCompositeOperation = 'destination-out';
    blobPath(g, r * 0.02, 0, r * 0.6, r * 0.6 * k * 0.93, rng(seed), 0.09, 11);
    g.fill();
    g.restore();
  }, { depth: 0.045, light: 0.7, dark: 0.36, sh: 0.5 });
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  for (let i = 0; i < 4; i++) {
    // Wet glints sit on the lit side of the hoop, whatever way the ring lies
    const a = Math.PI * 1.25 - rot + (o.rnd() - 0.5) * 2.2;
    gloss(ctx, Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8 * k, r * (0.1 + o.rnd() * 0.07), r * 0.045, a + Math.PI / 2, 0.95);
  }
  ctx.restore();
}

function squidHead(ctx, x, y, rot, r, o) {
  bit(ctx, x, y, rot, r * 2.4, (g) => {
    for (let i = 0; i < 8; i++) {
      const a = lerp(-0.95, 0.95, i / 7) + (o.rnd() - 0.5) * 0.15, len = r * (0.95 + o.rnd() * 0.5), curlk = (o.rnd() - 0.5) * 2.2 + (i - 3.5) * 0.18;
      const at = (t) => {
        const b = a + curlk * t * t;
        return [Math.cos(b) * len * t - r * 0.3, Math.sin(b) * len * t + (i - 3.5) * r * 0.07];
      };
      const w = (t) => r * 0.12 * (1 - t * 0.82);
      ribbon(g, (t) => at(t).map((v) => v + r * 0.03), w, 24);
      fill(g, [60, 24, 36], 0.4);
      ribbon(g, at, w, 24);
      fill(g, vary([218, 186, 190], o.rnd, 0.07));
      // Suckers down one side, freckles down the other
      for (let t = 0.12; t < 0.95; t += 0.075) {
        const [px, py] = at(t);
        dot(g, px, py - w(t) * 0.35, w(t) * 0.42, [250, 240, 236], 0.95);
        dot(g, px, py - w(t) * 0.35, w(t) * 0.16, [168, 116, 128], 0.8);
        dot(g, px + r * 0.02, py + w(t) * 0.6, w(t) * 0.28, [122, 54, 82], 0.55);
      }
    }
    blobPath(g, -r * 0.4, 0, r * 0.3, r * 0.34, o.rnd, 0.08, 10);
    fill(g, [226, 200, 200]);
    scatter(30, o.rnd, r * 0.27, r * 0.3, (px, py) => dot(g, px - r * 0.4, py, r * (0.01 + o.rnd() * 0.022), [124, 52, 80], 0.6));
  }, { depth: 0.022, light: 0.6, dark: 0.4, sh: 0.5 });
  for (let i = 0; i < 5; i++) gloss(ctx, x + (o.rnd() - 0.5) * r * 0.9, y + (o.rnd() - 0.5) * r * 0.9, r * 0.09, r * 0.04, -0.6, 0.9);
}

tray('sotong', (ctx, s, o) => {
  shade(ctx, s * 0.01, s * 0.02, s * 0.4, s * 0.38, 0.28);
  squidHead(ctx, s * 0.19, -s * 0.2, -0.5, s * 0.16, o);
  squidRing(ctx, -s * 0.26, -s * 0.18, s * 0.135, o);
  squidRing(ctx, s * 0.26, s * 0.12, s * 0.13, o);
  squidRing(ctx, -s * 0.03, -s * 0.25, s * 0.125, o);
  squidRing(ctx, s * 0.09, s * 0.27, s * 0.135, o);
  squidHead(ctx, -s * 0.22, s * 0.2, 2.3, s * 0.16, o);
  squidRing(ctx, -s * 0.13, s * 0.03, s * 0.15, o);
  squidRing(ctx, s * 0.12, s * 0.02, s * 0.125, o);
});

tray('taugeh', (ctx, s, o) => {
  layer(ctx, s, (g) => {
    const R = s * 0.33;
    shade(g, 0, s * 0.01, R * 1.05, R, 0.6);
    scatter(84, o.rnd, R * 0.82, R * 0.76, (x, y, rot, i, e) => {
      const len = s * (0.18 + o.rnd() * 0.1), w = s * (0.0155 + o.rnd() * 0.006), bend = (o.rnd() - 0.5) * 0.9;
      const cx = Math.cos(rot), cy = Math.sin(rot);
      const x0 = x - cx * len * 0.5, y0 = y - cy * len * 0.5, x1 = x + cx * len * 0.5, y1 = y + cy * len * 0.5;
      const c = vary(mix([244, 242, 228], [198, 196, 168], e * 0.4 * (i < 40 ? 1 : 0.4)), o.rnd, 0.04);
      // Thin root tail carries on from the stem
      strand(g, x1, y1, x1 + cx * len * 0.22 - cy * len * bend * 0.35, y1 + cy * len * 0.22 + cx * len * bend * 0.35, bend * 0.6, w * 0.3, [206, 180, 124], 0);
      strand(g, x0, y0, x1, y1, bend, w, c, 0.6);
      if (i % 5 === 4) return;
      // Split bean head, pale yellow-green with a seam
      const h = rot + bend * 1.2 + (o.rnd() - 0.5) * 0.8, hx = x0 - Math.cos(h) * w * 0.7, hy = y0 - Math.sin(h) * w * 0.7;
      ellipse(g, hx + w * 0.2, hy + w * 0.3, w * 1.2, w * 0.86, h);
      fill(g, [50, 40, 10], 0.45);
      ellipse(g, hx, hy, w * 1.15, w * 0.8, h);
      const hc = vary([226, 200, 92], o.rnd, 0.1);
      g.fillStyle = rad(g, hx - w * 0.35, hy - w * 0.35, 0, hx, hy, w * 1.2, [0, col(tone(hc, 0.4))], [1, col(tone(hc, -0.18))]);
      g.fill();
      g.strokeStyle = 'rgba(130,100,24,0.6)';
      g.lineWidth = w * 0.13;
      g.beginPath();
      g.moveTo(hx - Math.cos(h) * w, hy - Math.sin(h) * w);
      g.lineTo(hx + Math.cos(h) * w * 0.8, hy + Math.sin(h) * w * 0.8);
      g.stroke();
    }, 0.6);
    dome(g, 0, 0, R * 1.3, 0.06, 0.2);
  }, { blur: 0.03, dx: 0.012, dy: 0.016, a: 0.45 });
});

tray('tauhu', (ctx, s, o) => {
  const a = s * 0.215;
  const spots = [[-0.23, -0.2, 0], [0.0, -0.25, 1], [0.24, -0.17, 0], [-0.26, 0.05, 1], [0.25, 0.08, 1], [-0.17, 0.26, 0], [0.08, 0.27, 0], [-0.04, 0.0, 0], [0.12, -0.03, 1]];
  spots.forEach(([x, y, cut]) => {
    const rot = (o.rnd() - 0.5) * 1.3;
    bit(ctx, x * s, y * s, rot, a, (g) => {
      const w = a * (0.94 + o.rnd() * 0.12), h = a * (0.86 + o.rnd() * 0.12), skin = vary([198, 130, 50], o.rnd, 0.09);
      const box = (k) => {
        const seed = 1 + w * 97;
        const q = rng(seed), P = [];
        for (let i = 0; i < 20; i++) {
          const t = (i / 20) * TAU, c = Math.cos(t), d = Math.sin(t), j = 0.975 + q() * 0.05;
          P.push([Math.sign(c) * Math.abs(c) ** 0.36 * w * 0.5 * k * j, Math.sign(d) * Math.abs(d) ** 0.36 * h * 0.5 * k * j]);
        }
        g.beginPath();
        P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
        g.closePath();
      };
      const ca = Math.cos(rot), sa = Math.sin(rot);
      for (let i = 7; i > 0; i--) {
        g.save();
        g.translate((ca + sa) * a * 0.016 * i, (ca - sa) * a * 0.016 * i);
        box(1);
        fill(g, tone(skin, -0.3 - i * 0.035));
        g.restore();
      }
      box(1);
      fill(g, skin);
      g.save();
      g.clip();
      texture(g, -a, -a, a * 2, a * 2, noiseTex(256, 77, 12, 12, 1.8), 0.5, 'soft-light');
      // Blistered, wrinkled fried skin
      scatter(90, o.rnd, a * 0.6, a * 0.55, (px, py, rot) => {
        const r = a * (0.012 + o.rnd() * 0.034);
        ellipse(g, px + r * 0.4, py + r * 0.5, r, r * 0.7, rot);
        fill(g, tone(skin, -0.5), 0.35);
        ellipse(g, px, py, r, r * 0.7, rot);
        fill(g, vary(tone(skin, 0.12), o.rnd, 0.2), 0.6);
      });
      g.restore();
      if (cut) {
        box(0.86);
        g.save();
        g.clip();
        g.fillStyle = rad(g, 0, 0, a * 0.1, 0, 0, a * 0.62, [0, 'rgb(251,246,230)'], [0.7, 'rgb(246,236,208)'], [1, 'rgb(226,188,118)']);
        g.fillRect(-a, -a, a * 2, a * 2);
        // Sponge holes
        scatter(110, o.rnd, a * 0.46, a * 0.42, (px, py, rot) => {
          const r = a * (0.008 + o.rnd() ** 3 * 0.045);
          ellipse(g, px, py, r, r * 0.72, rot);
          fill(g, [186, 156, 104], 0.55);
          ellipse(g, px + r * 0.25, py + r * 0.3, r * 0.75, r * 0.5, rot);
          fill(g, [232, 216, 178], 0.8);
        });
        g.restore();
      }
    }, { depth: 0.055, light: 0.36, dark: 0.55, sh: 0.6 });
    if (!cut) for (let i = 0; i < 4; i++) gloss(ctx, (x + (o.rnd() - 0.6) * 0.12) * s, (y + (o.rnd() - 0.6) * 0.11) * s, a * 0.09, a * 0.045, -0.6, 0.55);
  });
});

// Peeled raw prawn, tail on: a plump curl that tapers to the tail.
function prawn(ctx, x, y, rot, r, o, flip) {
  const a0 = -2.35, a1 = 1.25;
  const angle = (t) => lerp(a0, a1, t);
  const at = (t) => [Math.cos(angle(t)) * r * lerp(0.62, 0.84, t), Math.sin(angle(t)) * r * lerp(0.62, 0.84, t)];
  const w = (t) => {
    const cap = Math.max(0, 1 - t / 0.13);
    return r * 0.41 * Math.sqrt(1 - cap * cap) * (1 - 0.66 * t ** 1.25);
  };
  bit(ctx, x, y, rot, r * 2.6, (g) => {
    if (flip) g.scale(1, -1);
    // Tail fan
    const [tx, ty] = at(0.98);
    for (const [d, l] of [[-0.75, 0.5], [0.75, 0.5], [-0.36, 0.6], [0.36, 0.6], [0, 0.48]]) {
      g.save();
      g.translate(tx, ty);
      g.rotate(a1 + Math.PI / 2 + 0.1 + d);
      ribbon(g, (t) => [t * r * l, 0], (t) => r * 0.12 * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.12)) ** 0.8, 16);
      g.fillStyle = lin(g, 0, 0, r * l, 0, [0, 'rgb(222,158,122)'], [0.5, 'rgb(196,104,72)'], [0.8, 'rgb(120,62,62)'], [1, 'rgb(58,48,66)']);
      g.fill();
      g.strokeStyle = 'rgba(255,220,190,0.4)';
      g.lineWidth = r * 0.018;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(r * l * 0.9, 0);
      g.stroke();
      g.restore();
    }
    ribbon(g, at, w, 60);
    const c = vary([222, 200, 188], o.rnd, 0.05);
    g.fillStyle = rad(g, 0, 0, r * 0.25, 0, 0, r * 1.05, [0, 'rgb(244,214,196)'], [0.45, col(c)], [0.78, 'rgb(192,178,174)'], [1, 'rgb(132,138,150)']);
    g.fill();
    g.save();
    g.clip();
    // Segments: a soft dark fold with a lit swell after it
    for (let i = 1; i < 7; i++) {
      const t = 0.1 + (i / 7) * 0.9, [px, py] = at(t), a = angle(t);
      g.save();
      g.translate(px, py);
      g.rotate(a);
      for (const [d, m, lw] of [[0, 'rgba(110,84,92,0.13)', 0.1], [0, 'rgba(100,80,90,0.22)', 0.025], [0.08, 'rgba(255,248,240,0.24)', 0.09]]) {
        g.strokeStyle = m;
        g.lineWidth = r * lw;
        g.beginPath();
        g.moveTo(-w(t) * 1.1, r * (d - 0.07));
        g.quadraticCurveTo(0, r * (d + 0.12), w(t) * 1.1, r * (d - 0.05));
        g.stroke();
      }
      g.restore();
    }
    // Freckles in the flesh: grey on the back, coral on the belly
    for (let i = 0; i < 110; i++) {
      const t = o.rnd(), [px, py] = at(t), k = (o.rnd() - 0.5) * 2, a = angle(t);
      dot(g, px + Math.cos(a) * k * w(t), py + Math.sin(a) * k * w(t), r * (0.006 + o.rnd() * 0.013), k > 0 ? [92, 98, 114] : [214, 142, 116], 0.35);
    }
    // Vein along the back
    ribbon(g, (t) => {
      const u = 0.08 + t * 0.8, [px, py] = at(u), a = angle(u);
      return [px + Math.cos(a) * w(u) * 0.55, py + Math.sin(a) * w(u) * 0.55];
    }, (t) => r * 0.014 * Math.sin(Math.PI * t), 40);
    fill(g, [60, 54, 62], 0.45);
    g.restore();
  }, { depth: 0.045, light: 0.6, dark: 0.4, sh: 0.5 });
  // Wet glints on the lit shoulder of the body
  for (let i = 0; i < 9; i++) {
    const t = 0.06 + i * 0.1, [lx, ly] = at(t), a = rot + (flip ? -1 : 1) * angle(t);
    const q = Math.hypot(lx, ly), k = w(t) * 0.42;
    gloss(ctx, x + Math.cos(a) * q - k * 0.7, y + Math.sin(a) * q - k * 0.7, r * (0.06 + o.rnd() * 0.06), r * 0.035, a + Math.PI / 2, 0.45 + o.rnd() * 0.4);
  }
}

tray('udang', (ctx, s, o) => {
  shade(ctx, s * 0.01, s * 0.02, s * 0.38, s * 0.36, 0.25);
  [[-0.2, -0.2, 0.1, 0], [0.21, -0.18, 0.75, 0], [-0.2, 0.2, -0.45, 0], [0.21, 0.2, 0.25, 0], [0.0, 0.0, -0.1, 0]].forEach(([x, y, rot, flip]) => {
    prawn(ctx, x * s, y * s, rot + (o.rnd() - 0.5) * 0.3, s * (0.168 + o.rnd() * 0.014), o, flip);
  });
});
