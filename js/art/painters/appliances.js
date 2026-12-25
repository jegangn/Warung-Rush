// Cook-line appliances and the holding well. Food and live fire are added by compose.js.
import { register } from '../registry.js';
import { TAU, col, tone, lerp, blobPath, roundRect, ellipse, gloss, shade, layer, scatter, noiseTex, texture, lin, rad, bevel, ring, spin } from '../paint.js';
import { coalSpots } from '../fx.js';

// Where things sit inside an appliance box, as fractions of its side. compose.js uses the same numbers.
export const GRILL_BED = { w: 0.86, h: 0.56 };
export const FRYER_TANK = { y: -0.075, w: 0.8, h: 0.68 };
export const FRYER_SLOT = { x: -0.3, y: 0.442, w: 0.24, h: 0.06 };

const diag = (g, k, ...stops) => lin(g, -k * 0.72, -k * 0.72, k * 0.72, k * 0.72, ...stops);
const STEEL = [[0, '#eef0f1'], [0.35, '#b9bec2'], [0.6, '#9aa0a5'], [1, '#666c71']];

function rivet(g, x, y, r) {
  shade(g, x + r * 0.4, y + r * 0.5, r * 1.7, r * 1.7, 0.5);
  ellipse(g, x, y, r, r);
  g.fillStyle = lin(g, x - r, y - r, x + r, y + r, [0, '#ffffff'], [0.5, '#a6abb0'], [1, '#54595e']);
  g.fill();
}

// Twin-walled steel tank of hot oil with a wire basket, burner slot and thermostat on the front.
register('appliance_fryer', (ctx, s, o) => {
  layer(ctx, s, (g) => {
    const w = s * 0.94, h = s * 0.96;
    roundRect(g, -w / 2, -h / 2, w, h, s * 0.045);
    g.fillStyle = diag(g, w / 2, ...STEEL);
    g.fill();
    g.save();
    g.clip();
    texture(g, -w / 2, -h / 2, w, h, noiseTex(512, 11, 256, 1.2, 1), 0.2, 'overlay');
    texture(g, -w / 2, -h / 2, w, h, noiseTex(512, 71, 64, 64, 1.5), 0.3, 'soft-light');
    // Baked-on oil around the tank
    for (let i = 0; i < 70; i++) {
      const a = o.rnd() * TAU, q = s * (0.4 + o.rnd() * 0.1), r = s * (0.002 + o.rnd() * 0.007);
      ellipse(g, Math.cos(a) * q * 1.05, Math.sin(a) * q, r, r);
      g.fillStyle = `rgba(110,64,14,${0.2 + o.rnd() * 0.35})`;
      g.fill();
    }
    g.restore();
    roundRect(g, -w / 2 + s * 0.006, -h / 2 + s * 0.006, w - s * 0.012, h - s * 0.012, s * 0.045);
    bevel(g, s * 0.014, w / 2, 0.95, 0.5);

    // Tank
    const T = { w: s * FRYER_TANK.w, h: s * FRYER_TANK.h };
    g.save();
    g.translate(0, s * FRYER_TANK.y);
    roundRect(g, -T.w / 2, -T.h / 2, T.w, T.h, s * 0.07);
    g.fillStyle = diag(g, T.w / 2, [0, '#4d5256'], [0.5, '#8c9297'], [1, '#e4e7e9']);
    g.fill();
    const iw = T.w - s * 0.05, ih = T.h - s * 0.05;
    roundRect(g, -iw / 2, -ih / 2, iw, ih, s * 0.055);
    g.fillStyle = rad(g, -s * 0.08, -s * 0.06, s * 0.02, 0, 0, s * 0.48, [0, '#e0a03a'], [0.45, '#c47d1e'], [0.8, '#94540f'], [1, '#5e3208']);
    g.fill();
    g.save();
    g.clip();
    texture(g, -iw / 2, -ih / 2, iw, ih, noiseTex(512, 72, 64, 85, 1.6), 0.35, 'soft-light');
    // Wire basket sunk in the oil: mesh seen through amber
    const bw = iw * 0.9, bh = ih * 0.88, step = s * 0.036;
    roundRect(g, -bw / 2, -bh / 2, bw, bh, s * 0.04);
    g.save();
    g.clip();
    for (const [dx, style, lw] of [[s * 0.004, 'rgba(60,28,0,0.5)', 0.008], [0, 'rgba(238,200,130,0.55)', 0.005]]) {
      g.strokeStyle = style;
      g.lineWidth = s * lw;
      g.beginPath();
      for (let q = -bw / 2; q <= bw / 2; q += step) {
        g.moveTo(q + dx, -bh / 2);
        g.lineTo(q + dx, bh / 2);
      }
      for (let q = -bh / 2; q <= bh / 2; q += step) {
        g.moveTo(-bw / 2, q + dx);
        g.lineTo(bw / 2, q + dx);
      }
      g.stroke();
    }
    g.restore();
    // Crumbs drifting in used oil
    scatter(60, o.rnd, iw * 0.48, ih * 0.48, (x, y) => {
      const r = s * (0.002 + o.rnd() * 0.004);
      ellipse(g, x, y, r, r);
      g.fillStyle = 'rgba(70,30,4,0.7)';
      g.fill();
    });
    shade(g, -iw * 0.42, -ih * 0.44, iw * 0.65, ih * 0.3, 0.42, -0.5);
    gloss(g, -iw * 0.2, -ih * 0.27, iw * 0.24, ih * 0.07, -0.5, 0.65);
    gloss(g, iw * 0.24, ih * 0.27, iw * 0.2, ih * 0.05, -0.5, 0.35);
    g.restore();
    // Basket frame above the oil
    roundRect(g, -bw / 2 + s * 0.004, -bh / 2 + s * 0.008, bw, bh, s * 0.04);
    g.lineWidth = s * 0.018;
    g.strokeStyle = 'rgba(40,18,0,0.55)';
    g.stroke();
    roundRect(g, -bw / 2, -bh / 2, bw, bh, s * 0.04);
    g.lineWidth = s * 0.014;
    g.strokeStyle = '#a4aaae';
    g.stroke();
    bevel(g, s * 0.008, bw / 2, 1, 0.5);
    g.restore();

    // Front panel: burner slot and thermostat
    const L = FRYER_SLOT;
    roundRect(g, L.x * s - s * 0.01, (L.y - L.h) * s, L.w * s + s * 0.02, L.h * s + s * 0.012, s * 0.012);
    g.fillStyle = '#121314';
    g.fill();
    bevel(g, s * 0.006, s * 0.2, 0.7, 0.6, true);
    g.save();
    g.translate(s * 0.31, s * 0.395);
    shade(g, s * 0.01, s * 0.015, s * 0.06, s * 0.06, 0.5);
    ellipse(g, 0, 0, s * 0.043, s * 0.043);
    g.fillStyle = diag(g, s * 0.043, [0, '#55585b'], [1, '#141516']);
    g.fill();
    ring(g, s * 0.04, s * 0.006, 0.6, 0.4);
    g.rotate(0.6);
    g.fillStyle = '#e9e4d6';
    g.fillRect(-s * 0.004, -s * 0.038, s * 0.008, s * 0.024);
    g.restore();

    // Basket handle: two wires running to a black grip over the front edge
    layer(g, s, (q) => {
      q.lineCap = 'round';
      for (const sd of [-1, 1]) {
        for (const [lw, c, dx] of [[0.02, '#6b7075', 0], [0.008, '#f2f4f5', -0.004]]) {
          q.lineWidth = s * lw;
          q.strokeStyle = c;
          q.beginPath();
          q.moveTo(sd * s * 0.08 + dx * s, s * 0.2);
          q.lineTo(sd * s * 0.022 + dx * s, s * 0.33);
          q.lineTo(sd * s * 0.014 + dx * s, s * 0.37);
          q.stroke();
        }
      }
      roundRect(q, -s * 0.034, s * 0.345, s * 0.068, s * 0.165, s * 0.03);
      q.fillStyle = lin(q, -s * 0.034, 0, s * 0.034, 0, [0, '#3a3b3d'], [0.35, '#5d5f62'], [0.6, '#242526'], [1, '#0e0e0f']);
      q.fill();
      gloss(q, -s * 0.01, s * 0.41, s * 0.05, s * 0.008, Math.PI / 2, 0.5);
    }, { blur: 0.02, dx: 0.012, dy: 0.02, a: 0.55 }, 1.15);
  }, { blur: 0.05, dx: 0.02, dy: 0.035, a: 0.5 });
}, { group: 'appliance' });

// Satay grill: ash-grey charcoal in an iron trough, wire rack on top.
// variant 'bed' = trough and coals only, 'rack' = the wires only (so embers can glow between them).
register('appliance_grill', (ctx, s, o) => {
  const w = s * 0.98, h = s * 0.7, bw = s * GRILL_BED.w, bh = s * GRILL_BED.h;
  if (o.variant !== 'rack') {
    layer(ctx, s, (g) => {
      // Feet and carrying handles
      for (const sx of [-1, 1]) {
        g.lineWidth = s * 0.026;
        g.strokeStyle = '#2b2a29';
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(sx * w * 0.47, -h * 0.17);
        g.quadraticCurveTo(sx * w * 0.565, 0, sx * w * 0.47, h * 0.17);
        g.stroke();
        g.lineWidth = s * 0.006;
        g.strokeStyle = 'rgba(255,255,255,0.3)';
        g.stroke();
      }
      const ww = w * 0.96;
      roundRect(g, -ww / 2, -h / 2, ww, h, s * 0.025);
      g.fillStyle = diag(g, ww / 2, [0, '#75706a'], [0.4, '#4a4643'], [1, '#24211f']);
      g.fill();
      g.save();
      g.clip();
      texture(g, -w / 2, -h / 2, w, h, noiseTex(512, 73, 6, 6, 1.4), 0.35, 'overlay');
      // Rust and heat scale on the lip
      for (let i = 0; i < 60; i++) {
        const top = o.rnd() > 0.5, x = (o.rnd() - 0.5) * ww, y = (top ? -1 : 1) * h * (0.42 + o.rnd() * 0.08);
        blobPath(g, x, y, s * (0.004 + o.rnd() * 0.02), s * (0.003 + o.rnd() * 0.009), o.rnd, 0.35, 7);
        g.fillStyle = `rgba(${148 + o.rnd() * 30},${70 + o.rnd() * 20},28,${0.12 + o.rnd() * 0.3})`;
        g.fill();
      }
      g.restore();
      roundRect(g, -ww / 2 + 1, -h / 2 + 1, ww - 2, h - 2, s * 0.025);
      bevel(g, s * 0.012, ww / 2, 0.55, 0.5);
      // Bed
      roundRect(g, -bw / 2, -bh / 2, bw, bh, s * 0.015);
      g.fillStyle = '#1a1110';
      g.fill();
      g.save();
      g.clip();
      g.fillStyle = rad(g, 0, 0, 0, 0, 0, bw * 0.55, [0, 'rgba(190,52,8,0.75)'], [0.6, 'rgba(120,28,4,0.55)'], [1, 'rgba(40,10,4,0.2)']);
      g.fillRect(-bw / 2, -bh / 2, bw, bh);
      for (const c of coalSpots(bw, bh)) {
        const x = c.x * bw, y = c.y * bh, r = c.r * bh;
        shade(g, x + r * 0.2, y + r * 0.3, r * 1.2, r, 0.6);
        // Broken lump: angular, black, dusted with pale ash on the lit side
        g.save();
        g.translate(x, y);
        g.rotate(c.rot);
        g.beginPath();
        const n = 7;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU, q = r * (0.72 + o.rnd() * 0.36);
          g.lineTo(Math.cos(a) * q, Math.sin(a) * q * 0.76);
        }
        g.closePath();
        const ash = 78 + c.heat * 74;
        g.rotate(-c.rot);
        g.fillStyle = lin(g, -r * 0.7, -r * 0.7, r * 0.6, r * 0.6, [0, col([ash + 34, ash + 30, ash + 24])], [0.45, col([ash * 0.62, ash * 0.58, ash * 0.55])], [1, c.heat > 0.4 ? '#8a2f0c' : '#1a1412']);
        g.fill();
        g.clip();
        for (let i = 0; i < 16; i++) {
          ellipse(g, (o.rnd() - 0.5) * r * 1.8, (o.rnd() - 0.5) * r * 1.5, r * (0.04 + o.rnd() * 0.13), r * (0.03 + o.rnd() * 0.07), o.rnd() * 3);
          g.fillStyle = o.rnd() > 0.45 ? 'rgba(214,208,198,0.28)' : 'rgba(0,0,0,0.35)';
          g.fill();
        }
        if (c.heat > 0.35) {
          // Glowing crack
          g.strokeStyle = `rgba(255,${110 + c.heat * 70},30,0.75)`;
          g.lineWidth = r * 0.07;
          g.beginPath();
          g.moveTo(-r * 0.5, r * (o.rnd() - 0.4) * 0.6);
          g.lineTo(0, r * (o.rnd() - 0.4) * 0.5);
          g.lineTo(r * 0.7, r * (o.rnd() - 0.2) * 0.6);
          g.stroke();
        }
        g.restore();
      }
      roundRect(g, -bw / 2, -bh / 2, bw, bh, s * 0.015);
      bevel(g, s * 0.07, bw / 2, 0.06, 0.7, true);
      g.restore();
    }, { blur: 0.05, dx: 0.02, dy: 0.035, a: 0.55 });
  }
  if (o.variant !== 'bed') {
    layer(ctx, s, (g) => {
      const rw = bw + s * 0.045, rh = bh + s * 0.045, n = 25;
      const wire = (x0, y0, x1, y1, lw) => {
        const v = x0 === x1;
        const [ax, ay] = v ? [1, 0] : [0, 1];
        g.lineCap = 'round';
        for (const [k, off, c] of [[1, 0, '#3b3735'], [0.55, -0.12, '#8f8a86'], [0.2, -0.24, 'rgba(255,250,240,0.8)']]) {
          g.strokeStyle = c;
          g.lineWidth = lw * k;
          g.beginPath();
          g.moveTo(x0 + ax * off * lw, y0 + ay * off * lw);
          g.lineTo(x1 + ax * off * lw, y1 + ay * off * lw);
          g.stroke();
        }
      };
      for (let i = 0; i <= n; i++) {
        const x = lerp(-rw / 2, rw / 2, i / n);
        wire(x, -rh / 2, x, rh / 2, s * (i % n ? 0.0095 : 0.018));
      }
      for (const t of [0, 0.33, 0.67, 1]) wire(-rw / 2, lerp(-rh / 2, rh / 2, t), rw / 2, lerp(-rh / 2, rh / 2, t), s * 0.017);
      // Burnt marinade stuck to the wires where food sits
      g.save();
      g.globalCompositeOperation = 'source-atop';
      scatter(130, o.rnd, rw * 0.4, rh * 0.42, (x, y) => {
        blobPath(g, x, y, s * (0.008 + o.rnd() * 0.022), s * (0.006 + o.rnd() * 0.014), o.rnd, 0.3, 7);
        g.fillStyle = `rgba(${16 + o.rnd() * 40},${8 + o.rnd() * 14},4,${0.35 + o.rnd() * 0.4})`;
        g.fill();
      });
      g.restore();
    }, { blur: 0.012, dx: 0.008, dy: 0.014, a: 0.6 }, 1.1);
  }
}, { group: 'appliance' });

// Cast-iron tawa for roti: thick, flat, seasoned black, wet with oil.
register('appliance_griddle', (ctx, s, o) => {
  layer(ctx, s, (g) => {
    const R = s * 0.47;
    // Lugs
    for (const sx of [-1, 1]) {
      roundRect(g, sx * R * 0.99 - s * 0.03, -s * 0.075, s * 0.06, s * 0.15, s * 0.02);
      g.fillStyle = lin(g, 0, -s * 0.07, 0, s * 0.07, [0, '#5c5a58'], [1, '#161514']);
      g.fill();
    }
    ellipse(g, 0, 0, R, R);
    g.fillStyle = diag(g, R, [0, '#7f7c79'], [0.35, '#454341'], [1, '#121110']);
    g.fill();
    ring(g, R * 0.985, R * 0.02, 0.7, 0.4);
    // Flat plate inside the thick rim
    const P = R * 0.915;
    ellipse(g, 0, 0, P, P);
    g.fillStyle = rad(g, -P * 0.1, -P * 0.12, P * 0.1, 0, 0, P, [0, '#3f3a36'], [0.5, '#302c29'], [0.85, '#24211f'], [1, '#171514']);
    g.fill();
    g.save();
    g.clip();
    texture(g, -P, -P, P * 2, P * 2, noiseTex(512, 74, 3, 3, 1.2), 0.24, 'overlay');
    texture(g, -P, -P, P * 2, P * 2, noiseTex(512, 75, 64, 64, 1.8), 0.5, 'soft-light');
    // Turning marks from the scraper
    for (let i = 0; i < 54; i++) {
      const q = P * (0.12 + o.rnd() * 0.85), a = o.rnd() * TAU;
      g.strokeStyle = i % 3 ? 'rgba(255,240,220,0.05)' : 'rgba(0,0,0,0.25)';
      g.lineWidth = s * (0.001 + o.rnd() * 0.004);
      g.beginPath();
      g.arc((o.rnd() - 0.5) * P * 0.08, 0, q, a, a + 0.4 + o.rnd() * 1.3);
      g.stroke();
    }
    // Browned oil crust near the rim
    for (let i = 0; i < 46; i++) {
      const a = o.rnd() * TAU, q = P * (0.86 + o.rnd() * 0.12);
      blobPath(g, Math.cos(a) * q, Math.sin(a) * q, s * (0.01 + o.rnd() * 0.02), s * (0.006 + o.rnd() * 0.01), o.rnd, 0.3, 8, a);
      g.fillStyle = `rgba(94,48,16,${0.12 + o.rnd() * 0.25})`;
      g.fill();
    }
    // Pool of hot oil: broad flat sheen broken into patches
    gloss(g, -P * 0.3, -P * 0.34, P * 0.62, P * 0.3, -0.75, 0.24);
    gloss(g, P * 0.34, P * 0.38, P * 0.42, P * 0.15, -0.75, 0.1);
    for (let i = 0; i < 24; i++) {
      const a = o.rnd() * TAU, q = P * Math.sqrt(o.rnd()) * 0.85, r = s * (0.004 + o.rnd() * 0.016);
      const x = Math.cos(a) * q, y = Math.sin(a) * q;
      blobPath(g, x, y, r * 1.2, r, o.rnd, 0.12, 9);
      g.fillStyle = 'rgba(210,150,60,0.16)';
      g.fill();
      gloss(g, x - r * 0.35, y - r * 0.4, r * 0.55, r * 0.28, -0.7, 0.85);
    }
    g.restore();
    ring(g, P, R * 0.03, 0.35, 0.7, true);
  }, { blur: 0.055, dx: 0.022, dy: 0.038, a: 0.58 });
}, { group: 'appliance' });

// Tall stock pot, looking down the steel wall to simmering broth.
register('appliance_pot', (ctx, s, o) => {
  layer(ctx, s, (g) => {
    const R = s * 0.445;
    for (const sx of [-1, 1]) {
      g.save();
      g.scale(sx, 1);
      g.lineCap = 'round';
      for (const [lw, c, off] of [[0.045, '#4f5458', 0], [0.032, '#aab0b4', -0.003], [0.01, '#ffffff', -0.012]]) {
        g.lineWidth = s * lw;
        g.strokeStyle = c;
        g.beginPath();
        g.moveTo(R * 0.97, -s * 0.085 + off * s);
        g.quadraticCurveTo(R * 1.19, -s * 0.08 + off * s, R * 1.16, off * s);
        g.quadraticCurveTo(R * 1.19, s * 0.08 + off * s, R * 0.97, s * 0.085 + off * s);
        g.stroke();
      }
      g.restore();
    }
    // Rolled rim
    ellipse(g, 0, 0, R, R);
    g.fillStyle = diag(g, R, ...STEEL);
    g.fill();
    spin(g, R, 0.4);
    ring(g, R * 0.985, R * 0.025, 1, 0.5);
    // Inside wall: deep, brushed, reflecting the broth low down
    const I = R * 0.93, B = R * 0.79;
    ellipse(g, 0, 0, I, I);
    g.fillStyle = diag(g, I, [0, '#3d4246'], [0.4, '#7d8388'], [0.75, '#c3c8cb'], [1, '#f0f2f3']);
    g.fill();
    spin(g, I, 0.28);
    g.save();
    ellipse(g, 0, 0, I, I);
    g.clip();
    g.fillStyle = rad(g, 0, 0, B * 0.96, 0, 0, I, [0, 'rgba(120,62,12,0.75)'], [0.45, 'rgba(150,90,30,0.2)'], [1, 'rgba(0,0,0,0)']);
    g.fillRect(-I, -I, I * 2, I * 2);
    // Scum line left as the stock reduced
    for (let i = 0; i < 90; i++) {
      const a = o.rnd() * TAU, q = B * (1.01 + o.rnd() * 0.06), r = s * (0.002 + o.rnd() * 0.005);
      ellipse(g, Math.cos(a) * q, Math.sin(a) * q, r * 1.6, r * 0.7, a + Math.PI / 2);
      g.fillStyle = 'rgba(120,76,30,0.5)';
      g.fill();
    }
    g.restore();
    // Broth
    ellipse(g, 0, 0, B, B);
    g.fillStyle = rad(g, -B * 0.2, -B * 0.2, B * 0.05, 0, 0, B, [0, '#d9a04a'], [0.5, '#c0812f'], [0.85, '#99601d'], [1, '#6d3f10']);
    g.fill();
    g.save();
    g.clip();
    texture(g, -B, -B, B * 2, B * 2, noiseTex(512, 76, 64, 64, 1.7), 0.5, 'soft-light');
    // Oil eyes floating on stock
    for (let i = 0; i < 70; i++) {
      const a = o.rnd() * TAU, q = B * Math.sqrt(o.rnd()) * 0.95, r = s * (0.004 + o.rnd() ** 2 * 0.022);
      const x = Math.cos(a) * q, y = Math.sin(a) * q;
      ellipse(g, x, y, r, r * 0.92);
      g.fillStyle = 'rgba(244,186,84,0.3)';
      g.fill();
      g.lineWidth = s * 0.0022;
      g.strokeStyle = 'rgba(110,56,8,0.5)';
      g.stroke();
      gloss(g, x - r * 0.35, y - r * 0.4, r * 0.45, r * 0.28, -0.7, 0.75);
    }
    // Spring onion rings and pepper
    for (let i = 0; i < 16; i++) {
      const a = o.rnd() * TAU, q = B * Math.sqrt(o.rnd()) * 0.9, r = s * (0.007 + o.rnd() * 0.004);
      ellipse(g, Math.cos(a) * q, Math.sin(a) * q, r, r * 0.8, a);
      g.lineWidth = s * 0.0045;
      g.strokeStyle = col(tone([92, 140, 50], (o.rnd() - 0.4) * 0.5));
      g.stroke();
    }
    shade(g, -B * 0.55, -B * 0.6, B * 0.8, B * 0.45, 0.5, -0.78);
    gloss(g, B * 0.3, B * 0.36, B * 0.4, B * 0.13, -0.78, 0.35);
    gloss(g, -B * 0.16, -B * 0.14, B * 0.26, B * 0.09, -0.78, 0.4);
    g.restore();
    ring(g, I, R * 0.025, 0.9, 0.55, true);
  }, { blur: 0.075, dx: 0.035, dy: 0.055, a: 0.55 });
}, { group: 'appliance' });

// Bamboo steamer basket, lid off, on its steel base.
register('appliance_steamer', (ctx, s, o) => {
  layer(ctx, s, (g) => {
    const R = s * 0.455;
    // Steel water pan showing underneath
    ellipse(g, 0, 0, s * 0.485, s * 0.485);
    g.fillStyle = diag(g, s * 0.485, ...STEEL);
    g.fill();
    spin(g, s * 0.485, 0.4);
    ring(g, s * 0.478, s * 0.012, 1, 0.5);
    layer(g, s, (q) => {
      const straw = [206, 164, 98];
      ellipse(q, 0, 0, R, R);
      q.fillStyle = diag(q, R, [0, '#e9c78b'], [0.5, '#bd9150'], [1, '#785225']);
      q.fill();
      // Bent bamboo strips: thin concentric laminations
      for (let i = 0; i < 9; i++) {
        const r = R * (0.995 - i * 0.0165);
        ellipse(q, 0, 0, r, r);
        q.lineWidth = R * 0.0055;
        q.strokeStyle = i % 3 === 2 ? 'rgba(60,32,8,0.75)' : `rgba(94,58,20,${0.18 + o.rnd() * 0.22})`;
        q.stroke();
        ring(q, r - R * 0.007, R * 0.006, 0.45, 0.12);
      }
      // Rattan stitches where the strips are laced
      for (const a0 of [0.35, 2.2, 4.1, 5.4]) {
        for (let k = 0; k < 4; k++) {
          const a = a0 + k * 0.045;
          q.save();
          q.rotate(a);
          roundRect(q, R * 0.862, -R * 0.013, R * 0.135, R * 0.026, R * 0.012);
          q.fillStyle = lin(q, 0, -R * 0.013, 0, R * 0.013, [0, '#f0d6a0'], [0.5, '#a8793c'], [1, '#5a3713']);
          q.fill();
          q.restore();
        }
      }
      // Floor: dark steam gaps under flat slats
      const I = R * 0.85;
      ellipse(q, 0, 0, I, I);
      q.fillStyle = '#241608';
      q.fill();
      q.save();
      q.clip();
      const n = 15, sw = (I * 2) / n;
      for (let i = 0; i < n; i++) {
        const y = -I + i * sw, c = tone(straw, (o.rnd() - 0.55) * 0.3);
        q.fillStyle = lin(q, 0, y, 0, y + sw * 0.82, [0, col(tone(c, 0.25))], [0.2, col(c)], [0.8, col(tone(c, -0.12))], [1, col(tone(c, -0.45))]);
        q.fillRect(-I, y, I * 2, sw * 0.82);
        // Steam holes punched through every second slat
        if (i % 2) {
          for (let x = -I * 0.8 + (i % 4) * sw * 0.4; x < I * 0.85; x += sw * 1.7) {
            ellipse(q, x, y + sw * 0.41, sw * 0.17, sw * 0.17);
            q.fillStyle = '#1d1106';
            q.fill();
            q.strokeStyle = 'rgba(255,230,180,0.35)';
            q.lineWidth = sw * 0.05;
            q.beginPath();
            q.arc(x, y + sw * 0.41, sw * 0.19, 0, Math.PI * 0.6);
            q.stroke();
          }
        }
      }
      texture(q, -I, -I, I * 2, I * 2, noiseTex(512, 77, 128, 3, 1.5), 0.32, 'overlay');
      // Damp patches from years of steaming
      texture(q, -I, -I, I * 2, I * 2, noiseTex(512, 78, 85, 85, 1.8), 0.45, 'soft-light');
      ellipse(q, 0, 0, I, I);
      bevel(q, I * 0.07, I, 0.25, 0.6, true);
      shade(q, -I * 0.62, -I * 0.62, I * 0.85, I * 0.4, 0.55, -0.78);
      q.restore();
      ring(q, I, R * 0.016, 0.7, 0.6, true);
      gloss(q, -R * 0.65, -R * 0.65, R * 0.24, R * 0.03, -0.78, 0.6);
    }, { blur: 0.035, dx: 0.014, dy: 0.022, a: 0.6 }, 1.1);
  }, { blur: 0.06, dx: 0.028, dy: 0.042, a: 0.52 });
}, { group: 'appliance' });

// Holding well: round steel insert in a bain-marie frame. variant 'lid' = just the lid.
register('well_bain', (ctx, s, o) => {
  if (o.variant === 'lid') {
    layer(ctx, s, (g) => {
      const R = s * 0.385;
      ellipse(g, 0, 0, R, R);
      g.fillStyle = diag(g, R, ...STEEL);
      g.fill();
      spin(g, R, 0.55);
      ring(g, R * 0.98, R * 0.035, 1, 0.5);
      ring(g, R * 0.84, R * 0.05, 0.6, 0.3, true);
      ring(g, R * 0.78, R * 0.04, 0.7, 0.25);
      g.save();
      ellipse(g, 0, 0, R, R);
      g.clip();
      texture(g, -R, -R, R * 2, R * 2, noiseTex(512, 79, 64, 64, 1.4), 0.3, 'soft-light');
      g.restore();
      // Vent hole and beads of condensation
      ellipse(g, R * 0.42, -R * 0.36, R * 0.045, R * 0.045);
      g.fillStyle = '#1b1c1d';
      g.fill();
      layer(g, s * 0.3, (q) => {
        const k = R * 0.2;
        ellipse(q, 0, 0, k, k);
        q.fillStyle = rad(q, -k * 0.35, -k * 0.4, k * 0.05, 0, 0, k, [0, '#77797b'], [0.4, '#2d2e30'], [1, '#0c0c0d']);
        q.fill();
        gloss(q, -k * 0.35, -k * 0.4, k * 0.3, k * 0.16, -0.7, 0.85);
      }, { blur: 0.12, dx: 0.06, dy: 0.09, a: 0.6 }, 2);
      gloss(g, -R * 0.45, -R * 0.45, R * 0.3, R * 0.1, -0.78, 0.8);
    }, { blur: 0.045, dx: 0.02, dy: 0.03, a: 0.5 });
    return;
  }
  layer(ctx, s, (g) => {
    const w = s * 0.95, R = s * 0.4;
    roundRect(g, -w / 2, -w / 2, w, w, s * 0.05);
    g.fillStyle = diag(g, w / 2, ...STEEL);
    g.fill();
    g.save();
    g.clip();
    texture(g, -w / 2, -w / 2, w, w, noiseTex(512, 11, 256, 1.2, 1), 0.2, 'overlay');
    texture(g, -w / 2, -w / 2, w, w, noiseTex(512, 12, 85, 85, 1.3), 0.3, 'soft-light');
    g.restore();
    roundRect(g, -w / 2 + s * 0.007, -w / 2 + s * 0.007, w - s * 0.014, w - s * 0.014, s * 0.05);
    bevel(g, s * 0.014, w / 2, 0.95, 0.5);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) rivet(g, sx * w * 0.43, sy * w * 0.43, s * 0.012);
    // Cut-out with hot water around the insert
    ellipse(g, 0, 0, R * 1.09, R * 1.09);
    g.fillStyle = diag(g, R * 1.09, [0, '#1d2326'], [0.6, '#46565d'], [1, '#90a4ac']);
    g.fill();
    ring(g, R * 1.09, s * 0.012, 0.95, 0.6, true);
    gloss(g, R * 0.74, R * 0.74, R * 0.16, R * 0.03, -0.78, 0.9);
    // Insert
    ellipse(g, 0, 0, R, R);
    g.fillStyle = diag(g, R, ...STEEL);
    g.fill();
    spin(g, R, 0.4);
    ring(g, R * 0.985, R * 0.025, 1, 0.45);
    const I = R * 0.89;
    ellipse(g, 0, 0, I, I);
    g.fillStyle = diag(g, I, [0, '#2f3437'], [0.4, '#62686d'], [0.8, '#a9afb3'], [1, '#dfe2e4']);
    g.fill();
    spin(g, I, 0.2);
    ellipse(g, 0, 0, I * 0.76, I * 0.76);
    g.fillStyle = diag(g, I * 0.76, [0, '#5a6064'], [0.5, '#7d8388'], [1, '#989ea3']);
    g.fill();
    spin(g, I * 0.76, 0.25);
    ring(g, I * 0.76, I * 0.04, 0.55, 0.4, true);
    ellipse(g, 0, 0, I, I);
    bevel(g, I * 0.05, I, 0.8, 0.6, true);
  }, { blur: 0.035, dx: 0.014, dy: 0.022, a: 0.45 });
}, { group: 'appliance', steps: [{ variant: 'well' }, { variant: 'lid' }] });
