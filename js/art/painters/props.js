// Chore stations and small props. They must read at about 110 px, so shapes are bold and detail is secondary.
import { paint, register } from '../registry.js';
import { TAU, col, tone, vary, clamp, lerp, blobPath, roundRect, ellipse, gloss, shade, layer, scatter, noiseTex, texture, lin, rad, bevel, ring, spin, creases } from '../paint.js';

const diag = (g, k, ...stops) => lin(g, -k * 0.72, -k * 0.72, k * 0.72, k * 0.72, ...stops);
const STEEL = [[0, '#eef0f1'], [0.35, '#b9bec2'], [0.6, '#9aa0a5'], [1, '#666c71']];

// Small white plate seen from above, clean or with the remains of lunch.
function miniPlate(g, x, y, r, rnd, dirty) {
  shade(g, x + r * 0.1, y + r * 0.14, r * 1.13, r * 1.13, 0.6);
  g.save();
  g.translate(x, y);
  ellipse(g, 0, 0, r, r);
  g.fillStyle = diag(g, r, [0, '#d2d1cb'], [0.5, '#ecebe6'], [1, '#ffffff']);
  g.fill();
  ellipse(g, 0, 0, r * 0.93, r * 0.93);
  g.lineWidth = r * 0.035;
  g.strokeStyle = 'rgba(34,66,140,0.85)';
  g.stroke();
  ring(g, r * 0.97, r * 0.05, 0.95, 0.4);
  ellipse(g, 0, 0, r * 0.68, r * 0.68);
  g.fillStyle = diag(g, r * 0.68, [0, '#dcdbd6'], [0.4, '#f6f5f1'], [1, '#e6e5df']);
  g.fill();
  ring(g, r * 0.68, r * 0.06, 0.9, 0.25, true);
  if (dirty) {
    ellipse(g, 0, 0, r * 0.85, r * 0.85);
    g.clip();
    const a = rnd() * TAU;
    for (let i = 0; i < 7; i++) {
      blobPath(g, Math.cos(a + i * 0.4) * r * 0.3, Math.sin(a + i * 0.4) * r * 0.3, r * (0.1 + rnd() * 0.2), r * (0.06 + rnd() * 0.12), rnd, 0.3, 9, a + i * 0.4 + 1.5);
      g.fillStyle = i % 2 ? 'rgba(150,48,16,0.6)' : 'rgba(176,104,28,0.5)';
      g.fill();
    }
    for (let i = 0; i < 14; i++) {
      ellipse(g, (rnd() - 0.5) * r * 1.1, (rnd() - 0.5) * r * 1.1, r * 0.05, r * 0.022, rnd() * 3);
      g.fillStyle = i % 3 ? '#efe9d6' : '#4c7a34';
      g.fill();
    }
  }
  gloss(g, -r * 0.4, -r * 0.42, r * 0.28, r * 0.09, -0.78, 0.75);
  g.restore();
}

// Steel sink. o.amount 0..1 = how many dirty plates wait in it.
register('prop_sink', (ctx, s, o) => {
  layer(ctx, s, (g) => {
    const w = s * 0.96, b = s * 0.77, by = s * 0.065;
    roundRect(g, -w / 2, -w / 2, w, w, s * 0.07);
    g.fillStyle = diag(g, w / 2, ...STEEL);
    g.fill();
    g.save();
    g.clip();
    texture(g, -w / 2, -w / 2, w, w, noiseTex(512, 11, 256, 1.2, 1), 0.18, 'overlay');
    g.restore();
    roundRect(g, -w / 2 + s * 0.008, -w / 2 + s * 0.008, w - s * 0.016, w - s * 0.016, s * 0.07);
    bevel(g, s * 0.018, w / 2, 0.95, 0.5);
    // Basin
    g.save();
    g.translate(0, by);
    roundRect(g, -b / 2, -b / 2, b, b, s * 0.12);
    g.fillStyle = diag(g, b / 2, [0, '#4d5357'], [0.4, '#7e858a'], [1, '#d3d7da']);
    g.fill();
    g.save();
    g.clip();
    // Drain
    ellipse(g, 0, 0, s * 0.075, s * 0.075);
    g.fillStyle = diag(g, s * 0.075, ...STEEL);
    g.fill();
    ellipse(g, 0, 0, s * 0.052, s * 0.052);
    g.fillStyle = '#1b1d1e';
    g.fill();
    // Soapy water, cloudy blue-grey
    g.fillStyle = rad(g, -b * 0.1, -b * 0.1, 0, 0, 0, b * 0.7, [0, 'rgba(176,204,210,0.5)'], [1, 'rgba(96,126,134,0.62)']);
    g.fillRect(-b / 2, -b / 2, b, b);
    const n = Math.round(clamp(o.amount) * 6);
    const spots = [[-0.1, 0.1], [0.13, -0.06], [-0.09, -0.12], [0.11, 0.14], [-0.02, 0.02], [0.05, -0.04]];
    for (let i = 0; i < n; i++) miniPlate(g, spots[i][0] * s, spots[i][1] * s, s * 0.225, o.rnd, true);
    // Suds gather along the edges
    for (let i = 0; i < 130; i++) {
      const a = o.rnd() * TAU, q = b * (0.36 + o.rnd() * 0.14), r = s * (0.008 + o.rnd() * 0.026);
      const x = clamp(Math.cos(a) * q * 1.3, -b / 2, b / 2), y = clamp(Math.sin(a) * q * 1.3, -b / 2, b / 2);
      if (Math.sin(a * 3 + 1) < -0.2) continue;
      ellipse(g, x, y, r, r);
      g.fillStyle = 'rgba(240,247,250,0.62)';
      g.fill();
      g.lineWidth = s * 0.003;
      g.strokeStyle = 'rgba(110,140,155,0.45)';
      g.stroke();
      gloss(g, x - r * 0.3, y - r * 0.35, r * 0.5, r * 0.35, 0, 1);
    }
    roundRect(g, -b / 2, -b / 2, b, b, s * 0.12);
    bevel(g, s * 0.1, b / 2, 0.2, 0.55, true);
    g.restore();
    roundRect(g, -b / 2, -b / 2, b, b, s * 0.12);
    bevel(g, s * 0.018, b / 2, 1, 0.55, true);
    g.restore();
    // Swan-neck tap
    layer(g, s, (q) => {
      q.lineCap = 'round';
      for (const [lw, c, dx] of [[0.085, '#5d6367', 0], [0.066, '#c4c9cd', -0.004], [0.018, '#ffffff', -0.02]]) {
        q.lineWidth = s * lw;
        q.strokeStyle = c;
        q.beginPath();
        q.moveTo(dx * s, -s * 0.4);
        q.lineTo(dx * s, -s * 0.13);
        q.stroke();
      }
      q.translate(0, -s * 0.4);
      ellipse(q, 0, 0, s * 0.068, s * 0.068);
      q.fillStyle = diag(q, s * 0.068, ...STEEL);
      q.fill();
      spin(q, s * 0.068, 0.5);
      roundRect(q, s * 0.03, -s * 0.018, s * 0.15, s * 0.036, s * 0.016);
      q.fillStyle = lin(q, 0, -s * 0.018, 0, s * 0.018, [0, '#ffffff'], [0.5, '#aab0b4'], [1, '#5b6165']);
      q.fill();
    }, { blur: 0.03, dx: 0.02, dy: 0.03, a: 0.55 }, 1.1);
  }, { blur: 0.045, dx: 0.018, dy: 0.028, a: 0.45 });
}, { group: 'prop', steps: [{ amount: 0 }, { amount: 0.5 }, { amount: 1 }] });

// LPG cylinder from above. o.level 0..1 drives the regulator's gauge.
register('prop_gas', (ctx, s, o) => {
  const paintC = [214, 74, 34];
  layer(ctx, s, (g) => {
    const R = s * 0.45;
    // Hose leaves to the lower right, under everything
    g.lineCap = 'round';
    for (const [lw, c] of [[0.062, '#8a3a08'], [0.046, '#e07a1c'], [0.012, 'rgba(255,225,180,0.85)']]) {
      g.lineWidth = s * lw;
      g.strokeStyle = c;
      g.beginPath();
      g.moveTo(s * 0.1, s * 0.12);
      g.bezierCurveTo(s * 0.32, s * 0.2, s * 0.24, s * 0.44, s * 0.48, s * 0.47);
      g.stroke();
    }
    layer(g, s, (b) => {
      // Shoulder of the cylinder
      ellipse(b, 0, 0, R, R);
      b.fillStyle = rad(b, -R * 0.4, -R * 0.42, R * 0.05, 0, 0, R, [0, col(tone(paintC, 0.42))], [0.35, col(paintC)], [0.8, col(tone(paintC, -0.35))], [1, col(tone(paintC, -0.62))]);
      b.fill();
      b.save();
      b.clip();
      texture(b, -R, -R, R * 2, R * 2, noiseTex(512, 81, 32, 32, 1.6), 0.22, 'soft-light');
      // Knocks and rust from the lorry
      for (let i = 0; i < 26; i++) {
        const a = o.rnd() * TAU, q = R * (0.62 + o.rnd() * 0.36), r = s * (0.004 + o.rnd() * 0.018);
        blobPath(b, Math.cos(a) * q, Math.sin(a) * q, r * 1.7, r * 0.8, o.rnd, 0.4, 7, a + 1.57);
        b.fillStyle = i % 3 ? 'rgba(84,44,24,0.6)' : 'rgba(210,205,196,0.5)';
        b.fill();
      }
      b.restore();
      gloss(b, -R * 0.58, -R * 0.6, R * 0.32, R * 0.12, -0.78, 0.65);
      // Collar: a guard ring with three hand holes
      const C = R * 0.66;
      shade(b, R * 0.06, R * 0.09, C * 1.22, C * 1.22, 0.65);
      ellipse(b, 0, 0, C, C);
      b.fillStyle = diag(b, C, [0, col(tone(paintC, 0.45))], [0.5, col(tone(paintC, -0.08))], [1, col(tone(paintC, -0.5))]);
      b.fill();
      ring(b, C * 0.985, C * 0.035, 0.85, 0.4);
      ellipse(b, 0, 0, C * 0.86, C * 0.86);
      b.fillStyle = diag(b, C * 0.86, [0, '#2b120a'], [0.6, '#5a2815'], [1, '#8d4423']);
      b.fill();
      for (let i = 0; i < 3; i++) {
        const a = -0.3 + (i * TAU) / 3;
        b.lineWidth = C * 0.17;
        b.strokeStyle = '#2a120a';
        b.beginPath();
        b.arc(0, 0, C * 0.93, a, a + 0.62);
        b.stroke();
      }
    }, { blur: 0.02, dx: 0.008, dy: 0.012, a: 0.4 }, 1.1);
    // Regulator body and dial
    layer(g, s, (b) => {
      roundRect(b, -s * 0.02, -s * 0.045, s * 0.27, s * 0.09, s * 0.03);
      b.save();
      b.rotate(0.78);
      roundRect(b, 0, -s * 0.045, s * 0.25, s * 0.09, s * 0.03);
      b.fillStyle = lin(b, 0, -s * 0.045, 0, s * 0.045, [0, '#f1d58e'], [0.4, '#c29038'], [1, '#6b4712']);
      b.fill();
      b.restore();
      const D = s * 0.185;
      ellipse(b, 0, 0, D, D);
      b.fillStyle = diag(b, D, ...STEEL);
      b.fill();
      ring(b, D * 0.97, D * 0.07, 1, 0.5);
      ellipse(b, 0, 0, D * 0.83, D * 0.83);
      b.fillStyle = diag(b, D, [0, '#d9d6cb'], [0.5, '#fbf9f2'], [1, '#ffffff']);
      b.fill();
      const a0 = Math.PI * 0.75, sweep = Math.PI * 1.5;
      for (const [f, t, c] of [[0, 0.2, '#c8102e'], [0.2, 0.45, '#e0a526'], [0.45, 1, '#3f8f4a']]) {
        b.lineWidth = D * 0.17;
        b.lineCap = 'butt';
        b.strokeStyle = c;
        b.beginPath();
        b.arc(0, 0, D * 0.62, a0 + sweep * f, a0 + sweep * t);
        b.stroke();
      }
      const a = a0 + sweep * clamp(o.level);
      b.lineCap = 'round';
      for (const [c, off] of [['rgba(0,0,0,0.3)', 0.05], ['#16171a', 0]]) {
        b.strokeStyle = c;
        b.lineWidth = D * 0.1;
        b.beginPath();
        b.moveTo(-Math.cos(a) * D * 0.18 + off * D, -Math.sin(a) * D * 0.18 + off * D);
        b.lineTo(Math.cos(a) * D * 0.66 + off * D, Math.sin(a) * D * 0.66 + off * D);
        b.stroke();
      }
      ellipse(b, 0, 0, D * 0.13, D * 0.13);
      b.fillStyle = '#16171a';
      b.fill();
      gloss(b, -D * 0.3, -D * 0.4, D * 0.45, D * 0.16, -0.6, 0.85);
    }, { blur: 0.035, dx: 0.02, dy: 0.03, a: 0.6 }, 1.1);
  }, { blur: 0.06, dx: 0.028, dy: 0.04, a: 0.5 });
}, { group: 'prop', steps: [{ level: 1 }, { level: 0.5 }, { level: 0.05 }] });

// Pedal bin with a black liner. o.level 0..1 = how full of scraps.
register('prop_bin', (ctx, s, o) => {
  const level = clamp(o.level);
  layer(ctx, s, (g) => {
    const R = s * 0.47;
    // Grey tub under the liner
    ellipse(g, 0, 0, R, R);
    g.fillStyle = diag(g, R, [0, '#9aa3a0'], [0.5, '#69716e'], [1, '#3a403e']);
    g.fill();
    ring(g, R * 0.98, R * 0.04, 0.8, 0.45);
    // Liner folded over the rim
    blobPath(g, 0, 0, R * 0.945, R * 0.945, o.rnd, 0.03, 26);
    g.fillStyle = diag(g, R, [0, '#4b4d52'], [0.5, '#26272a'], [1, '#111214']);
    g.fill();
    g.save();
    g.clip();
    for (let i = 0; i < 46; i++) {
      // Plastic pleats running over the edge, each with its own glint
      const a = (i / 46) * TAU + o.rnd() * 0.1, lit = 0.5 + 0.5 * Math.cos(a + Math.PI * 0.75);
      g.strokeStyle = i % 2 ? `rgba(235,240,250,${0.08 + lit * 0.5 * o.rnd()})` : 'rgba(0,0,0,0.5)';
      g.lineWidth = s * (0.004 + o.rnd() * 0.009);
      g.beginPath();
      g.moveTo(Math.cos(a) * R * 0.74, Math.sin(a) * R * 0.74);
      g.quadraticCurveTo(Math.cos(a + 0.07) * R * 0.86, Math.sin(a + 0.07) * R * 0.86, Math.cos(a + 0.02) * R * 0.95, Math.sin(a + 0.02) * R * 0.95);
      g.stroke();
    }
    g.restore();
    // Opening
    const I = R * 0.77;
    ellipse(g, 0, 0, I, I);
    g.fillStyle = diag(g, I, [0, '#050506'], [0.6, '#131416'], [1, '#33353a']);
    g.fill();
    g.save();
    g.clip();
    creases(g, I * 1.8, I * 1.8, 50, o.rnd, 0.016);
    if (level > 0.02) {
      // Scraps rise and spread as the bin fills
      const P = I * lerp(0.55, 1, level);
      shade(g, P * 0.05, P * 0.08, P * 1.15, P * 1.15, 0.8);
      scatter(Math.round(30 + 60 * level), o.rnd, P * 0.92, P * 0.92, (x, y, rot, i) => {
        const k = i % 6, r = s * (0.03 + o.rnd() * 0.03);
        shade(g, x + r * 0.2, y + r * 0.3, r * 1.3, r * 1.2, 0.5);
        g.save();
        g.translate(x, y);
        g.rotate(rot);
        if (k === 0) {
          // Crumpled tissue
          blobPath(g, 0, 0, r * 1.25, r, o.rnd, 0.28, 9);
          g.fillStyle = '#ddd8cc';
          g.fill();
          g.clip();
          creases(g, r * 2.4, r * 2, 7, o.rnd, 0.2);
        } else if (k === 1) {
          // Banana-leaf scrap
          blobPath(g, 0, 0, r * 1.4, r * 0.6, o.rnd, 0.2, 9);
          g.fillStyle = lin(g, 0, -r * 0.6, 0, r * 0.6, [0, '#6f9a45'], [1, '#33551f']);
          g.fill();
        } else if (k === 2) {
          // Egg shell
          ellipse(g, 0, 0, r * 0.8, r * 0.62);
          g.fillStyle = rad(g, r * 0.1, r * 0.1, 0, 0, 0, r * 0.8, [0, '#a98668'], [0.75, '#d9b18c'], [1, '#f3dcc2']);
          g.fill();
        } else if (k === 3) {
          // Burnt lump
          blobPath(g, 0, 0, r, r * 0.8, o.rnd, 0.25, 9);
          g.fillStyle = col(vary([52, 32, 20], o.rnd, 0.2));
          g.fill();
          gloss(g, -r * 0.3, -r * 0.3, r * 0.3, r * 0.15, 0, 0.35);
        } else if (k === 4) {
          // Onion skin
          blobPath(g, 0, 0, r, r * 0.55, o.rnd, 0.3, 8);
          g.fillStyle = 'rgba(168,84,74,0.9)';
          g.fill();
          gloss(g, 0, -r * 0.2, r * 0.6, r * 0.12, 0, 0.5);
        } else {
          // Chilli stub or orange peel
          blobPath(g, 0, 0, r * 0.95, r * 0.35, o.rnd, 0.2, 8);
          g.fillStyle = o.rnd() > 0.5 ? '#b5281a' : '#cf8420';
          g.fill();
          gloss(g, -r * 0.2, -r * 0.1, r * 0.4, r * 0.09, 0, 0.6);
        }
        g.restore();
      }, 0.6);
      // Grime and gloom, so it reads as rubbish and not as salad
      g.fillStyle = 'rgba(44,32,18,0.36)';
      g.fillRect(-I, -I, I * 2, I * 2);
    }
    shade(g, -I * 0.6, -I * 0.6, I * 0.9, I * 0.5, 0.75, -0.78);
    ellipse(g, 0, 0, I, I);
    bevel(g, I * 0.12, I, 0.05, 0.75, true);
    g.restore();
    ring(g, I, s * 0.012, 0.4, 0.7, true);
    gloss(g, -R * 0.62, -R * 0.62, R * 0.22, R * 0.04, -0.78, 0.6);
  }, { blur: 0.06, dx: 0.028, dy: 0.04, a: 0.5 });
}, { group: 'prop', steps: [{ level: 0 }, { level: 0.5 }, { level: 1 }] });

// Chrome service bell on a black base.
register('prop_bell', (ctx, s) => {
  layer(ctx, s, (g) => {
    const B = s * 0.45, R = s * 0.37;
    ellipse(g, 0, 0, B, B);
    g.fillStyle = diag(g, B, [0, '#56585b'], [0.5, '#1f2022'], [1, '#08080a']);
    g.fill();
    ring(g, B * 0.97, B * 0.04, 0.7, 0.3);
    layer(g, s * 0.8, (q) => {
      // Dome: bright sky top-left, dark kitchen band, warm counter bounce at the bottom-right
      ellipse(q, 0, 0, R, R);
      q.fillStyle = rad(q, -R * 0.32, -R * 0.36, R * 0.04, 0, 0, R, [0, '#ffffff'], [0.22, '#e4e8eb'], [0.5, '#9da4aa'], [0.7, '#4e5358'], [0.84, '#888e93'], [0.95, '#d8d2c4'], [1, '#6b6a66']);
      q.fill();
      spin(q, R, 0.35);
      ring(q, R * 0.97, R * 0.04, 0.9, 0.55);
      ring(q, R * 0.72, R * 0.02, 0.35, 0.15, true);
      // Window reflected in the chrome
      q.save();
      q.rotate(-0.78);
      for (const x of [-0.13, 0.13]) {
        roundRect(q, (x - 0.1) * R, -R * 0.74, R * 0.2, R * 0.24, R * 0.04);
        q.fillStyle = lin(q, 0, -R * 0.74, 0, -R * 0.5, [0, 'rgba(255,255,255,0.95)'], [1, 'rgba(255,255,255,0.3)']);
        q.fill();
      }
      q.restore();
      gloss(q, R * 0.5, R * 0.56, R * 0.3, R * 0.07, -0.78, 0.75);
      // Plunger
      layer(q, s * 0.3, (p) => {
        const k = s * 0.075;
        ellipse(p, 0, 0, k * 1.35, k * 1.35);
        p.fillStyle = diag(p, k * 1.35, [0, '#dfe2e4'], [1, '#4f5459']);
        p.fill();
        ellipse(p, 0, 0, k, k);
        p.fillStyle = rad(p, -k * 0.35, -k * 0.4, k * 0.05, 0, 0, k, [0, '#ffffff'], [0.35, '#c9ced1'], [0.75, '#6d7377'], [1, '#a9aeb1']);
        p.fill();
        gloss(p, -k * 0.35, -k * 0.4, k * 0.35, k * 0.2, -0.7, 1);
      }, { blur: 0.12, dx: 0.07, dy: 0.1, a: 0.65 }, 2);
    }, { blur: 0.06, dx: 0.03, dy: 0.045, a: 0.7 }, 1.3);
  }, { blur: 0.06, dx: 0.03, dy: 0.045, a: 0.5 });
}, { group: 'prop' });

// Stack of clean plates. o.amount 0..1 = how many are left; at 0 only the rack shows.
register('prop_plates', (ctx, s, o) => {
  layer(ctx, s, (g) => {
    const n = Math.round(clamp(o.amount) * 8), r = s * 0.385, bx = s * 0.045, by = s * 0.05;
    // Wire rack
    g.lineCap = 'round';
    for (const [lw, c, d] of [[0.026, '#54595d', 0.004], [0.017, '#c9ced1', 0], [0.005, '#ffffff', -0.004]]) {
      g.lineWidth = s * lw;
      g.strokeStyle = c;
      g.beginPath();
      for (let i = -3; i <= 3; i++) {
        const y = i * s * 0.115 + d * s, hw = Math.sqrt(Math.max(0, (s * 0.42) ** 2 - y * y));
        g.moveTo(-hw, y);
        g.lineTo(hw, y);
      }
      g.stroke();
      ellipse(g, d * s, d * s, s * 0.44, s * 0.44);
      g.stroke();
    }
    // Each plate sits a little up-left of the one below, so the stack shows its height
    for (let i = 0; i < n; i++) miniPlate(g, bx - i * s * 0.0125 + (o.rnd() - 0.5) * s * 0.006, by - i * s * 0.0145, r, o.rnd, false);
  }, { blur: 0.045, dx: 0.02, dy: 0.03, a: 0.45 });
}, { group: 'prop', steps: [{ amount: 0 }, { amount: 0.4 }, { amount: 1 }] });

// Bulldog clip that holds a docket to the rail. Drawn about s wide, s * 0.6 tall.
register('prop_docket_clip', (ctx, s) => {
  layer(ctx, s, (g) => {
    const w = s * 0.86;
    // Sprung wire arms folded flat
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (const [lw, c, d] of [[0.05, '#5a5f63', 0], [0.034, '#cdd2d5', -0.004], [0.01, '#ffffff', -0.014]]) {
      g.lineWidth = s * lw;
      g.strokeStyle = c;
      g.beginPath();
      g.moveTo(-w * 0.2 + d * s, s * 0.02);
      g.lineTo(-w * 0.13 + d * s, -s * 0.26);
      g.quadraticCurveTo(0, -s * 0.36 + d * s, w * 0.13 + d * s, -s * 0.26);
      g.lineTo(w * 0.2 + d * s, s * 0.02);
      g.stroke();
    }
    // Folded steel jaw
    layer(g, s, (q) => {
      q.beginPath();
      q.moveTo(-w * 0.42, -s * 0.07);
      q.lineTo(w * 0.42, -s * 0.07);
      q.quadraticCurveTo(w * 0.47, -s * 0.06, w * 0.48, 0);
      q.lineTo(w * 0.5, s * 0.21);
      q.lineTo(-w * 0.5, s * 0.21);
      q.lineTo(-w * 0.48, 0);
      q.quadraticCurveTo(-w * 0.47, -s * 0.06, -w * 0.42, -s * 0.07);
      q.closePath();
      q.fillStyle = lin(q, 0, -s * 0.07, 0, s * 0.21, [0, '#5b5e62'], [0.14, '#dfe3e6'], [0.3, '#8d9398'], [0.62, '#5b6065'], [0.85, '#3f4347'], [1, '#777c80']);
      q.fill();
      q.save();
      q.clip();
      texture(q, -w / 2, -s * 0.1, w, s * 0.35, noiseTex(512, 11, 256, 1.2, 1), 0.22, 'overlay');
      gloss(q, -w * 0.22, -s * 0.012, w * 0.3, s * 0.02, 0, 0.9);
      gloss(q, w * 0.25, s * 0.09, w * 0.16, s * 0.04, -0.5, 0.35);
      // Lip that bites the paper
      q.fillStyle = 'rgba(0,0,0,0.45)';
      q.fillRect(-w / 2, s * 0.17, w, s * 0.012);
      q.restore();
    }, { blur: 0.03, dx: 0.01, dy: 0.02, a: 0.5 }, 1.1);
  }, { blur: 0.05, dx: 0.02, dy: 0.04, a: 0.45 });
}, { group: 'prop' });

// ---------- shop pictures ----------
const RM_NOTES = [[52, 98, 168], [62, 138, 78], [186, 52, 48], [214, 128, 44]]; // ringgit colours only: no design, no text

// Heat lamp: a steel hood over the pass, its elements throwing warm light on the plates below.
register('prop_heatlamp', (ctx, s, o) => {
  layer(ctx, s, (g) => {
    const w = s * 0.94, h = s * 0.84; // the hood covers the top edge
    // The pass under the lamp
    roundRect(g, -w / 2, -h / 2, w, h, s * 0.05);
    g.fillStyle = diag(g, w / 2, [0, '#8d9296'], [0.5, '#6b7074'], [1, '#3f4346']);
    g.fill();
    g.save();
    g.clip();
    texture(g, -w / 2, -h / 2, w, h, noiseTex(512, 11, 256, 1.2, 1), 0.2, 'overlay');
    miniPlate(g, -s * 0.2, s * 0.19, s * 0.19, o.rnd, false);
    miniPlate(g, s * 0.22, s * 0.2, s * 0.19, o.rnd, false);
    paint(g, 'ayam_goreng', -s * 0.2, s * 0.19, s * 0.31);
    paint(g, 'mee_goreng', s * 0.22, s * 0.2, s * 0.32);
    // Light pool: hottest right under the hood
    for (const x of [-0.2, 0.22]) {
      g.globalCompositeOperation = 'overlay';
      g.fillStyle = rad(g, x * s, s * 0.08, 0, x * s, s * 0.12, s * 0.42, [0, 'rgba(255,170,60,0.8)'], [0.5, 'rgba(255,120,24,0.5)'], [1, 'rgba(255,90,0,0)']);
      g.fillRect(-w / 2, -h / 2, w, h);
      g.globalCompositeOperation = 'screen';
      g.fillStyle = rad(g, x * s, s * 0.02, 0, x * s, s * 0.06, s * 0.36, [0, 'rgba(255,140,40,0.5)'], [1, 'rgba(255,80,0,0)']);
      g.fillRect(-w / 2, -h / 2, w, h);
    }
    g.restore();
    roundRect(g, -w / 2, -h / 2, w, h, s * 0.05);
    bevel(g, s * 0.016, w / 2, 0.7, 0.5);
    // Hood
    layer(g, s, (q) => {
      const hw = s * 0.98, hh = s * 0.3, y = -s * 0.36;
      roundRect(q, -hw / 2, y, hw, hh + s * 0.055, s * 0.05);
      q.fillStyle = '#2a1408';
      q.fill();
      // Glowing elements along the open lip
      for (const [lw, c] of [[0.05, 'rgba(255,96,10,0.55)'], [0.03, '#ff8a1e'], [0.012, '#fff0b8']]) {
        q.lineCap = 'round';
        q.lineWidth = s * lw;
        q.strokeStyle = c;
        q.beginPath();
        q.moveTo(-hw * 0.44, y + hh + s * 0.024);
        q.lineTo(hw * 0.44, y + hh + s * 0.024);
        q.stroke();
      }
      roundRect(q, -hw / 2, y, hw, hh, s * 0.05);
      q.fillStyle = lin(q, 0, y, 0, y + hh, [0, '#878d92'], [0.18, '#f3f5f6'], [0.42, '#b4babe'], [0.75, '#7a8085'], [1, '#a9886a']);
      q.fill();
      q.save();
      q.clip();
      texture(q, -hw / 2, y, hw, hh, noiseTex(512, 11, 256, 1.2, 1), 0.25, 'overlay');
      gloss(q, -hw * 0.25, y + hh * 0.2, hw * 0.3, hh * 0.09, 0, 0.9);
      // Vent slots
      for (let i = -4; i <= 4; i++) {
        roundRect(q, i * s * 0.085 - s * 0.028, y + hh * 0.52, s * 0.056, s * 0.018, s * 0.009);
        q.fillStyle = '#25282a';
        q.fill();
        q.fillStyle = 'rgba(255,255,255,0.5)';
        q.fillRect(i * s * 0.085 - s * 0.022, y + hh * 0.52 + s * 0.019, s * 0.044, s * 0.004);
      }
      q.restore();
      roundRect(q, -hw / 2, y, hw, hh, s * 0.05);
      bevel(q, s * 0.014, hw / 2, 0.9, 0.5);
    }, { blur: 0.05, dx: 0.02, dy: 0.05, a: 0.6 }, 1.2);
  }, { blur: 0.05, dx: 0.022, dy: 0.035, a: 0.5 });
}, { group: 'prop' });

// Wall fan: wire guard, blades blurred by speed.
register('prop_fan', (ctx, s, o) => {
  layer(ctx, s, (g) => {
    const R = s * 0.47;
    ellipse(g, 0, 0, R, R);
    g.fillStyle = rad(g, 0, 0, R * 0.1, 0, 0, R, [0, 'rgba(38,48,54,0.9)'], [1, 'rgba(62,74,80,0.82)']);
    g.fill();
    // Each blade is a stack of faint copies, turned a little further each time
    const blade = [70, 150, 170], steps = 22;
    g.save();
    g.rotate(o.rnd() * TAU);
    for (let b = 0; b < 3; b++) for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      g.save();
      g.rotate((b / 3) * TAU + t * 1.25);
      g.beginPath();
      g.moveTo(R * 0.12, -R * 0.1);
      g.bezierCurveTo(R * 0.4, -R * 0.42, R * 0.84, -R * 0.4, R * 0.87, -R * 0.08);
      g.bezierCurveTo(R * 0.88, R * 0.16, R * 0.45, R * 0.14, R * 0.12, R * 0.12);
      g.closePath();
      g.fillStyle = col(tone(blade, lerp(-0.25, 0.45, t)), 0.05 + 0.1 * Math.sin(t * Math.PI));
      g.fill();
      g.restore();
    }
    g.restore();
    if (g.createConicGradient) { // light catching the spinning disc
      const c = g.createConicGradient(-2.6, 0, 0);
      for (const [t, a] of [[0, 0], [0.07, 0.42], [0.16, 0], [0.5, 0], [0.58, 0.25], [0.66, 0], [1, 0]]) c.addColorStop(t, `rgba(255,255,255,${a})`);
      g.fillStyle = c;
      ellipse(g, 0, 0, R * 0.87, R * 0.87);
      g.fill();
    }
    // Guard wires: swept spokes and three hoops, dark side first
    for (const [lw, c, d] of [[0.013, 'rgba(18,24,28,0.7)', 0.006], [0.009, '#d6dcdf', 0], [0.003, '#ffffff', -0.002]]) {
      g.lineWidth = s * lw;
      g.strokeStyle = c;
      g.beginPath();
      for (let i = 0; i < 30; i++) {
        const a = (i / 30) * TAU, k = a + 0.34;
        g.moveTo(Math.cos(a) * R * 0.24 + d * s, Math.sin(a) * R * 0.24 + d * s);
        g.quadraticCurveTo(Math.cos(a + 0.08) * R * 0.65 + d * s, Math.sin(a + 0.08) * R * 0.65 + d * s, Math.cos(k) * R * 0.96 + d * s, Math.sin(k) * R * 0.96 + d * s);
      }
      g.stroke();
      for (const r of [0.48, 0.74]) { ellipse(g, d * s, d * s, R * r, R * r); g.stroke(); }
    }
    ellipse(g, 0, 0, R * 0.965, R * 0.965);
    g.lineWidth = R * 0.075;
    g.strokeStyle = diag(g, R, ...STEEL);
    g.stroke();
    ring(g, R * 0.99, R * 0.03, 0.9, 0.5);
    // Badge plate in the middle
    layer(g, s * 0.4, (q) => {
      const k = R * 0.27;
      ellipse(q, 0, 0, k, k);
      q.fillStyle = diag(q, k, [0, '#8fd0dc'], [0.5, '#3f8ea0'], [1, '#1d4f5c']);
      q.fill();
      ring(q, k * 0.96, k * 0.1, 0.9, 0.45);
      ellipse(q, 0, 0, k * 0.55, k * 0.55);
      q.fillStyle = diag(q, k * 0.55, ...STEEL);
      q.fill();
      spin(q, k * 0.55, 0.4);
      gloss(q, -k * 0.42, -k * 0.48, k * 0.42, k * 0.16, -0.75, 0.95);
    }, { blur: 0.08, dx: 0.04, dy: 0.06, a: 0.6 }, 1.4);
  }, { blur: 0.06, dx: 0.035, dy: 0.05, a: 0.5 });
}, { group: 'prop' });

function note(g, x, y, w, h, rot, c, rnd) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  layer(g, Math.max(w, h), (q) => {
    q.beginPath();
    q.moveTo(-w / 2, -h * 0.46);
    q.quadraticCurveTo(0, -h * 0.56, w / 2, -h * 0.45);
    q.lineTo(w * 0.49, h * 0.47);
    q.quadraticCurveTo(0, h * 0.4, -w * 0.49, h * 0.48);
    q.closePath();
    q.fillStyle = lin(q, -w / 2, 0, w / 2, 0, [0, col(tone(c, 0.42))], [0.46, col(tone(c, 0.08))], [0.52, col(tone(c, -0.3))], [0.62, col(tone(c, 0.22))], [1, col(tone(c, -0.12))]);
    q.fill();
    q.save();
    q.clip();
    texture(q, -w / 2, -h / 2, w, h, noiseTex(256, 31, 6, 6, 1.4), 0.3, 'soft-light');
    ellipse(q, -w * 0.24, 0, h * 0.26, h * 0.3);
    q.fillStyle = col(tone(c, 0.65), 0.55);
    q.fill();
    creases(q, w, h, 5, rnd, 0.14);
    q.restore();
  }, { blur: 0.05, dx: 0.025, dy: 0.035, a: 0.5 }, 1.4);
  g.restore();
}

// Tip jar from above: thick glass, coins at the bottom, a few folded notes poking out.
register('prop_tipjar', (ctx, s, o) => {
  layer(ctx, s, (g) => {
    const R = s * 0.45;
    ellipse(g, 0, 0, R, R);
    g.fillStyle = diag(g, R, [0, 'rgba(236,246,249,0.92)'], [0.5, 'rgba(158,182,190,0.85)'], [1, 'rgba(96,120,130,0.92)']);
    g.fill();
    const I = R * 0.84;
    ellipse(g, 0, 0, I, I);
    g.fillStyle = rad(g, R * 0.15, R * 0.2, 0, 0, 0, I, [0, '#6f6a58'], [1, '#2c3032']);
    g.fill();
    g.save();
    ellipse(g, 0, 0, I, I);
    g.clip();
    scatter(64, o.rnd, I * 0.88, I * 0.88, (x, y, rot, i) => {
      const r = s * (0.05 + o.rnd() * 0.016), gold = i % 3 !== 0, c = gold ? [214, 164, 62] : [190, 196, 200];
      shade(g, x + r * 0.2, y + r * 0.28, r * 1.25, r * 1.25, 0.6);
      g.save();
      g.translate(x, y);
      ellipse(g, 0, 0, r, r * (0.78 + o.rnd() * 0.22), rot);
      g.fillStyle = diag(g, r, [0, col(tone(c, 0.6))], [0.5, col(c)], [1, col(tone(c, -0.5))]);
      g.fill();
      g.lineWidth = r * 0.12;
      g.strokeStyle = col(tone(c, -0.4), 0.7);
      ellipse(g, 0, 0, r * 0.74, r * 0.62, rot);
      g.stroke();
      gloss(g, -r * 0.35, -r * 0.35, r * 0.4, r * 0.18, -0.7, 0.95);
      g.restore();
    });
    ellipse(g, 0, 0, I, I);
    bevel(g, s * 0.09, I, 0.1, 0.6, true);
    g.restore();
    note(g, -s * 0.11, -s * 0.1, s * 0.4, s * 0.17, -0.75, RM_NOTES[0], o.rnd);
    note(g, s * 0.14, -s * 0.03, s * 0.36, s * 0.16, 0.95, RM_NOTES[1], o.rnd);
    note(g, -s * 0.02, s * 0.14, s * 0.36, s * 0.16, 0.18, RM_NOTES[2], o.rnd);
    // Rolled glass lip
    ellipse(g, 0, 0, R * 0.92, R * 0.92);
    g.lineWidth = R * 0.13;
    g.strokeStyle = diag(g, R, [0, 'rgba(255,255,255,0.9)'], [0.4, 'rgba(196,216,223,0.6)'], [0.7, 'rgba(120,146,156,0.65)'], [1, 'rgba(226,240,245,0.85)']);
    g.stroke();
    ring(g, R * 0.99, R * 0.025, 1, 0.45);
    ring(g, R * 0.85, R * 0.03, 0.95, 0.5, true);
    g.lineCap = 'round';
    g.lineWidth = R * 0.045;
    g.strokeStyle = 'rgba(255,255,255,0.95)';
    g.beginPath();
    g.arc(0, 0, R * 0.92, Math.PI * 1.08, Math.PI * 1.42);
    g.stroke();
    g.lineWidth = R * 0.03;
    g.beginPath();
    g.arc(0, 0, R * 0.93, 0.15, 0.7);
    g.stroke();
  }, { blur: 0.06, dx: 0.03, dy: 0.045, a: 0.5 });
}, { group: 'prop' });

// One rubber glove lying flat, fingers up. k = its length.
function glove(g, x, y, k, rot, flip) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(flip, 1);
  layer(g, k, (q) => {
    const c = [240, 190, 40];
    q.lineCap = 'round';
    q.lineJoin = 'round';
    const fingers = [[-0.115, -0.12, -0.17, -0.36], [-0.035, -0.14, -0.05, -0.45], [0.045, -0.13, 0.06, -0.43], [0.12, -0.1, 0.16, -0.33], [-0.12, 0.08, -0.29, -0.1]];
    const hand = (dx, dy, grow, fill) => {
      q.strokeStyle = q.fillStyle = fill;
      q.lineWidth = k * (0.088 + grow);
      for (const [x0, y0, x1, y1] of fingers) {
        q.beginPath();
        q.moveTo(x0 * k + dx, y0 * k + dy);
        q.lineTo(x1 * k + dx, y1 * k + dy);
        q.stroke();
      }
      q.beginPath();
      q.moveTo(-k * 0.155 + dx, -k * 0.13 + dy);
      q.lineTo(k * 0.16 + dx, -k * 0.12 + dy);
      q.quadraticCurveTo(k * 0.18 + dx, k * 0.1 + dy, k * 0.13 + dx, k * 0.2 + dy);
      q.lineTo(k * 0.17 + dx, k * 0.47 + dy);
      q.lineTo(-k * 0.17 + dx, k * 0.47 + dy);
      q.lineTo(-k * 0.13 + dx, k * 0.2 + dy);
      q.closePath();
      q.fill();
    };
    hand(0, 0, 0, diag(q, k * 0.5, [0, col(tone(c, 0.35))], [0.5, col(c)], [1, col(tone(c, -0.35))]));
    // Creases between fingers, across the palm and at the wrist
    q.lineWidth = k * 0.012;
    q.strokeStyle = 'rgba(120,70,0,0.5)';
    q.beginPath();
    for (const fx of [-0.075, 0.005, 0.085]) { q.moveTo(fx * k, -k * 0.15); q.lineTo(fx * k * 0.9, -k * 0.05); }
    q.moveTo(-k * 0.1, k * 0.06);
    q.quadraticCurveTo(0, k * 0.0, k * 0.11, k * 0.05);
    for (const wy of [0.21, 0.25]) { q.moveTo(-k * 0.12, wy * k); q.quadraticCurveTo(0, (wy + 0.02) * k, k * 0.12, wy * k); }
    q.stroke();
    for (const [x0, y0, x1, y1] of fingers) {
      gloss(q, lerp(x0, x1, 0.6) * k - k * 0.012, lerp(y0, y1, 0.6) * k, k * 0.09, k * 0.016, Math.atan2(y1 - y0, x1 - x0), 0.85);
    }
    gloss(q, -k * 0.05, -k * 0.02, k * 0.08, k * 0.04, -0.7, 0.6);
    // Rolled cuff
    roundRect(q, -k * 0.185, k * 0.42, k * 0.37, k * 0.07, k * 0.03);
    q.fillStyle = lin(q, 0, k * 0.42, 0, k * 0.49, [0, col(tone(c, 0.5))], [0.5, col(c)], [1, col(tone(c, -0.4))]);
    q.fill();
  }, { blur: 0.04, dx: 0.025, dy: 0.035, a: 0.55 }, 1.3);
  g.restore();
}

// Adik's kit: a folded striped apron with rubber gloves on top.
register('prop_apron', (ctx, s, o) => {
  layer(ctx, s, (g) => {
    const cloth = [46, 74, 112], w = s * 0.82, h = s * 0.74;
    // Waist ties trail out from under the fold
    g.lineCap = 'round';
    for (const [lw, c] of [[0.05, col(tone(cloth, -0.5))], [0.038, '#d9d3c4'], [0.008, 'rgba(255,255,255,0.8)']]) {
      g.lineWidth = s * lw;
      g.strokeStyle = c;
      g.beginPath();
      g.moveTo(-w * 0.3, h * 0.35);
      g.bezierCurveTo(-s * 0.46, s * 0.3, -s * 0.44, s * 0.48, -s * 0.18, s * 0.45);
      g.moveTo(w * 0.35, h * 0.3);
      g.bezierCurveTo(s * 0.5, s * 0.3, s * 0.44, s * 0.47, s * 0.2, s * 0.46);
      g.stroke();
    }
    // Three layers of cloth: the fold on the lower edge shows the thickness
    for (let i = 0; i < 3; i++) {
      layer(g, s, (q) => {
        const y = (2 - i) * s * 0.022;
        roundRect(q, -w / 2 + i * s * 0.006, -h / 2 + y, w - i * s * 0.012, h, s * 0.045);
        q.fillStyle = diag(q, w / 2, [0, col(tone(cloth, 0.3))], [0.5, col(cloth)], [1, col(tone(cloth, -0.4))]);
        q.fill();
        q.save();
        q.clip();
        for (let x = -w / 2; x < w / 2; x += s * 0.075) { // butcher's stripes
          q.fillStyle = 'rgba(232,228,214,0.78)';
          q.fillRect(x, -h / 2, s * 0.018, h + s * 0.1);
        }
        texture(q, -w / 2, -h / 2, w, h + s * 0.05, noiseTex(256, 41, 2, 2, 1.6), 0.28, 'overlay');
        creases(q, w, h, 8, o.rnd, 0.035);
        // Soft valley where it was folded in half
        q.fillStyle = lin(q, 0, -s * 0.05, 0, s * 0.05, [0, 'rgba(0,0,0,0)'], [0.48, 'rgba(0,0,10,0.3)'], [0.52, 'rgba(255,255,255,0.25)'], [1, 'rgba(255,255,255,0)']);
        q.fillRect(-w / 2, -s * 0.05, w, s * 0.1);
        q.restore();
        roundRect(q, -w / 2 + i * s * 0.006, -h / 2 + y, w - i * s * 0.012, h, s * 0.045);
        bevel(q, s * 0.014, w / 2, 0.45, 0.4);
      }, { blur: 0.02, dx: 0.006, dy: 0.012, a: 0.5 }, 1.15);
    }
    glove(g, s * 0.13, -s * 0.01, s * 0.66, 0.42, -1);
    glove(g, -s * 0.12, s * 0.0, s * 0.66, -0.3, 1);
  }, { blur: 0.05, dx: 0.025, dy: 0.04, a: 0.5 });
}, { group: 'prop' });
