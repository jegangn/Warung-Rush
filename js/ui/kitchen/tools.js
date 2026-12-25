// Hand tools and clutter that only the kitchen screen shows. Same light as the art bible: top-left, soft shadow.
import { register } from '../../art/registry.js';
import { TAU, layer, roundRect, ellipse, gloss, shade, lin, rad, ring, spin, bevel, texture, noiseTex } from '../../art/paint.js';

const STEEL = [[0, '#f4f6f7'], [0.35, '#b9bfc4'], [0.6, '#8b9297'], [0.8, '#c9ced2'], [1, '#6e757a']];
const WOOD = [[0, '#8a5a34'], [0.5, '#6b4122'], [1, '#432512']];

// Holds the place of an ingredient that has not reached the pan yet, so the others do not shuffle around.
register('k_blank', () => {}, { group: 'kitchen' });

// Cleaver lying with its edge to the left, handle toward the player.
register('k_knife', (ctx, s) => layer(ctx, s, (g) => {
  roundRect(g, -s * 0.13, -s * 0.48, s * 0.26, s * 0.6, s * 0.025);
  g.fillStyle = lin(g, -s * 0.13, 0, s * 0.13, 0, [0, '#fbfcfc'], [0.1, '#aeb5ba'], [0.16, '#e6e9eb'], [0.6, '#aab0b5'], [1, '#7d848a']);
  g.fill();
  g.save();
  g.clip();
  texture(g, -s / 2, -s / 2, s, s, noiseTex(512, 11, 256, 1.2, 1), 0.2, 'overlay');
  gloss(g, -s * 0.02, -s * 0.3, s * 0.2, s * 0.05, -1.1, 0.7);
  g.restore();
  ellipse(g, s * 0.085, -s * 0.42, s * 0.018, s * 0.018);
  g.fillStyle = '#3b3f43';
  g.fill();
  roundRect(g, -s * 0.045, s * 0.1, s * 0.1, s * 0.38, s * 0.035);
  g.fillStyle = lin(g, -s * 0.045, 0, s * 0.055, 0, ...WOOD);
  g.fill();
  for (const y of [0.18, 0.29, 0.4]) {
    ellipse(g, s * 0.005, s * y, s * 0.012, s * 0.012);
    g.fillStyle = '#d6dadd';
    g.fill();
  }
}, { blur: 0.04, dx: 0.03, dy: 0.04, a: 0.5 }), { group: 'kitchen' });

// Long steel spoon, bowl at the top.
register('k_spoon', (ctx, s) => layer(ctx, s, (g) => {
  roundRect(g, -s * 0.022, -s * 0.2, s * 0.044, s * 0.68, s * 0.02);
  g.fillStyle = lin(g, -s * 0.022, 0, s * 0.022, 0, ...STEEL);
  g.fill();
  ellipse(g, 0, -s * 0.32, s * 0.1, s * 0.15);
  g.fillStyle = lin(g, -s * 0.1, -s * 0.45, s * 0.1, -s * 0.2, [0, '#767d82'], [0.5, '#c4cacd'], [1, '#f6f8f8']);
  g.fill();
  bevel(g, s * 0.012, s * 0.12, 0.8, 0.4);
  gloss(g, s * 0.03, -s * 0.26, s * 0.05, s * 0.025, -0.8, 0.8);
}, { blur: 0.04, dx: 0.03, dy: 0.04, a: 0.5 }), { group: 'kitchen' });

// Granite pestle seen end-on.
register('k_pestle', (ctx, s) => layer(ctx, s, (g) => {
  ellipse(g, 0, 0, s * 0.36, s * 0.36);
  g.fillStyle = rad(g, -s * 0.12, -s * 0.14, 0, 0, 0, s * 0.38, [0, '#b5b3ad'], [0.6, '#7d7b77'], [1, '#474643']);
  g.fill();
  g.save();
  g.clip();
  texture(g, -s / 2, -s / 2, s, s, noiseTex(512, 43, 3, 3, 1), 0.3, 'overlay');
  g.restore();
}, { blur: 0.08, dx: 0.05, dy: 0.07, a: 0.55 }), { group: 'kitchen' });

// Steel kettle. The spout tip is at (KETTLE_TIP * s).
export const KETTLE_TIP = [0.36, 0.29];
register('k_kettle', (ctx, s) => layer(ctx, s, (g) => {
  // Spout
  g.beginPath();
  g.moveTo(s * 0.04, s * 0.13);
  g.lineTo(s * 0.33, s * 0.31);
  g.lineTo(s * 0.38, s * 0.25);
  g.lineTo(s * 0.15, -s * 0.03);
  g.closePath();
  g.fillStyle = lin(g, s * 0.28, s * 0.12, s * 0.18, s * 0.26, ...STEEL);
  g.fill();
  ellipse(g, s * 0.355, s * 0.28, s * 0.045, s * 0.02, -0.85);
  g.fillStyle = '#2c3033';
  g.fill();
  g.save();
  g.translate(-s * 0.08, -s * 0.08);
  ellipse(g, 0, 0, s * 0.3, s * 0.3);
  g.fillStyle = '#aeb4b9';
  g.fill();
  spin(g, s * 0.3, 0.4);
  ring(g, s * 0.292, s * 0.016, 0.9, 0.6);
  ring(g, s * 0.2, s * 0.012, 0.8, 0.6, true);
  ellipse(g, 0, 0, s * 0.19, s * 0.19);
  g.fillStyle = rad(g, -s * 0.06, -s * 0.07, 0, 0, 0, s * 0.2, [0, '#f1f3f4'], [0.6, '#a8afb4'], [1, '#7a8186']);
  g.fill();
  spin(g, s * 0.19, 0.3);
  // Bakelite handle over the lid
  g.rotate(0.7);
  roundRect(g, -s * 0.3, -s * 0.045, s * 0.6, s * 0.09, s * 0.04);
  g.fillStyle = lin(g, 0, -s * 0.045, 0, s * 0.045, [0, '#5b5b5d'], [0.3, '#303032'], [1, '#0f0f10']);
  g.shadowColor = 'rgba(0,0,0,.5)';
  g.shadowBlur = s * 0.03;
  g.shadowOffsetY = s * 0.02;
  g.fill();
  g.restore();
}, { blur: 0.06, dx: 0.04, dy: 0.06, a: 0.5 }), { group: 'kitchen' });

// Steel pulling mug for teh tarik.
register('k_mug', (ctx, s) => layer(ctx, s, (g) => {
  roundRect(g, -s * 0.5, -s * 0.055, s * 0.2, s * 0.11, s * 0.04);
  g.fillStyle = lin(g, 0, -s * 0.055, 0, s * 0.055, ...STEEL);
  g.fill();
  ellipse(g, 0, 0, s * 0.34, s * 0.34);
  g.fillStyle = '#c1c7cb';
  g.fill();
  spin(g, s * 0.34, 0.4);
  ellipse(g, 0, 0, s * 0.3, s * 0.3);
  g.fillStyle = rad(g, -s * 0.08, -s * 0.1, 0, 0, 0, s * 0.3, [0, '#d8a877'], [0.7, '#b9804c'], [1, '#6d4524']);
  g.fill();
  ring(g, s * 0.32, s * 0.02, 0.9, 0.5);
}, { blur: 0.07, dx: 0.05, dy: 0.08, a: 0.5 }), { group: 'kitchen' });

// Folded kitchen towel with two red stripes.
register('k_cloth', (ctx, s, o) => layer(ctx, s, (g) => {
  g.rotate(-0.14);
  for (const [x, y, w, h, v] of [[-0.29, -0.4, 0.6, 0.82, 214], [-0.32, -0.42, 0.58, 0.8, 236]]) {
    roundRect(g, s * x, s * y, s * w, s * h, s * 0.03);
    g.fillStyle = `rgb(${v},${v - 4},${v - 14})`;
    g.fill();
  }
  g.save();
  g.clip();
  g.fillStyle = 'rgba(176,34,44,.78)';
  for (const x of [-0.27, -0.235, 0.17, 0.205]) g.fillRect(s * x, -s / 2, s * 0.018, s);
  texture(g, -s / 2, -s / 2, s, s, noiseTex(512, 43, 2, 2, 1), 0.3, 'overlay');
  for (let i = 0; i < 9; i++) shade(g, (o.rnd() - 0.5) * s * 0.6, (o.rnd() - 0.5) * s * 0.8, s * 0.24, s * 0.03, 0.16, o.rnd() * 3);
  for (let i = 0; i < 6; i++) gloss(g, (o.rnd() - 0.5) * s * 0.6, (o.rnd() - 0.5) * s * 0.8, s * 0.2, s * 0.03, o.rnd() * 3, 0.35);
  g.restore();
}, { blur: 0.03, dx: 0.015, dy: 0.025, a: 0.45 }), { group: 'kitchen' });

// Wok ladle and turner side by side.
register('k_ladle', (ctx, s) => layer(ctx, s, (g) => {
  for (const [x, rot, ladle] of [[-0.12, -0.1, true], [0.13, 0.07, false]]) {
    g.save();
    g.translate(s * x, 0);
    g.rotate(rot);
    roundRect(g, -s * 0.013, -s * 0.2, s * 0.026, s * 0.44, s * 0.01);
    g.fillStyle = lin(g, -s * 0.013, 0, s * 0.013, 0, ...STEEL);
    g.fill();
    roundRect(g, -s * 0.027, s * 0.2, s * 0.054, s * 0.28, s * 0.025);
    g.fillStyle = lin(g, -s * 0.027, 0, s * 0.027, 0, ...WOOD);
    g.fill();
    if (ladle) {
      ellipse(g, 0, -s * 0.32, s * 0.125, s * 0.125);
      g.fillStyle = rad(g, s * 0.04, -s * 0.28, 0, 0, -s * 0.32, s * 0.13, [0, '#e8ebec'], [0.55, '#9aa1a6'], [1, '#54595d']);
      g.fill();
    } else {
      g.beginPath();
      g.moveTo(-s * 0.03, -s * 0.18);
      g.lineTo(-s * 0.1, -s * 0.28);
      g.lineTo(-s * 0.105, -s * 0.43);
      g.quadraticCurveTo(0, -s * 0.48, s * 0.105, -s * 0.43);
      g.lineTo(s * 0.1, -s * 0.28);
      g.lineTo(s * 0.03, -s * 0.18);
      g.closePath();
      g.fillStyle = lin(g, -s * 0.1, -s * 0.45, s * 0.1, -s * 0.2, ...STEEL);
      g.fill();
    }
    bevel(g, s * 0.01, s * 0.12, 0.8, 0.4, ladle);
    g.restore();
  }
}, { blur: 0.03, dx: 0.02, dy: 0.03, a: 0.5 }), { group: 'kitchen' });

// Three sauce bottles and a salt tin from above.
register('k_bottles', (ctx, s) => layer(ctx, s, (g) => {
  for (const [x, y, r, glass, cap] of [[-0.22, -0.2, 0.17, '#2a1510', '#c0272d'], [0.17, -0.24, 0.16, '#7d1d10', '#2f7d43'], [-0.15, 0.2, 0.165, '#a86a16', '#e3b23a'], [0.22, 0.16, 0.18, '#b8bec2', '#e9ecee']]) {
    g.save();
    g.translate(s * x, s * y);
    shade(g, s * 0.03, s * 0.04, s * r * 1.25, s * r * 1.25, 0.5);
    ellipse(g, 0, 0, s * r, s * r);
    g.fillStyle = glass;
    g.fill();
    ring(g, s * r * 0.94, s * 0.014, 0.75, 0.5);
    shade(g, 0, 0, s * r * 0.8, s * r * 0.8, 0.45);
    ellipse(g, 0, 0, s * r * 0.5, s * r * 0.5);
    g.fillStyle = cap;
    g.fill();
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU;
      g.fillStyle = i % 2 ? 'rgba(0,0,0,.22)' : 'rgba(255,255,255,.2)';
      g.fillRect(Math.cos(a) * s * r * 0.46 - 1, Math.sin(a) * s * r * 0.46 - 1, 2, 2);
    }
    ring(g, s * r * 0.38, s * 0.01, 0.6, 0.4);
    gloss(g, -s * r * 0.16, -s * r * 0.2, s * r * 0.22, s * r * 0.1, -0.7, 0.7);
    gloss(g, -s * r * 0.55, -s * r * 0.55, s * r * 0.3, s * r * 0.08, -0.78, 0.8);
    g.restore();
  }
}, null), { group: 'kitchen' });
