// Plates, bowls, cups and wrappers. Food is drawn on top by compose.js.
// Plates take o.variant: 'classic' | 'floral' | 'enamel'.
// Drink vessels take o.liquid [r,g,b], o.level 0..1, o.foam 0..1, o.ice.
import { register } from '../registry.js';
import { TAU, col, mix, tone, clamp, lerp, blobPath, roundRect, ellipse, gloss, shade, dome, layer, scatter, noiseTex, texture, lin, rad, bevel, ring, creases } from '../paint.js';

const PLATE_SETS = { group: 'vessel', steps: [{ variant: 'classic' }, { variant: 'floral' }, { variant: 'enamel' }] };

// ---------- shared parts ----------
// Printed kopitiam rose with two leaves.
function rose(g, x, y, r, rot, rnd) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  for (const sd of [-1, 1]) {
    g.save();
    g.scale(sd, 1);
    g.rotate(-0.25);
    g.beginPath();
    g.moveTo(r * 0.7, 0);
    g.quadraticCurveTo(r * 1.5, -r * 0.65, r * 2.25, 0);
    g.quadraticCurveTo(r * 1.5, r * 0.5, r * 0.7, 0);
    g.fillStyle = lin(g, r * 0.7, -r * 0.4, r * 2, r * 0.4, [0, 'rgba(46,112,66,0.95)'], [1, 'rgba(110,165,100,0.9)']);
    g.fill();
    g.restore();
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + rnd() * 0.3;
    blobPath(g, Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, r * 0.55, r * 0.5, rnd, 0.1, 8);
    g.fillStyle = col(mix([222, 96, 116], [240, 160, 168], rnd()), 0.92);
    g.fill();
  }
  ellipse(g, 0, 0, r * 0.5, r * 0.46);
  g.fillStyle = 'rgba(184,40,66,0.9)';
  g.fill();
  g.lineWidth = r * 0.12;
  g.strokeStyle = 'rgba(250,190,196,0.8)';
  g.beginPath();
  g.arc(0, 0, r * 0.28, 0.4, 4.4);
  g.stroke();
  g.restore();
}

// Knocked-off enamel: dark iron with a rusty halo.
function chip(g, x, y, r, rnd) {
  blobPath(g, x, y, r * 1.35, r * 1.2, rnd, 0.3, 8);
  g.fillStyle = 'rgba(140,78,36,0.5)';
  g.fill();
  blobPath(g, x, y, r, r * 0.85, rnd, 0.35, 8);
  g.fillStyle = '#25211f';
  g.fill();
}

const WHITE = { classic: [243, 243, 238], floral: [246, 240, 225], enamel: [236, 239, 238] };

// Round or oval plate. The rim slopes inward, so its bottom-right side faces the light.
function plate(ctx, s, o, ratio) {
  const v = WHITE[o.variant] ? o.variant : 'classic';
  const c = WHITE[v];
  layer(ctx, s, (g) => {
    const R = s * 0.485, W = R * 0.71;
    g.scale(1, ratio);
    ellipse(g, 0, 0, R, R);
    g.fillStyle = lin(g, -R * 0.7, -R * 0.7, R * 0.7, R * 0.7, [0, col(tone(c, -0.17))], [0.5, col(tone(c, -0.06))], [1, col(tone(c, 0.5))]);
    g.fill();
    g.save();
    g.clip();
    // Decoration is printed on the rim, under the glaze
    const line = (r, w, style) => {
      ellipse(g, 0, 0, r, r);
      g.lineWidth = w;
      g.strokeStyle = style;
      g.stroke();
    };
    if (v === 'classic') {
      line(R * 0.935, R * 0.026, 'rgba(34,66,140,0.88)');
      line(R * 0.89, R * 0.008, 'rgba(34,66,140,0.75)');
    } else if (v === 'floral') {
      line(R * 0.95, R * 0.018, 'rgba(52,120,74,0.85)');
      line(R * 0.765, R * 0.007, 'rgba(52,120,74,0.6)');
      const n = 8;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + 0.2;
        g.save();
        g.translate(Math.cos(a) * R * 0.86, Math.sin(a) * R * 0.86);
        g.scale(1, 1 / ratio);
        rose(g, 0, 0, R * (i % 2 ? 0.043 : 0.062) * Math.sqrt(ratio), a + Math.PI / 2, o.rnd);
        g.restore();
      }
    } else {
      line(R * 0.975, R * 0.075, '#1c2f66');
      line(R * 0.935, R * 0.012, 'rgba(28,47,102,0.45)');
    }
    // Curve of the rim: dips at the well, rolls over at the lip
    g.fillStyle = rad(g, 0, 0, W, 0, 0, R, [0, 'rgba(40,40,50,0.16)'], [0.3, 'rgba(0,0,0,0)'], [0.86, 'rgba(255,255,255,0)'], [0.94, 'rgba(255,255,255,0.35)'], [1, 'rgba(30,30,40,0.25)']);
    g.fillRect(-R, -R, R * 2, R * 2);
    // Well
    ellipse(g, 0, 0, W, W);
    g.fillStyle = lin(g, -W * 0.7, -W * 0.7, W * 0.7, W * 0.7, [0, col(tone(c, -0.1))], [0.35, col(tone(c, 0.05))], [1, col(tone(c, -0.05))]);
    g.fill();
    ring(g, W * 0.985, R * 0.05, 0.9, 0.2, true);
    ring(g, W * 0.93, R * 0.03, 0.8, 0.07);
    texture(g, -R, -R, R * 2, R * 2, noiseTex(512, 61, 128, 128, 1.2), 0.12, 'soft-light');
    // Years of spoons: faint grey scratches in the well
    for (let i = 0; i < 26; i++) {
      const a = o.rnd() * TAU, r = o.rnd() * W * 0.8, t = o.rnd() * TAU, l = R * (0.05 + o.rnd() * 0.14);
      g.strokeStyle = `rgba(95,95,100,${0.05 + o.rnd() * 0.07})`;
      g.lineWidth = s * 0.0022;
      g.beginPath();
      g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      g.lineTo(Math.cos(a) * r + Math.cos(t) * l, Math.sin(a) * r + Math.sin(t) * l);
      g.stroke();
    }
    if (v === 'enamel') {
      for (let i = 0; i < 9; i++) {
        const a = o.rnd() * TAU;
        chip(g, Math.cos(a) * R * 0.985, Math.sin(a) * R * 0.985, R * (0.014 + o.rnd() * 0.03), o.rnd);
      }
      chip(g, W * 0.35, -W * 0.72, R * 0.014, o.rnd);
    }
    ring(g, R * 0.985, R * 0.03, 0.85, 0.35);
    gloss(g, -W * 0.48, -W * 0.5, W * 0.42, W * 0.15, -0.78, 0.75);
    gloss(g, R * 0.6, R * 0.6, R * 0.24, R * 0.045, -0.78, 0.9);
    gloss(g, -R * 0.66, -R * 0.66, R * 0.2, R * 0.03, -0.78, 0.8);
    g.restore();
  }, { blur: 0.05, dx: 0.022, dy: 0.032, a: 0.42 });
}

register('vessel_plate', (ctx, s, o) => plate(ctx, s, o, 1), PLATE_SETS);
register('vessel_oval_plate', (ctx, s, o) => plate(ctx, s, o, 0.74), PLATE_SETS);

// Mamak serving tray. classic = bare stainless, floral = printed tin, enamel = white with a blue rim.
register('vessel_steel_tray', (ctx, s, o) => {
  const w = s * 0.97, h = s * 0.74, r = s * 0.09;
  const v = o.variant === 'floral' || o.variant === 'enamel' ? o.variant : 'classic';
  const c = v === 'classic' ? [203, 208, 211] : WHITE[v];
  layer(ctx, s, (g) => {
    const box = (in_, rr = r) => roundRect(g, -w / 2 + in_, -h / 2 + in_, w - in_ * 2, h - in_ * 2, Math.max(2, rr - in_ * 0.5));
    const across = (...st) => lin(g, -w * 0.45, -h * 0.45, w * 0.45, h * 0.45, ...st);
    box(0);
    g.fillStyle = across([0, col(tone(c, 0.35))], [0.5, col(c)], [1, col(tone(c, -0.3))]);
    g.fill();
    g.save();
    g.clip();
    const rim = s * 0.03, wall = s * 0.075;
    if (v === 'enamel') {
      box(rim * 0.45);
      g.lineWidth = rim;
      g.strokeStyle = '#1c2f66';
      g.stroke();
    }
    // Sloping wall: shaded top-left, bright bottom-right
    box(rim);
    g.fillStyle = across([0, col(tone(c, -0.42))], [0.4, col(tone(c, -0.12))], [0.7, col(tone(c, 0.15))], [1, col(tone(c, 0.7))]);
    g.fill();
    // Floor
    box(wall);
    g.fillStyle = across([0, col(tone(c, -0.14))], [0.45, col(tone(c, 0.18))], [1, col(tone(c, -0.08))]);
    g.fill();
    if (v === 'floral') {
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        rose(g, sx * (w / 2 - wall * 1.9), sy * (h / 2 - wall * 1.9), s * 0.026, sx * sy * 0.8, o.rnd);
        rose(g, sx * (w / 2 - wall * 2.9), sy * (h / 2 - wall * 1.6), s * 0.015, 0, o.rnd);
      }
      box(wall * 1.2);
      g.lineWidth = s * 0.006;
      g.strokeStyle = 'rgba(52,120,74,0.8)';
      g.stroke();
    }
    if (v === 'classic') {
      texture(g, -w / 2, -h / 2, w, h, noiseTex(512, 11, 256, 1.2, 1), 0.2, 'overlay');
      texture(g, -w / 2, -h / 2, w, h, noiseTex(512, 12, 128, 128, 1.4), 0.4, 'soft-light');
      gloss(g, w * 0.1, h * 0.12, w * 0.42, h * 0.12, -0.5, 0.35);
    }
    // Swirl scratches from scrubbing
    for (let i = 0; i < 46; i++) {
      const x = (o.rnd() - 0.5) * w * 0.7, y = (o.rnd() - 0.5) * h * 0.65, q = s * (0.03 + o.rnd() * 0.12), a = o.rnd() * TAU;
      g.lineWidth = s * 0.002;
      g.strokeStyle = i % 2 ? 'rgba(255,255,255,0.25)' : 'rgba(40,45,50,0.12)';
      g.beginPath();
      g.arc(x, y, q, a, a + 0.5 + o.rnd() * 0.8);
      g.stroke();
    }
    box(wall);
    bevel(g, s * 0.012, w / 2, 0.85, 0.35, true);
    if (v === 'enamel') {
      for (let i = 0; i < 6; i++) chip(g, (o.rnd() - 0.5) * w * 0.9, (i % 2 ? 1 : -1) * (h / 2 - rim * 0.3), s * (0.007 + o.rnd() * 0.013), o.rnd);
    }
    box(s * 0.005);
    bevel(g, s * 0.012, w / 2, 0.95, 0.45);
    gloss(g, -w * 0.24, -h * 0.26, w * 0.2, h * 0.07, -0.5, 0.55);
    gloss(g, w * 0.36, h * 0.445, w * 0.13, h * 0.012, 0, 0.9);
    g.restore();
  }, { blur: 0.045, dx: 0.02, dy: 0.03, a: 0.42 });
}, PLATE_SETS);

// Deep porcelain noodle bowl with a hand-painted cobalt band.
register('vessel_bowl', (ctx, s, o) => {
  layer(ctx, s, (g) => {
    const R = s * 0.47, I = R * 0.93;
    ellipse(g, 0, 0, R, R);
    g.fillStyle = lin(g, -R * 0.7, -R * 0.7, R * 0.7, R * 0.7, [0, '#ffffff'], [0.5, '#e6e5df'], [1, '#aeada8']);
    g.fill();
    ellipse(g, 0, 0, I, I);
    g.save();
    g.clip();
    // Concave: the wall under the light is in shade, the far wall is bright
    g.fillStyle = lin(g, -I * 0.72, -I * 0.72, I * 0.72, I * 0.72, [0, '#a5a6a4'], [0.35, '#d3d3cf'], [0.7, '#f1f0eb'], [1, '#ffffff']);
    g.fillRect(-I, -I, I * 2, I * 2);
    const blue = (a) => `rgba(36,62,132,${a})`;
    for (const [r, w] of [[0.95, 0.022], [0.905, 0.008], [0.735, 0.012]]) {
      ellipse(g, 0, 0, I * r, I * r);
      g.lineWidth = I * w;
      g.strokeStyle = blue(0.8);
      g.stroke();
    }
    // Brush-stroke petals between the lines, uneven like hand work
    const n = 30;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      g.save();
      g.rotate(a);
      g.translate(I * 0.82, 0);
      g.rotate((o.rnd() - 0.5) * 0.15);
      if (i % 5 === 0) {
        for (let k = 0; k < 5; k++) {
          const b = (k / 5) * TAU;
          ellipse(g, Math.cos(b) * I * 0.026, Math.sin(b) * I * 0.026, I * 0.021, I * 0.017, b);
          g.fillStyle = blue(0.75);
          g.fill();
        }
        ellipse(g, 0, 0, I * 0.012, I * 0.012);
        g.fillStyle = '#c4472f';
        g.fill();
      } else {
        g.beginPath();
        g.moveTo(-I * 0.05, -I * 0.03);
        g.quadraticCurveTo(I * 0.05, -I * 0.03, I * 0.045, I * 0.045);
        g.quadraticCurveTo(I * 0.0, I * 0.012, -I * 0.05, -I * 0.03);
        g.fillStyle = blue(0.45 + o.rnd() * 0.35);
        g.fill();
      }
      g.restore();
    }
    // Depth: rounded wall into the base
    g.fillStyle = rad(g, 0, 0, I * 0.3, 0, 0, I, [0, 'rgba(60,60,66,0)'], [0.4, 'rgba(60,60,66,0.16)'], [0.75, 'rgba(60,60,66,0.05)'], [0.93, 'rgba(0,0,0,0.06)'], [1, 'rgba(0,0,0,0.3)']);
    g.fillRect(-I, -I, I * 2, I * 2);
    shade(g, -I * 0.62, -I * 0.66, I * 0.75, I * 0.45, 0.34, -0.78);
    ring(g, I * 0.42, I * 0.025, 0.7, 0.16, true);
    gloss(g, I * 0.5, I * 0.52, I * 0.34, I * 0.1, -0.78, 0.95);
    gloss(g, -I * 0.28, -I * 0.1, I * 0.13, I * 0.05, -0.78, 0.6);
    g.restore();
    ring(g, R * 0.965, R * 0.045, 0.95, 0.12);
    gloss(g, -R * 0.68, -R * 0.68, R * 0.22, R * 0.025, -0.78, 1);
  }, { blur: 0.065, dx: 0.03, dy: 0.045, a: 0.46 });
}, { group: 'vessel' });

// ---------- drinks ----------
function iceCube(g, x, y, r, rot, tint) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  shade(g, r * 0.15, r * 0.2, r * 1.25, r * 1.25, 0.28);
  roundRect(g, -r, -r * 0.88, r * 2, r * 1.76, r * 0.34);
  g.fillStyle = lin(g, -r, -r, r, r, [0, col(mix(tint, [255, 255, 255], 0.82), 0.92)], [0.5, col(mix(tint, [235, 244, 248], 0.5), 0.8)], [1, col(mix(tint, [214, 230, 238], 0.68), 0.88)]);
  g.fill();
  // Cloudy core and facets
  roundRect(g, -r * 0.6, -r * 0.5, r * 1.2, r, r * 0.25);
  g.fillStyle = col(mix(tint, [255, 255, 255], 0.35), 0.42);
  g.fill();
  roundRect(g, -r * 0.93, -r * 0.81, r * 1.86, r * 1.62, r * 0.3);
  bevel(g, r * 0.13, r, 0.95, 0.12);
  g.restore();
  gloss(g, x - r * 0.35, y - r * 0.42, r * 0.42, r * 0.15, -0.6, 0.95);
}

const ICE = [[-0.36, 0.3, 0.5], [0.34, 0.36, 1.1], [0.02, -0.04, 0.2], [-0.4, -0.34, 0.9], [0.4, -0.3, 0.35]]; // x, y, rot

// The inside of a drink vessel, radius r: bottom, liquid rising, froth, ice.
function drink(g, r, o, bottom) {
  const c = o.liquid || [176, 106, 52];
  const level = clamp(o.level), foam = o.foam === true ? 1 : +o.foam || 0;
  g.save();
  ellipse(g, 0, 0, r, r);
  g.clip();
  g.fillStyle = lin(g, -r * 0.7, -r * 0.7, r * 0.7, r * 0.7, [0, col(tone(bottom, -0.4))], [0.6, col(bottom)], [1, col(tone(bottom, 0.45))]);
  g.fillRect(-r, -r, r * 2, r * 2);
  ring(g, r * 0.66, r * 0.05, 0.5, 0.25, true);
  let lr = r * 0.66;
  if (level > 0.02) {
    lr = r * lerp(0.68, 1, level);
    const top = mix(tone(c, -0.42), c, level);
    ellipse(g, 0, 0, lr, lr);
    g.fillStyle = rad(g, -lr * 0.2, -lr * 0.2, lr * 0.08, 0, 0, lr, [0, col(tone(top, 0.14))], [0.72, col(tone(top, -0.06))], [0.93, col(tone(top, -0.34))], [1, col(tone(top, -0.1))]);
    g.fill();
    ring(g, lr * 0.98, r * 0.025, 0.5, 0.2, true);
  }
  if (foam > 0.02 && level > 0.02) {
    const fr = lr * lerp(0.5, 0.98, foam);
    ellipse(g, 0, 0, fr, fr);
    g.fillStyle = col(mix(c, [240, 218, 184], 0.78), 0.88 * clamp(foam * 1.5));
    g.fill();
    scatter(Math.round(240 * foam), o.rnd, fr * 0.97, fr * 0.97, (x, y, _r, _i, edge) => {
      const b = r * (0.012 + o.rnd() * (edge > 0.7 ? 0.06 : 0.028));
      ellipse(g, x, y, b, b);
      g.fillStyle = col(mix([248, 233, 208], c, o.rnd() * 0.35), 0.9);
      g.fill();
      g.lineWidth = Math.max(0.4, b * 0.18);
      g.strokeStyle = col(tone(c, -0.35), 0.35);
      g.stroke();
      gloss(g, x - b * 0.3, y - b * 0.3, b * 0.5, b * 0.4, 0, 0.9);
    });
  }
  if (o.ice) {
    const tint = level > 0.02 ? c : bottom;
    ICE.forEach(([x, y, rot]) => {
      const k = lerp(0.74, 1, level);
      iceCube(g, x * r * k, y * r * k, r * 0.235, rot, tint);
    });
  }
  // Shadow of the wall on the liquid, window reflection
  ellipse(g, 0, 0, r, r);
  bevel(g, r * 0.2, r, 0.1, 0.42, true);
  if (level > 0.02 && !o.ice) gloss(g, -lr * 0.36, -lr * 0.42, lr * 0.4, lr * 0.13, -0.78, 0.42);
  g.restore();
}

// Loose cubes for a drink whose vessel painter has no ice of its own (the glass mug).
register('vessel_ice', (ctx, s, o) => {
  const c = o.liquid || [176, 106, 52], r = s * 0.31;
  ICE.forEach(([x, y, rot]) => iceCube(ctx, x * r, y * r, r * 0.235, rot, c));
}, { group: 'vessel' });

// Thick kopitiam cup on its saucer, green lines and roses.
register('vessel_cup_saucer', (ctx, s, o) => {
  const c = [244, 239, 226];
  layer(ctx, s, (g) => {
    const R = s * 0.48;
    ellipse(g, 0, 0, R, R);
    g.fillStyle = lin(g, -R * 0.7, -R * 0.7, R * 0.7, R * 0.7, [0, col(tone(c, -0.18))], [0.5, col(tone(c, -0.05))], [1, col(tone(c, 0.6))]);
    g.fill();
    for (const [r, w] of [[0.945, 0.03], [0.895, 0.01], [0.66, 0.012]]) {
      ellipse(g, 0, 0, R * r, R * r);
      g.lineWidth = R * w;
      g.strokeStyle = 'rgba(38,104,66,0.85)';
      g.stroke();
    }
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU + 0.45;
      rose(g, Math.cos(a) * R * 0.785, Math.sin(a) * R * 0.785, R * (i % 2 ? 0.05 : 0.066), a + Math.PI / 2, o.rnd);
    }
    ring(g, R * 0.98, R * 0.04, 0.9, 0.35);
    ring(g, R * 0.63, R * 0.05, 0.8, 0.18, true);
    gloss(g, R * 0.6, R * 0.62, R * 0.2, R * 0.05, -0.78, 0.9);
    // Teaspoon resting on the saucer
    layer(g, s * 0.7, (q) => {
      q.translate(-s * 0.02, s * 0.29);
      q.rotate(-0.16);
      const steel = lin(q, 0, -s * 0.03, 0, s * 0.03, [0, '#ffffff'], [0.45, '#b9bfc4'], [0.6, '#777d82'], [1, '#d9dde0']);
      q.fillStyle = steel;
      roundRect(q, -s * 0.05, -s * 0.009, s * 0.25, s * 0.018, s * 0.009);
      q.fill();
      ellipse(q, s * 0.19, 0, s * 0.03, s * 0.015);
      q.fill();
      ellipse(q, -s * 0.09, 0, s * 0.055, s * 0.036);
      q.fill();
      ellipse(q, -s * 0.09, 0, s * 0.044, s * 0.027);
      q.fillStyle = lin(q, -s * 0.13, -s * 0.03, -s * 0.05, s * 0.03, [0, '#6d7378'], [0.6, '#c7ccd0'], [1, '#ffffff']);
      q.fill();
    }, { blur: 0.02, dx: 0.01, dy: 0.015, a: 0.4 }, 1.4);
    // Cup
    layer(g, s * 0.8, (q) => {
      const C = s * 0.265;
      q.lineCap = 'round';
      const handle = (w, style) => {
        q.lineWidth = w;
        q.strokeStyle = style;
        q.beginPath();
        q.arc(C * 1.1, 0, C * 0.33, -1.7, 1.7);
        q.stroke();
      };
      handle(C * 0.21, '#b9b3a4');
      handle(C * 0.16, '#f1ecdf');
      q.lineWidth = C * 0.05;
      q.strokeStyle = 'rgba(255,255,255,0.95)';
      q.beginPath();
      q.arc(C * 1.08, -C * 0.02, C * 0.35, -1.4, -0.3);
      q.stroke();
      ellipse(q, 0, 0, C, C);
      q.fillStyle = lin(q, -C * 0.7, -C * 0.7, C * 0.7, C * 0.7, [0, '#ffffff'], [0.5, '#efe9da'], [1, '#b4ae9e']);
      q.fill();
      ellipse(q, 0, 0, C * 0.95, C * 0.95);
      q.lineWidth = C * 0.025;
      q.strokeStyle = 'rgba(38,104,66,0.8)';
      q.stroke();
      drink(q, C * 0.8, o, [214, 208, 194]);
      ring(q, C * 0.87, C * 0.08, 0.95, 0.16);
      gloss(q, -C * 0.62, -C * 0.62, C * 0.2, C * 0.045, -0.78, 1);
    }, { blur: 0.07, dx: 0.035, dy: 0.05, a: 0.5 }, 1.4);
  });
}, { group: 'vessel', level: true });

// Fluted tall glass with a straw.
register('vessel_tall_glass', (ctx, s, o) => {
  layer(ctx, s, (g) => {
    const R = s * 0.375;
    ellipse(g, 0, 0, R, R);
    g.fillStyle = lin(g, -R, -R, R, R, [0, 'rgba(240,247,250,0.92)'], [0.5, 'rgba(188,202,209,0.88)'], [1, 'rgba(150,166,174,0.92)']);
    g.fill();
    // Flutes in the thick wall
    const n = 28;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const lit = Math.cos(a + Math.PI * 0.75);
      ellipse(g, Math.cos(a) * R * 0.925, Math.sin(a) * R * 0.925, R * 0.058, R * 0.082, a);
      g.fillStyle = rad(g, Math.cos(a) * R * 0.9, Math.sin(a) * R * 0.9, 0, Math.cos(a) * R * 0.925, Math.sin(a) * R * 0.925, R * 0.09, [0, `rgba(255,255,255,${0.55 + 0.4 * Math.max(0, lit)})`], [0.6, 'rgba(210,224,230,0.4)'], [1, 'rgba(70,88,98,0.45)']);
      g.fill();
    }
    drink(g, R * 0.83, o, [128, 142, 150]);
    ring(g, R * 0.845, R * 0.035, 0.9, 0.3, true);
    ring(g, R * 0.985, R * 0.03, 1, 0.3);
    gloss(g, -R * 0.65, -R * 0.65, R * 0.3, R * 0.05, -0.78, 1);
    gloss(g, R * 0.64, R * 0.64, R * 0.2, R * 0.04, -0.78, 0.8);
    if (o.ice) {
      // Cold glass: beads of condensation on the wall
      for (let i = 0; i < 26; i++) {
        const a = o.rnd() * TAU, q = R * (0.88 + o.rnd() * 0.1), b = R * (0.008 + o.rnd() * 0.016);
        ellipse(g, Math.cos(a) * q, Math.sin(a) * q, b, b);
        g.fillStyle = 'rgba(70,90,100,0.4)';
        g.fill();
        gloss(g, Math.cos(a) * q - b * 0.3, Math.sin(a) * q - b * 0.3, b, b, 0, 1);
      }
    }
    // Striped straw leaning out over the rim
    layer(g, s, (q) => {
      q.rotate(-0.72);
      const x0 = -R * 0.12, x1 = R * 1.3, w = R * 0.115;
      roundRect(q, x0, -w / 2, x1 - x0, w, w * 0.3);
      q.fillStyle = '#f6f0ea';
      q.fill();
      q.save();
      q.clip();
      q.fillStyle = '#c93a4c';
      for (let x = x0 - w; x < x1; x += w * 1.5) {
        q.beginPath();
        q.moveTo(x, w / 2);
        q.lineTo(x + w * 0.7, w / 2);
        q.lineTo(x + w * 1.5, -w / 2);
        q.lineTo(x + w * 0.8, -w / 2);
        q.fill();
      }
      q.fillStyle = lin(q, 0, -w / 2, 0, w / 2, [0, 'rgba(0,0,0,0.12)'], [0.3, 'rgba(255,255,255,0.65)'], [0.55, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.45)']);
      q.fillRect(x0, -w / 2, x1 - x0, w);
      q.restore();
      ellipse(q, x1 - w * 0.1, 0, w * 0.2, w * 0.45);
      q.fillStyle = '#4a2a2c';
      q.fill();
    }, { blur: 0.018, dx: 0.014, dy: 0.022, a: 0.42 }, 1.2);
  }, { blur: 0.065, dx: 0.035, dy: 0.045, a: 0.42 });
}, { group: 'vessel', level: true });

// Pressed-glass dessert bowl. o.ice = a hill of shaved ice (cendol, ais kacang).
register('vessel_dessert_bowl', (ctx, s, o) => {
  layer(ctx, s, (g) => {
    const R = s * 0.465, n = 24;
    g.beginPath();
    for (let i = 0; i <= 160; i++) {
      const a = (i / 160) * TAU, q = R * (0.988 + 0.012 * Math.cos(a * n));
      g.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    }
    g.closePath();
    g.fillStyle = lin(g, -R, -R, R, R, [0, 'rgba(238,246,249,0.9)'], [0.5, 'rgba(190,206,213,0.82)'], [1, 'rgba(146,164,173,0.9)']);
    g.fill();
    g.save();
    g.clip();
    // The drink tints the glass around it
    if (o.level > 0.02) {
      g.fillStyle = rad(g, 0, 0, R * 0.78, 0, 0, R, [0, col(o.liquid || [176, 106, 52], 0.5 * clamp(o.level))], [1, col(o.liquid || [176, 106, 52], 0)]);
      g.fillRect(-R, -R, R * 2, R * 2);
    }
    // Moulded flutes: each catches the light once
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      g.save();
      g.rotate(a);
      const lit = 0.35 + 0.6 * Math.max(0, Math.cos(a - Math.PI * 0.25), Math.cos(a + Math.PI * 0.75));
      gloss(g, R * 0.9, -R * 0.03, R * 0.1, R * 0.035, 0, lit);
      shade(g, R * 0.9, R * 0.115, R * 0.12, R * 0.022, 0.24);
      g.restore();
    }
    g.restore();
    drink(g, R * 0.8, { ...o, ice: false }, [150, 165, 172]);
    ring(g, R * 0.815, R * 0.035, 0.95, 0.35, true);
    if (o.ice) {
      const c = o.liquid || [176, 106, 52];
      const H = R * 0.68;
      layer(g, s, (q) => {
        blobPath(q, 0, 0, H, H * 0.96, o.rnd, 0.06, 18);
        q.fillStyle = '#c6d6de';
        q.fill();
        // Shaved flakes: cold white on top, syrup soaking in at the edge
        const soak = clamp(o.level) * 0.75;
        for (let pass = 0; pass < 2; pass++) {
          scatter(620, o.rnd, H * (1 - pass * 0.12), H * (0.97 - pass * 0.12), (x, y, rot, _i, edge) => {
            const e = s * (0.006 + o.rnd() * 0.015);
            const base = mix([250, 253, 255], [196, 214, 226], o.rnd() * 0.6);
            blobPath(q, x, y, e, e * 0.6, o.rnd, 0.35, 5, rot);
            q.fillStyle = col(mix(base, c, clamp((edge - 0.45) * 1.6) * soak * (0.4 + o.rnd() * 0.6)), 0.82);
            q.fill();
          }, 0.55);
        }
        dome(q, 0, 0, H, 0.25, 0.3);
        for (let i = 0; i < 46; i++) {
          const a = o.rnd() * TAU, d = o.rnd() * H * 0.85;
          gloss(q, Math.cos(a) * d, Math.sin(a) * d, s * 0.008, s * 0.005, o.rnd() * 3, 1);
        }
      }, { blur: 0.03, dx: 0.012, dy: 0.02, a: 0.3 }, 1.1);
    }
    gloss(g, -R * 0.63, -R * 0.63, R * 0.28, R * 0.05, -0.78, 1);
    gloss(g, R * 0.64, R * 0.64, R * 0.24, R * 0.05, -0.78, 0.95);
  }, { blur: 0.06, dx: 0.028, dy: 0.04, a: 0.4 });
}, { group: 'vessel', level: true });

// ---------- wrappers ----------
// Red plastic snack basket with a greaseproof liner.
register('vessel_basket', (ctx, s, o) => {
  const w = s * 0.96, h = s * 0.76, r = h * 0.4;
  layer(ctx, s, (g) => {
    roundRect(g, -w / 2, -h / 2, w, h, r);
    g.fillStyle = lin(g, -w / 2, -h / 2, w / 2, h / 2, [0, '#dc3a2c'], [0.5, '#b7211a'], [1, '#7a100e']);
    g.fill();
    g.save();
    g.clip();
    // Moulded weave: slots through the wall, following the rim
    const slots = 64;
    for (let row = 0; row < 2; row++) {
      const t = s * (0.045 + row * 0.042), W = w / 2 - t, H = h / 2 - t, rr = Math.max(4, r - t);
      const sx = W - rr, sy = H - rr, arc = (Math.PI / 2) * rr, per = 4 * (sx + sy + arc);
      for (let i = 0; i < slots; i++) {
        // Walk the rounded rectangle: top, corner, right, corner, ...
        let d = ((i + row * 0.5) / slots) * per, x, y, a;
        const legs = [[2 * sx, 0], [arc, 1], [2 * sy, 0], [arc, 1], [2 * sx, 0], [arc, 1], [2 * sy, 0], [arc, 1]];
        let k = 0;
        while (k < 7 && d > legs[k][0]) d -= legs[k++][0];
        const side = k >> 1, turn = (side * Math.PI) / 2;
        const [lx, ly] = side % 2 ? [sy, sx] : [sx, sy];
        if (k % 2) {
          const b = d / rr;
          [x, y, a] = [lx + Math.sin(b) * rr, -ly - Math.cos(b) * rr, b];
        } else [x, y, a] = [-lx + d, -ly - rr, 0];
        g.save();
        g.rotate(turn);
        g.translate(x, y);
        g.rotate(a);
        roundRect(g, -s * 0.011, -s * 0.014, s * 0.022, s * 0.028, s * 0.006);
        g.fillStyle = 'rgba(46,4,4,0.72)';
        g.fill();
        g.lineWidth = s * 0.003;
        g.strokeStyle = 'rgba(255,170,150,0.4)';
        g.stroke();
        g.restore();
      }
    }
    roundRect(g, -w / 2 + s * 0.012, -h / 2 + s * 0.012, w - s * 0.024, h - s * 0.024, r);
    bevel(g, s * 0.022, w / 2, 0.75, 0.45);
    g.restore();
    // Liner: a square sheet pressed in, corners standing over the rim
    layer(g, s, (q) => {
      const k = [[-0.42, -0.27], [-0.1, -0.3], [0.3, -0.36], [0.4, -0.12], [0.43, 0.26], [0.12, 0.29], [-0.27, 0.36], [-0.38, 0.1]];
      q.beginPath();
      k.forEach(([x, y], i) => {
        const [nx, ny] = k[(i + 1) % k.length];
        if (!i) q.moveTo(x * s, y * s);
        q.quadraticCurveTo((x + nx) * 0.5 * s * 0.97, (y + ny) * 0.5 * s * 0.97, nx * s, ny * s);
      });
      q.closePath();
      q.fillStyle = lin(q, -w / 2, -h / 2, w / 2, h / 2, [0, '#e7e1d3'], [0.5, '#f8f4ea'], [1, '#d9d1bf']);
      q.fill();
      q.save();
      q.clip();
      // Hollow of the basket under the sheet
      shade(q, -w * 0.12, -h * 0.13, w * 0.42, h * 0.38, 0.16);
      creases(q, w * 0.95, h * 0.95, 60, o.rnd, 0.055);
      texture(q, -w / 2, -h / 2, w, h, noiseTex(512, 62, 64, 64, 1.6), 0.25, 'soft-light');
      // Oil has soaked through in places
      for (let i = 0; i < 4; i++) {
        blobPath(q, (o.rnd() - 0.5) * w * 0.55, (o.rnd() - 0.5) * h * 0.5, s * (0.03 + o.rnd() * 0.05), s * (0.025 + o.rnd() * 0.035), o.rnd, 0.2, 10);
        q.fillStyle = 'rgba(190,150,70,0.18)';
        q.fill();
      }
      q.restore();
    }, { blur: 0.022, dx: 0.01, dy: 0.015, a: 0.45 }, 1.1);
  }, { blur: 0.055, dx: 0.025, dy: 0.035, a: 0.45 });
}, { group: 'vessel' });

// Newspaper wrapper, opened flat. Columns are grey dashes, never readable words.
register('vessel_paper', (ctx, s, o) => {
  const w = s * 0.94, h = s * 0.84;
  layer(ctx, s, (g) => {
    g.rotate(-0.05);
    g.beginPath();
    g.moveTo(-w * 0.5, -h * 0.47);
    g.quadraticCurveTo(0, -h * 0.51, w * 0.49, -h * 0.49);
    g.quadraticCurveTo(w * 0.475, 0, w * 0.5, h * 0.48);
    g.quadraticCurveTo(0, h * 0.5, -w * 0.485, h * 0.5);
    g.quadraticCurveTo(-w * 0.5, 0, -w * 0.5, -h * 0.47);
    g.fillStyle = lin(g, -w / 2, -h / 2, w / 2, h / 2, [0, '#ddd8ca'], [0.5, '#d2ccbc'], [1, '#bbb4a2']);
    g.fill();
    g.save();
    g.clip();
    const cols = 5, cw = (w * 0.92) / cols, lh = s * 0.0155;
    for (let c = 0; c < cols; c++) {
      const x0 = -w * 0.46 + c * cw;
      for (let y = -h * 0.36; y < h * 0.46; y += lh) {
        if (c > 2 && y > -h * 0.3 && y < h * 0.02) continue; // photo
        if (c < 2 && y > h * 0.1 && y < h * 0.19) continue; // headline
        let x = x0;
        const end = x0 + cw * (o.rnd() < 0.12 ? 0.5 : 0.88);
        while (x < end) {
          const l = Math.min(end - x, s * (0.008 + o.rnd() * 0.02));
          g.fillStyle = `rgba(48,48,52,${0.2 + o.rnd() * 0.16})`;
          g.fillRect(x, y, l, lh * 0.42);
          x += l + s * 0.0045;
        }
      }
    }
    // Headline bars
    for (const [x, y, ww, hh] of [[-0.46, -0.46, 0.62, 0.05], [-0.46, 0.115, 0.34, 0.042]]) {
      let q = x * w;
      while (q < (x + ww) * w) {
        const l = s * (0.03 + o.rnd() * 0.05);
        g.fillStyle = 'rgba(34,34,38,0.42)';
        g.fillRect(q, y * h, l, hh * h);
        q += l + s * 0.012;
      }
    }
    // Halftone photo
    const px = w * 0.1, py = -h * 0.29, pw = w * 0.34, ph = h * 0.29;
    g.fillStyle = lin(g, px, py, px + pw, py + ph, [0, 'rgba(90,90,94,0.5)'], [0.5, 'rgba(150,150,150,0.35)'], [1, 'rgba(50,50,56,0.55)']);
    g.fillRect(px, py, pw, ph);
    g.fillStyle = 'rgba(230,226,214,0.28)';
    for (let y = py; y < py + ph; y += s * 0.009) for (let x = px; x < px + pw; x += s * 0.009) g.fillRect(x, y, s * 0.0042, s * 0.0042);
    texture(g, -w / 2, -h / 2, w, h, noiseTex(512, 63, 3, 3, 1), 0.18, 'overlay');
    texture(g, -w / 2, -h / 2, w, h, noiseTex(512, 64, 128, 128, 1.4), 0.28, 'soft-light');
    creases(g, w, h, 26, o.rnd, 0.05);
    // The two folds it was stored with
    for (const v of [0, 1]) {
      g.save();
      if (v) g.rotate(Math.PI / 2);
      const L = v ? h : w;
      g.fillStyle = lin(g, 0, -s * 0.02, 0, s * 0.025, [0, 'rgba(255,255,255,0)'], [0.45, 'rgba(255,255,255,0.4)'], [0.5, 'rgba(40,34,24,0.26)'], [1, 'rgba(40,34,24,0)']);
      g.fillRect(-L / 2, -s * 0.02, L, s * 0.045);
      g.restore();
    }
    // Oil patches turn newsprint translucent
    for (let i = 0; i < 5; i++) {
      blobPath(g, (o.rnd() - 0.5) * w * 0.6, (o.rnd() - 0.5) * h * 0.6, s * (0.03 + o.rnd() * 0.07), s * (0.03 + o.rnd() * 0.05), o.rnd, 0.18, 12);
      g.fillStyle = 'rgba(120,94,48,0.2)';
      g.fill();
    }
    g.restore();
  }, { blur: 0.025, dx: 0.01, dy: 0.016, a: 0.4 });
}, { group: 'vessel' });
