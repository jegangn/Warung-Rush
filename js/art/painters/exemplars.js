// Reference painters. They set the quality bar and the house style: copy their structure.
// Recipe for a convincing piece of food:
//   1. layer() so the whole thing gets one soft drop shadow
//   2. base shape with blobPath (never a perfect circle) and a gradient
//   3. many small seeded marks for texture (scatter)
//   4. dome() for volume
//   5. two or three gloss() glints if it is wet, oily or glazed
import { register } from '../registry.js';
import { TAU, col, mix, tone, vary, clamp, lerp, cooked, blobPath, roundRect, ellipse, gloss, shade, dome, layer, scatter, noiseTex, texture, strand, curl } from '../paint.js';

// ---------- surfaces ----------
// Brushed stainless steel counter. o.w / o.h = size in px (defaults to s).
register('counter_steel', (ctx, s, o) => {
  const w = o.w || s, h = o.h || s;
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  g.addColorStop(0, '#8d9399');
  g.addColorStop(0.5, '#a9aeb3');
  g.addColorStop(1, '#7c8187');
  ctx.fillStyle = g;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  texture(ctx, -w / 2, -h / 2, w, h, noiseTex(512, 11, 256, 1.2, 1), 0.16, 'overlay');
  texture(ctx, -w / 2, -h / 2, w, h, noiseTex(512, 12, 170, 170, 1.2), 0.3, 'soft-light');
  // Wide soft reflections of the ceiling lights.
  gloss(ctx, -w * 0.25, -h * 0.3, w * 0.5, h * 0.25, -0.15, 0.22);
  gloss(ctx, w * 0.3, h * 0.2, w * 0.4, h * 0.18, -0.15, 0.12);
}, { group: 'surface' });

// End-grain-free wooden chopping board with knife scars.
register('board_wood', (ctx, s, o) => {
  const w = o.w || s * 0.95, h = o.h || s * 0.7;
  layer(ctx, Math.max(w, h), (g) => {
    roundRect(g, -w / 2, -h / 2, w, h, Math.min(w, h) * 0.06);
    const lg = g.createLinearGradient(0, -h / 2, 0, h / 2);
    lg.addColorStop(0, '#c99a62');
    lg.addColorStop(1, '#b07f49');
    g.fillStyle = lg;
    g.fill();
    g.save();
    g.clip();
    texture(g, -w / 2, -h / 2, w, h, noiseTex(512, 21, 256, 5, 1.3), 0.3, 'overlay');
    texture(g, -w / 2, -h / 2, w, h, noiseTex(512, 23, 512, 22, 1.5), 0.28, 'soft-light');
    texture(g, -w / 2, -h / 2, w, h, noiseTex(512, 22, 120, 120, 1.2), 0.25, 'soft-light');
    for (let i = 0; i < 26; i++) {
      const x = (o.rnd() - 0.5) * w * 0.8, y = (o.rnd() - 0.5) * h * 0.8;
      const a = (o.rnd() - 0.5) * 1.2, len = w * (0.04 + o.rnd() * 0.12);
      g.strokeStyle = `rgba(60,35,15,${0.12 + o.rnd() * 0.15})`;
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      g.stroke();
      g.strokeStyle = 'rgba(255,235,200,0.18)';
      g.beginPath();
      g.moveTo(x, y + 1);
      g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len + 1);
      g.stroke();
    }
    // Bevel: light top-left edge, dark bottom-right.
    g.lineWidth = Math.max(2, h * 0.025);
    g.strokeStyle = 'rgba(255,240,210,0.35)';
    roundRect(g, -w / 2 + 2, -h / 2 + 2, w, h, Math.min(w, h) * 0.06);
    g.stroke();
    g.strokeStyle = 'rgba(50,25,5,0.35)';
    roundRect(g, -w / 2 - 2, -h / 2 - 2, w, h, Math.min(w, h) * 0.06);
    g.stroke();
    g.restore();
  }, { blur: 0.03, dx: 0.012, dy: 0.02, a: 0.5 }, 1.2);
}, { group: 'surface' });

// Steel ingredient tray (gastronorm). Food is drawn on top by the caller.
register('tray_steel', (ctx, s) => {
  const w = s * 0.92, h = s * 0.92, r = s * 0.1;
  layer(ctx, s, (g) => {
    roundRect(g, -w / 2, -h / 2, w, h, r);
    let lg = g.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    lg.addColorStop(0, '#e3e6e8');
    lg.addColorStop(0.5, '#aab0b5');
    lg.addColorStop(1, '#8a9096');
    g.fillStyle = lg;
    g.fill();
    // Sunken inside: dark at the top-left wall (in shadow), lighter at the bottom-right wall.
    const iw = w * 0.84, ih = h * 0.84;
    roundRect(g, -iw / 2, -ih / 2, iw, ih, r * 0.7);
    lg = g.createLinearGradient(-iw / 2, -ih / 2, iw / 2, ih / 2);
    lg.addColorStop(0, '#5d6368');
    lg.addColorStop(0.35, '#8b9197');
    lg.addColorStop(1, '#b9bec3');
    g.fillStyle = lg;
    g.fill();
    g.save();
    g.clip();
    texture(g, -w / 2, -h / 2, w, h, noiseTex(512, 11, 256, 1.2, 1), 0.14, 'overlay');
    shade(g, -iw * 0.35, -ih * 0.4, iw * 0.7, ih * 0.5, 0.3);
    g.restore();
    gloss(g, w * 0.3, -h * 0.44, w * 0.22, h * 0.02, 0, 0.8);
  }, { blur: 0.03, dx: 0.012, dy: 0.02, a: 0.45 }, 1.15);
}, { group: 'surface' });

// ---------- vessels ----------
// Brown plastic plate lined with a banana leaf (nasi lemak, satay).
register('vessel_leaf_plate', (ctx, s, o) => {
  layer(ctx, s, (g) => {
    const R = s * 0.48;
    ellipse(g, 0, 0, R, R);
    let rg = g.createRadialGradient(-R * 0.3, -R * 0.3, R * 0.1, 0, 0, R);
    rg.addColorStop(0, '#9a5a35');
    rg.addColorStop(0.8, '#6f3b20');
    rg.addColorStop(1, '#4e2814');
    g.fillStyle = rg;
    g.fill();
    // Rim ridge
    g.lineWidth = R * 0.05;
    g.strokeStyle = 'rgba(255,220,180,0.25)';
    g.beginPath();
    g.arc(0, 0, R * 0.95, Math.PI * 0.9, Math.PI * 1.7);
    g.stroke();
    g.strokeStyle = 'rgba(0,0,0,0.3)';
    g.beginPath();
    g.arc(0, 0, R * 0.95, -0.1, Math.PI * 0.6);
    g.stroke();
    // Banana leaf: a rounded square, slightly rotated, with veins running one way.
    g.save();
    g.rotate(-0.22);
    const L = R * 0.74;
    blobPath(g, 0, 0, L * 1.12, L * 1.04, o.rnd, 0.05, 16);
    const lg = g.createLinearGradient(-L, -L, L, L);
    lg.addColorStop(0, '#4f9a3a');
    lg.addColorStop(0.5, '#2f7a2a');
    lg.addColorStop(1, '#1f5a22');
    g.fillStyle = lg;
    g.shadowColor = 'rgba(0,0,0,0.4)';
    g.shadowBlur = s * 0.015;
    g.shadowOffsetY = s * 0.006;
    g.fill();
    g.shadowColor = 'transparent';
    g.clip();
    for (let i = -22; i <= 22; i++) {
      const y = (i / 22) * L * 1.2;
      g.strokeStyle = i % 2 ? 'rgba(190,235,140,0.22)' : 'rgba(10,50,15,0.22)';
      g.lineWidth = s * 0.004;
      g.beginPath();
      g.moveTo(-L * 1.3, y);
      g.quadraticCurveTo(0, y + L * 0.05, L * 1.3, y + L * 0.02);
      g.stroke();
    }
    // Waxy sheen bands
    gloss(g, -L * 0.3, -L * 0.45, L * 0.9, L * 0.12, 0.05, 0.3);
    gloss(g, L * 0.2, L * 0.25, L * 0.7, L * 0.08, 0.05, 0.16);
    g.restore();
  });
}, { group: 'vessel' });

// Glass mug seen from above with tea in it. o.level 0..1 = how full, o.foam 0..1 = froth.
register('vessel_glass_mug', (ctx, s, o) => {
  const foam = o.foam ?? 0;
  const tea = o.liquid || [176, 106, 52];
  layer(ctx, s, (g) => {
    const R = s * 0.36;
    // Handle
    g.lineWidth = R * 0.2;
    g.strokeStyle = 'rgba(225,235,240,0.75)';
    g.beginPath();
    g.arc(R * 1.12, 0, R * 0.36, -Math.PI * 0.62, Math.PI * 0.62);
    g.stroke();
    g.lineWidth = R * 0.05;
    g.strokeStyle = 'rgba(255,255,255,0.9)';
    g.beginPath();
    g.arc(R * 1.12, 0, R * 0.42, -Math.PI * 0.55, -Math.PI * 0.1);
    g.stroke();
    // Glass body: thick translucent wall
    ellipse(g, 0, 0, R, R);
    g.fillStyle = 'rgba(214,226,230,0.9)';
    g.fill();
    // Inside: bottom of the glass seen through the liquid
    const inner = R * 0.86;
    ellipse(g, 0, 0, inner, inner);
    g.save();
    g.clip();
    g.fillStyle = '#6f7a80';
    g.fill();
    if (o.level > 0.02) {
      // Liquid surface widens and brightens as the glass fills.
      const lr = inner * lerp(0.72, 1, o.level);
      const rg = g.createRadialGradient(-lr * 0.2, -lr * 0.2, lr * 0.1, 0, 0, lr);
      const top = mix(tone(tea, -0.45), tea, o.level);
      rg.addColorStop(0, col(tone(top, 0.12)));
      rg.addColorStop(1, col(tone(top, -0.25)));
      ellipse(g, 0, 0, lr, lr);
      g.fillStyle = rg;
      g.fill();
      if (foam > 0.02) {
        // Froth: a pale cap of bubbles, thicker in the middle.
        ellipse(g, 0, 0, lr * lerp(0.5, 0.98, foam), lr * lerp(0.5, 0.98, foam));
        g.fillStyle = col(mix(tea, [238, 214, 178], 0.8), 0.85 * clamp(foam * 1.5));
        g.fill();
        scatter(Math.round(260 * foam), o.rnd, lr * 0.95 * lerp(0.5, 1, foam), lr * 0.95 * lerp(0.5, 1, foam), (x, y, _r, _i, edge) => {
          const br = lr * (0.012 + o.rnd() * (edge > 0.7 ? 0.06 : 0.028));
          ellipse(g, x, y, br, br);
          g.fillStyle = col(mix([246, 230, 204], tea, o.rnd() * 0.35), 0.9);
          g.fill();
          g.lineWidth = Math.max(0.5, br * 0.18);
          g.strokeStyle = 'rgba(120,70,30,0.35)';
          g.stroke();
          gloss(g, x - br * 0.3, y - br * 0.3, br * 0.5, br * 0.4, 0, 0.9);
        });
      }
      gloss(g, -lr * 0.35, -lr * 0.4, lr * 0.4, lr * 0.14, -0.7, 0.3);
    }
    // Wall shadow inside, on the lit side
    g.strokeStyle = 'rgba(0,0,0,0.35)';
    g.lineWidth = inner * 0.12;
    g.beginPath();
    g.arc(0, 0, inner, Math.PI * 0.85, Math.PI * 1.75);
    g.stroke();
    g.restore();
    // Rim glints
    g.lineWidth = R * 0.05;
    g.strokeStyle = 'rgba(255,255,255,0.95)';
    g.beginPath();
    g.arc(0, 0, R * 0.94, Math.PI * 1.05, Math.PI * 1.45);
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.5)';
    g.beginPath();
    g.arc(0, 0, R * 0.94, Math.PI * 0.1, Math.PI * 0.3);
    g.stroke();
  }, { blur: 0.06, dx: 0.03, dy: 0.04, a: 0.4 });
}, { group: 'vessel', level: true });

// ---------- appliances ----------
// Carbon-steel wok on a gas ring. o.flame 0..1 draws still flames (the live game animates its own).
register('appliance_wok', (ctx, s, o) => {
  const R = s * 0.46;
  const flame = o.flame ?? 0;
  if (flame > 0) {
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * TAU + o.rnd() * 0.1;
      const len = R * (0.1 + o.rnd() * 0.1) * flame;
      const x = Math.cos(a) * R * 0.98, y = Math.sin(a) * R * 0.98;
      const fg = ctx.createRadialGradient(x, y, 0, x, y, len * 1.6);
      fg.addColorStop(0, 'rgba(170,220,255,0.95)');
      fg.addColorStop(0.4, 'rgba(60,130,255,0.7)');
      fg.addColorStop(1, 'rgba(40,80,255,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * len * 0.5, y + Math.sin(a) * len * 0.5, len, len * 0.5, a, 0, TAU);
      ctx.fill();
    }
  }
  layer(ctx, s, (g) => {
    // Ear handles
    for (const sx of [-1, 1]) {
      g.lineWidth = R * 0.07;
      g.strokeStyle = '#2a2a2c';
      g.beginPath();
      g.arc(sx * R * 0.98, 0, R * 0.16, sx > 0 ? -1.2 : Math.PI - 1.2, sx > 0 ? 1.2 : Math.PI + 1.2);
      g.stroke();
    }
    // Rim
    ellipse(g, 0, 0, R, R);
    let rg = g.createLinearGradient(-R, -R, R, R);
    rg.addColorStop(0, '#77797c');
    rg.addColorStop(0.5, '#3a3b3d');
    rg.addColorStop(1, '#1c1c1e');
    g.fillStyle = rg;
    g.fill();
    // Bowl: seasoned black centre, bluish steel toward the rim
    const B = R * 0.93;
    ellipse(g, 0, 0, B, B);
    rg = g.createRadialGradient(R * 0.08, R * 0.1, B * 0.05, 0, 0, B);
    rg.addColorStop(0, '#0f0e0d');
    rg.addColorStop(0.55, '#1d1b1a');
    rg.addColorStop(0.85, '#3b3c40');
    rg.addColorStop(1, '#55585d');
    g.fillStyle = rg;
    g.fill();
    g.save();
    g.clip();
    // Hammer marks and patina
    scatter(140, o.rnd, B, B, (x, y) => {
      ellipse(g, x, y, B * 0.035, B * 0.03, o.rnd() * 3);
      g.fillStyle = `rgba(${o.rnd() > 0.5 ? '255,255,255' : '0,0,0'},0.035)`;
      g.fill();
    });
    // Curved sheen on the lit wall, oil shimmer near the centre
    g.strokeStyle = 'rgba(255,255,255,0.13)';
    g.lineWidth = B * 0.16;
    g.beginPath();
    g.arc(0, 0, B * 0.78, Math.PI * 1.05, Math.PI * 1.55);
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.06)';
    g.lineWidth = B * 0.1;
    g.beginPath();
    g.arc(0, 0, B * 0.5, Math.PI * 0.1, Math.PI * 0.5);
    g.stroke();
    gloss(g, -B * 0.1, -B * 0.05, B * 0.4, B * 0.3, 0.4, 0.07);
    g.restore();
  }, { blur: 0.05, dx: 0.02, dy: 0.035, a: 0.55 });
}, { group: 'appliance' });

// ---------- food ----------
// Coconut rice: a mound of single grains.
register('nasi', (ctx, s, o) => {
  layer(ctx, s, (g) => {
    const R = s * 0.4 * lerp(0.75, 1, o.amount);
    blobPath(g, 0, 0, R * 0.96, R * 0.9, o.rnd, 0.08, 14);
    g.fillStyle = '#d9d2bd';
    g.fill();
    const base = [247, 243, 230];
    scatter(900, o.rnd, R, R * 0.94, (x, y, rot, _i, edge) => {
      const len = s * 0.024 * (0.8 + o.rnd() * 0.5), wid = len * 0.36;
      ellipse(g, x + 1, y + 1.2, len, wid, rot);
      g.fillStyle = 'rgba(90,70,30,0.22)';
      g.fill();
      ellipse(g, x, y, len, wid, rot);
      g.fillStyle = col(vary(tone(base, -edge * 0.06), o.rnd, 0.05));
      g.fill();
    }, 0.55);
    dome(g, 0, 0, R, 0.22, 0.3);
    // A few fried shallots on top
    scatter(7, o.rnd, R * 0.5, R * 0.5, (x, y, rot) => {
      strand(g, x, y, x + Math.cos(rot) * s * 0.03, y + Math.sin(rot) * s * 0.03, 0.5, s * 0.008, [150, 85, 30], 0.2);
    });
  }, { blur: 0.04, dx: 0.015, dy: 0.02, a: 0.4 });
}, { group: 'food' });

// Sambal: thick chilli paste with oil bleeding out at the edge.
register('sambal', (ctx, s, o) => {
  layer(ctx, s, (g) => {
    const R = s * 0.36 * lerp(0.7, 1, o.amount);
    blobPath(g, 0, 0, R * 1.08, R * 0.98, o.rnd, 0.14, 11);
    g.fillStyle = 'rgba(214,92,18,0.55)';
    g.fill();
    blobPath(g, 0, 0, R * 0.95, R * 0.86, o.rnd, 0.16, 12);
    const rg = g.createRadialGradient(-R * 0.25, -R * 0.25, R * 0.05, 0, 0, R);
    rg.addColorStop(0, '#b4261a');
    rg.addColorStop(0.7, '#8a160f');
    rg.addColorStop(1, '#5c0d09');
    g.fillStyle = rg;
    g.fill();
    g.save();
    g.clip();
    scatter(260, o.rnd, R, R, (x, y, rot) => {
      const k = o.rnd();
      ellipse(g, x, y, R * (0.02 + k * 0.035), R * (0.012 + k * 0.02), rot);
      g.fillStyle = k > 0.8 ? 'rgba(240,215,150,0.75)' : k > 0.4 ? 'rgba(60,8,4,0.5)' : 'rgba(215,70,30,0.6)';
      g.fill();
    }, 0.6);
    // Soft onion slivers
    scatter(9, o.rnd, R * 0.75, R * 0.7, (x, y, rot) => {
      strand(g, x, y, x + Math.cos(rot) * R * 0.3, y + Math.sin(rot) * R * 0.3, 0.45, R * 0.045, [196, 90, 70], 0.25);
    });
    g.restore();
    dome(g, 0, 0, R, 0.12, 0.3);
    for (let i = 0; i < 9; i++) {
      gloss(g, (o.rnd() - 0.65) * R * 1.1, (o.rnd() - 0.65) * R * 1.1, R * (0.05 + o.rnd() * 0.07), R * 0.035, -0.6, 0.75);
    }
  }, { blur: 0.035, dx: 0.012, dy: 0.018, a: 0.4 });
}, { group: 'food' });

// Half a hard-boiled egg, cut side up.
register('telur_rebus', (ctx, s, o) => {
  layer(ctx, s, (g) => {
    const rx = s * 0.3, ry = s * 0.23;
    g.rotate(-0.4);
    blobPath(g, 0, 0, rx, ry, o.rnd, 0.03, 16);
    const rg = g.createRadialGradient(-rx * 0.3, -ry * 0.3, 1, 0, 0, rx);
    rg.addColorStop(0, '#fffdf6');
    rg.addColorStop(1, '#e6e0cf');
    g.fillStyle = rg;
    g.fill();
    dome(g, 0, 0, rx, 0.1, 0.16);
    // Yolk: chalky outer ring, deeper centre
    ellipse(g, rx * 0.08, 0, ry * 0.62, ry * 0.6);
    const yg = g.createRadialGradient(0, -ry * 0.1, 1, rx * 0.08, 0, ry * 0.62);
    yg.addColorStop(0, '#f4b53a');
    yg.addColorStop(0.75, '#f0c257');
    yg.addColorStop(1, '#e9cf86');
    g.fillStyle = yg;
    g.fill();
    scatter(60, o.rnd, ry * 0.55, ry * 0.55, (x, y) => {
      ellipse(g, x + rx * 0.08, y, ry * 0.02, ry * 0.02);
      g.fillStyle = 'rgba(255,235,170,0.5)';
      g.fill();
    });
    gloss(g, -rx * 0.45, -ry * 0.35, rx * 0.22, ry * 0.12, -0.3, 0.55);
  }, { blur: 0.035, dx: 0.012, dy: 0.018, a: 0.4 });
}, { group: 'food' });

// Cucumber: three overlapping slices.
register('timun', (ctx, s, o) => {
  layer(ctx, s, (g) => {
    const r = s * 0.17;
    [[-0.9, 0.25, 0.2], [0, -0.3, -0.3], [0.9, 0.2, 0.5]].forEach(([dx, dy, rot], i) => {
      g.save();
      g.translate(dx * r, dy * r);
      g.rotate(rot);
      if (i) shade(g, -r * 0.5, 0, r, r, 0.25);
      blobPath(g, 0, 0, r, r * 0.97, o.rnd, 0.02, 18);
      g.fillStyle = '#2f6b2c';
      g.fill();
      ellipse(g, 0, 0, r * 0.9, r * 0.87);
      const rg = g.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 0.9);
      rg.addColorStop(0, '#e6f0c0');
      rg.addColorStop(0.55, '#d3e3a2');
      rg.addColorStop(1, '#b4d07c');
      g.fillStyle = rg;
      g.fill();
      // Seed chambers
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * TAU + o.rnd() * 0.2;
        const x = Math.cos(a) * r * 0.38, y = Math.sin(a) * r * 0.38;
        ellipse(g, x, y, r * 0.13, r * 0.06, a);
        g.fillStyle = 'rgba(236,244,206,0.9)';
        g.fill();
        ellipse(g, x, y, r * 0.07, r * 0.03, a);
        g.fillStyle = 'rgba(250,246,220,0.95)';
        g.fill();
      }
      gloss(g, -r * 0.35, -r * 0.4, r * 0.3, r * 0.1, -0.6, 0.6);
      g.restore();
    });
  }, { blur: 0.03, dx: 0.01, dy: 0.015, a: 0.4 });
}, { group: 'food' });

// Fried peanuts and anchovies.
register('kacang_bilis', (ctx, s, o) => {
  layer(ctx, s, (g) => {
    const R = s * 0.3;
    scatter(34, o.rnd, R, R * 0.85, (x, y, rot, i) => {
      shade(g, x + s * 0.008, y + s * 0.012, s * 0.04, s * 0.03, 0.3);
      if (i % 3) {
        // Anchovy: thin bent body, silver belly line, dark head end
        const len = s * (0.07 + o.rnd() * 0.04);
        const x1 = x + Math.cos(rot) * len, y1 = y + Math.sin(rot) * len;
        strand(g, x, y, x1, y1, 0.18, s * 0.017, vary([176, 124, 58], o.rnd, 0.12), 0.3);
        strand(g, x, y, lerp(x, x1, 0.7), lerp(y, y1, 0.7), 0.18, s * 0.005, [226, 214, 186], 0);
        ellipse(g, x, y, s * 0.011, s * 0.009);
        g.fillStyle = '#4a3320';
        g.fill();
      } else {
        // Peanut: red-brown skin, some split to show the pale inside
        const split = o.rnd() > 0.7;
        ellipse(g, x, y, s * 0.036, s * 0.026, rot);
        g.fillStyle = col(split ? [226, 192, 138] : vary([146, 72, 36], o.rnd, 0.1));
        g.fill();
        if (split) {
          g.strokeStyle = 'rgba(120,80,30,0.5)';
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(x - Math.cos(rot) * s * 0.03, y - Math.sin(rot) * s * 0.03);
          g.lineTo(x + Math.cos(rot) * s * 0.03, y + Math.sin(rot) * s * 0.03);
          g.stroke();
        }
        gloss(g, x - s * 0.01, y - s * 0.01, s * 0.016, s * 0.009, rot, 0.55);
      }
    }, 0.7);
  }, { blur: 0.02, dx: 0.008, dy: 0.012, a: 0.35 });
}, { group: 'food' });

// Spiced fried chicken piece. Reacts to doneness.
register('ayam_goreng', (ctx, s, o) => {
  const crust = cooked([226, 196, 150], [188, 106, 38], [48, 26, 14], o.d);
  layer(ctx, s, (g) => {
    const rx = s * 0.34, ry = s * 0.25;
    g.rotate(-0.35);
    // Bone end
    ellipse(g, rx * 1.05, 0, rx * 0.16, ry * 0.2);
    g.fillStyle = col(cooked([236, 226, 206], [222, 200, 160], [70, 50, 35], o.d));
    g.fill();
    blobPath(g, 0, 0, rx, ry, o.rnd, 0.16, 13);
    g.fillStyle = col(tone(crust, -0.25));
    g.fill();
    g.save();
    g.clip();
    // Craggy crust: hundreds of little crumbs, each lit from the top-left
    scatter(520, o.rnd, rx * 1.05, ry * 1.05, (x, y, rot) => {
      const r = s * (0.008 + o.rnd() * 0.02);
      ellipse(g, x + r * 0.4, y + r * 0.5, r, r * 0.8, rot);
      g.fillStyle = col(tone(crust, -0.45), 0.5);
      g.fill();
      ellipse(g, x, y, r, r * 0.8, rot);
      g.fillStyle = col(vary(crust, o.rnd, 0.22));
      g.fill();
    }, 0.6);
    // Spice flecks: curry leaf, chilli, lemongrass fibre
    scatter(40, o.rnd, rx, ry, (x, y, rot) => {
      ellipse(g, x, y, s * 0.009, s * 0.004, rot);
      g.fillStyle = o.rnd() > 0.5 ? 'rgba(40,60,20,0.7)' : 'rgba(150,30,15,0.7)';
      g.fill();
    });
    g.restore();
    dome(g, 0, 0, rx, 0.2, 0.38);
    if (o.d < 1.6) {
      for (let i = 0; i < 6; i++) gloss(g, (o.rnd() - 0.7) * rx, (o.rnd() - 0.7) * ry, s * 0.02, s * 0.01, -0.5, 0.45);
    }
  }, { blur: 0.04, dx: 0.015, dy: 0.022, a: 0.45 });
}, { group: 'food', cook: true });

// Mee goreng as it sits in the wok or on the plate. Reacts to doneness.
register('mee_goreng', (ctx, s, o) => {
  const noodle = cooked([240, 214, 138], [168, 84, 34], [44, 28, 18], o.d);
  layer(ctx, s, (g) => {
    const R = s * 0.38;
    blobPath(g, 0, 0, R * 0.95, R * 0.9, o.rnd, 0.1, 12);
    g.fillStyle = col(tone(noodle, -0.55));
    g.fill();
    const w = s * 0.026;
    const bits = () => {
      // Bean sprouts
      scatter(16, o.rnd, R * 0.85, R * 0.8, (x, y, rot) => {
        strand(g, x, y, x + Math.cos(rot) * s * 0.07, y + Math.sin(rot) * s * 0.07, 0.3, s * 0.011, cooked([248, 246, 232], [232, 220, 186], [70, 55, 40], o.d), 0.4);
      });
      // Egg curds
      scatter(9, o.rnd, R * 0.8, R * 0.75, (x, y) => {
        blobPath(g, x, y, s * 0.03, s * 0.022, o.rnd, 0.3, 7);
        g.fillStyle = col(cooked([250, 226, 120], [240, 196, 84], [80, 56, 30], o.d));
        g.fill();
      });
      // Chives and chilli
      scatter(18, o.rnd, R * 0.85, R * 0.8, (x, y, rot, i) => {
        const c = i % 3 ? cooked([70, 150, 60], [52, 112, 44], [30, 34, 20], o.d) : cooked([214, 40, 30], [176, 30, 22], [50, 20, 16], o.d);
        strand(g, x, y, x + Math.cos(rot) * s * 0.035, y + Math.sin(rot) * s * 0.035, 0.05, s * 0.01, c, 0.3);
      });
    };
    for (let pass = 0; pass < 3; pass++) {
      scatter(46, o.rnd, R * 0.72, R * 0.68, (x, y, rot, _i, edge) => {
        const len = R * (0.7 + o.rnd() * 0.7);
        const c = vary(tone(noodle, -0.3 + pass * 0.15 - edge * 0.08), o.rnd, 0.08);
        curl(g, x, y, rot, len, w, c, o.rnd, o.d > 1.5 ? 0.04 : 0.1 + pass * 0.12, 0.3);
      }, 0.8);
      if (pass === 1) bits();
    }
    bits();
    dome(g, 0, 0, R, 0.14, 0.3);
    if (o.d > 0.3 && o.d < 1.6) {
      for (let i = 0; i < 8; i++) gloss(g, (o.rnd() - 0.6) * R * 1.2, (o.rnd() - 0.6) * R * 1.2, s * 0.022, s * 0.01, o.rnd() * 3, 0.5);
    }
  }, { blur: 0.04, dx: 0.015, dy: 0.02, a: 0.45 });
}, { group: 'food', cook: true });
