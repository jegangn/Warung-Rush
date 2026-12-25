// Counters, wall and ticket rail. o.w / o.h = size in px (default s).
import { register } from '../registry.js';
import { col, tone, lerp, roundRect, ellipse, gloss, shade, noiseTex, texture, lin, bevel } from '../paint.js';

const fillTexture = (ctx, w, h, tex, a, blend) => texture(ctx, -w / 2, -h / 2, w, h, tex, a, blend);

// One marble vein: a wandering line that changes width, with a soft halo and thin branches.
function vein(ctx, x, y, a, len, wid, rnd, depth = 0) {
  const step = 7;
  const n = Math.max(1, Math.floor(len / step));
  let drift = 0;
  for (let i = 0; i < n; i++) {
    drift = drift * 0.9 + (rnd() - 0.5) * 0.24;
    const b = a + drift;
    const nx = x + Math.cos(b) * step, ny = y + Math.sin(b) * step;
    // Swells, thins and fades out at both ends
    const fade = Math.sin((Math.PI * (i + 0.5)) / n), k = 0.35 + 0.65 * Math.abs(Math.sin(i * 0.11 + a * 9));
    for (const [w, al] of [[wid * 12, 0.02 * fade], [wid * 4, 0.05 * fade], [wid * k, 0.36 * Math.sqrt(fade)]]) {
      ctx.strokeStyle = `rgba(92,98,108,${al})`;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(nx, ny);
      ctx.stroke();
    }
    x = nx;
    y = ny;
    if (depth < 2 && rnd() < 0.022) vein(ctx, x, y, b + (rnd() > 0.5 ? 1 : -1) * (0.2 + rnd() * 0.35), len * 0.4, wid * 0.55, rnd, depth + 1);
  }
}

// White Ipoh marble, polished, grey veins running one way.
register('counter_marble', (ctx, s, o) => {
  const w = o.w || s, h = o.h || s;
  ctx.save();
  ctx.beginPath();
  ctx.rect(-w / 2, -h / 2, w, h);
  ctx.clip();
  ctx.fillStyle = lin(ctx, -w / 2, -h / 2, w / 2, h / 2, [0, '#eceae6'], [0.5, '#dfdedb'], [1, '#c9c9c8']);
  ctx.fillRect(-w / 2, -h / 2, w, h);
  // Cloudy grey depth inside the stone
  ctx.save();
  ctx.rotate(-0.5);
  const d = w + h;
  texture(ctx, -d / 2, -d / 2, d, d, noiseTex(512, 41, 256, 64, 1.5), 0.3, 'soft-light');
  texture(ctx, -d / 2, -d / 2, d, d, noiseTex(512, 42, 85, 32, 1.5), 0.2, 'soft-light');
  ctx.restore();
  fillTexture(ctx, w, h, noiseTex(512, 43, 2, 2, 0.6), 0.1, 'overlay');
  const n = Math.max(3, Math.round((w * h) / 70000));
  // Hair-fine background veining first, then the main veins
  for (let i = 0; i < n * 5; i++) vein(ctx, (o.rnd() - 0.6) * w, (o.rnd() - 0.4) * h, -0.6 + (o.rnd() - 0.5) * 0.6, h * (0.15 + o.rnd() * 0.35), 0.25 + o.rnd() * 0.35, o.rnd, 1);
  for (let i = 0; i < n; i++) {
    const t = (i + o.rnd() * 0.7) / n;
    vein(ctx, lerp(-w * 0.65, w * 0.5, t), h * (0.15 + o.rnd() * 0.45), -0.55 + (o.rnd() - 0.5) * 0.3, h * (0.7 + o.rnd() * 0.8), 0.8 + o.rnd() * 1.6, o.rnd);
  }
  gloss(ctx, -w * 0.25, -h * 0.28, w * 0.45, h * 0.22, -0.15, 0.4);
  gloss(ctx, w * 0.32, h * 0.22, w * 0.3, h * 0.12, -0.15, 0.22);
  ctx.restore();
}, { group: 'surface' });

// Worn dark timber planks: warung counter.
register('counter_wood', (ctx, s, o) => {
  const w = o.w || s, h = o.h || s;
  const n = Math.max(2, Math.round(h / 88)), ph = h / n;
  ctx.save();
  ctx.beginPath();
  ctx.rect(-w / 2, -h / 2, w, h);
  ctx.clip();
  for (let i = 0; i < n; i++) {
    const y = -h / 2 + i * ph;
    const c = tone([92, 60, 38], (o.rnd() - 0.5) * 0.3);
    ctx.save();
    ctx.beginPath();
    ctx.rect(-w / 2, y, w, ph);
    ctx.clip();
    ctx.fillStyle = lin(ctx, 0, y, 0, y + ph, [0, col(tone(c, 0.08))], [0.6, col(c)], [1, col(tone(c, -0.2))]);
    ctx.fillRect(-w / 2, y, w, ph);
    // Each plank gets its own slice of the grain
    const ox = o.rnd() * 512, oy = o.rnd() * 512;
    ctx.save();
    ctx.translate(-ox, -oy);
    texture(ctx, -w / 2 + ox, y + oy, w, ph, noiseTex(512, 31, 256, 2.6, 1.5), 0.32, 'overlay');
    texture(ctx, -w / 2 + ox, y + oy, w, ph, noiseTex(512, 32, 256, 14, 1.5), 0.4, 'soft-light');
    texture(ctx, -w / 2 + ox, y + oy, w, ph, noiseTex(512, 33, 128, 64, 1.3), 0.32, 'soft-light');
    ctx.restore();
    // Knots
    for (let k = 0; k < Math.max(1, w / 500); k++) {
      if (o.rnd() < 0.45) continue;
      const kx = (o.rnd() - 0.5) * w, ky = y + ph * (0.3 + o.rnd() * 0.4), kr = 4 + o.rnd() * 5;
      for (let q = 6; q > 0; q--) {
        ellipse(ctx, kx, ky, kr * (0.6 + q * 0.5), kr * (0.3 + q * 0.17));
        ctx.lineWidth = 1.3;
        ctx.strokeStyle = `rgba(30,14,5,${0.34 - q * 0.04})`;
        ctx.stroke();
      }
      shade(ctx, kx, ky, kr * 1.5, kr * 0.8, 0.6);
    }
    // Cracks and scratches along the grain
    for (let k = 0; k < w / 55; k++) {
      const x = (o.rnd() - 0.5) * w, cy = y + o.rnd() * ph, len = 14 + o.rnd() * 70;
      const pale = o.rnd() > 0.5;
      ctx.strokeStyle = pale ? 'rgba(235,195,150,0.13)' : 'rgba(20,8,2,0.32)';
      ctx.lineWidth = 0.6 + o.rnd() * 0.7;
      ctx.beginPath();
      ctx.moveTo(x, cy);
      ctx.quadraticCurveTo(x + len / 2, cy + (o.rnd() - 0.5) * 4, x + len, cy + (o.rnd() - 0.5) * 3);
      ctx.stroke();
    }
    // Gap: dark seam, then the next plank's lit edge
    ctx.fillStyle = 'rgba(10,4,1,0.75)';
    ctx.fillRect(-w / 2, y + ph - 2.4, w, 2.4);
    ctx.fillStyle = 'rgba(255,215,165,0.16)';
    ctx.fillRect(-w / 2, y, w, 1.4);
    ctx.restore();
  }
  // Hand-polished sheen
  gloss(ctx, -w * 0.22, -h * 0.25, w * 0.5, h * 0.3, -0.12, 0.13);
  gloss(ctx, w * 0.3, h * 0.25, w * 0.35, h * 0.2, -0.12, 0.07);
  ctx.restore();
}, { group: 'surface' });

// Small white tiles behind the cook line, a little greasy.
register('tile_wall', (ctx, s, o) => {
  const w = o.w || s, h = o.h || s, t = o.tile || 44, gap = 3;
  ctx.save();
  ctx.beginPath();
  ctx.rect(-w / 2, -h / 2, w, h);
  ctx.clip();
  ctx.fillStyle = '#8d877a';
  ctx.fillRect(-w / 2, -h / 2, w, h);
  fillTexture(ctx, w, h, noiseTex(512, 51, 3, 3, 1), 0.3, 'overlay');
  for (let y = -h / 2; y < h / 2; y += t) {
    for (let x = -w / 2; x < w / 2; x += t) {
      const c = tone([233, 231, 223], (o.rnd() - 0.6) * 0.12);
      const q = t - gap;
      ctx.save();
      ctx.translate(x + t / 2, y + t / 2);
      roundRect(ctx, -q / 2, -q / 2, q, q, 3);
      ctx.fillStyle = lin(ctx, -q / 2, -q / 2, q / 2, q / 2, [0, col(tone(c, 0.25))], [0.5, col(c)], [1, col(tone(c, -0.12))]);
      ctx.fill();
      ctx.clip();
      roundRect(ctx, -q / 2, -q / 2, q, q, 3);
      bevel(ctx, 4, q / 2, 0.9, 0.28);
      gloss(ctx, -q * (0.15 + o.rnd() * 0.1), -q * 0.22, q * 0.34, q * 0.1, -0.6, 0.55);
      if (o.rnd() < 0.05) {
        // Hairline crack
        ctx.strokeStyle = 'rgba(70,60,45,0.45)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-q / 2, (o.rnd() - 0.5) * q);
        ctx.lineTo((o.rnd() - 0.5) * q * 0.4, (o.rnd() - 0.5) * q * 0.5);
        ctx.lineTo(q / 2, (o.rnd() - 0.5) * q);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  // Grease film: yellow-brown, heavier toward the stove
  fillTexture(ctx, w, h, noiseTex(512, 52, 128, 170, 1.4), 0.3, 'soft-light');
  ctx.fillStyle = lin(ctx, 0, -h / 2, 0, h / 2, [0, 'rgba(170,130,50,0.02)'], [1, 'rgba(165,120,45,0.17)']);
  ctx.fillRect(-w / 2, -h / 2, w, h);
  for (let i = 0; i < (w * h) / 5000; i++) {
    const r = 0.6 + o.rnd() * 1.6;
    ellipse(ctx, (o.rnd() - 0.5) * w, h * (0.5 - o.rnd() * o.rnd()), r, r * 1.2);
    ctx.fillStyle = 'rgba(120,75,20,0.35)';
    ctx.fill();
  }
  ctx.restore();
}, { group: 'surface' });

// Ticket rail: a rolled steel bar with end screws. o.w = length, o.h = bar height (default 34).
register('rail_steel', (ctx, s, o) => {
  const w = o.w || s, h = o.h || 34;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetX = 2;
  ctx.shadowOffsetY = 6;
  roundRect(ctx, -w / 2, -h / 2, w, h, h * 0.16);
  ctx.fillStyle = lin(ctx, 0, -h / 2, 0, h / 2, [0, '#8f959a'], [0.12, '#f4f6f7'], [0.3, '#c3c8cc'], [0.52, '#8b9196'], [0.6, '#5b6065'], [0.66, '#b6bbbf'], [0.88, '#8a9095'], [1, '#4b5054']);
  ctx.fill();
  ctx.restore();
  ctx.save();
  roundRect(ctx, -w / 2, -h / 2, w, h, h * 0.16);
  ctx.clip();
  fillTexture(ctx, w, h, noiseTex(512, 11, 256, 1.2, 1), 0.2, 'overlay');
  for (let x = -w / 2 + 120; x < w / 2; x += 380) gloss(ctx, x, -h * 0.3, 130, h * 0.12, 0, 0.6);
  // Dark gripping slot where the dockets slide in
  ctx.fillStyle = lin(ctx, 0, h * 0.06, 0, h * 0.17, [0, 'rgba(0,0,0,0.75)'], [1, 'rgba(20,22,24,0.35)']);
  ctx.fillRect(-w / 2, h * 0.06, w, h * 0.11);
  for (const sx of [-1, 1]) {
    const x = sx * (w / 2 - h * 0.5), r = h * 0.15;
    ctx.save();
    ctx.translate(x, -h * 0.2);
    shade(ctx, r * 0.3, r * 0.4, r * 1.6, r * 1.6, 0.5);
    ellipse(ctx, 0, 0, r, r);
    ctx.fillStyle = lin(ctx, -r, -r, r, r, [0, '#fafafa'], [1, '#6a6f74']);
    ctx.fill();
    ctx.rotate(0.7 * sx);
    ctx.fillStyle = 'rgba(20,20,20,0.75)';
    ctx.fillRect(-r * 0.7, -r * 0.13, r * 1.4, r * 0.26);
    ctx.restore();
  }
  ctx.restore();
}, { group: 'surface' });

