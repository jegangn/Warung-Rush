// Live effects, drawn every frame. Everything is a few baked glow sprites (made once) plus plain arcs:
// no per-frame canvases, gradients or shadowBlur.
import { TAU, makeCanvas, col, tone, clamp, lerp, rng } from './paint.js';

// One switch for slow devices: 1 = everything, 0.5 = half the vapour, bubbles and particles.
let quality = 1;
export function setFxQuality(q) {
  quality = q;
}

const frac = (v) => v - Math.floor(v);
// Cheap repeatable random from a number.
const rand = (n) => frac(Math.sin(n * 127.1 + 311.7) * 43758.5453);

const baked = new Map();
function bake(key, w, h, draw) {
  let c = baked.get(key);
  if (!c) {
    c = makeCanvas(w, h);
    draw(c.getContext('2d'), w, h);
    baked.set(key, c);
  }
  return c;
}

function glow(g, x, y, rx, ry, stops) {
  g.save();
  g.translate(x, y);
  g.scale(1, ry / rx);
  const r = g.createRadialGradient(0, 0, 0, 0, 0, rx);
  stops.forEach(([t, c]) => r.addColorStop(t, c));
  g.fillStyle = r;
  g.fillRect(-rx, -rx, rx * 2, rx * 2);
  g.restore();
}

// One gas flame tongue, root at the bottom centre, tip at the top.
const tongue = () => bake('tongue', 48, 128, (g) => {
  // Teardrop body, soft-edged by drawing it a few times smaller and stronger
  for (let i = 0; i < 9; i++) {
    const k = 1 - i * 0.085, w = 21 * k, top = 128 - 124 * k;
    g.beginPath();
    g.moveTo(24, top);
    g.bezierCurveTo(24 + w * 0.35, top + 40 * k, 24 + w, 74, 24 + w * 0.85, 104);
    g.quadraticCurveTo(24, 134, 24 - w * 0.85, 104);
    g.bezierCurveTo(24 - w, 74, 24 - w * 0.35, top + 40 * k, 24, top);
    const f = g.createLinearGradient(0, 0, 0, 128);
    f.addColorStop(0, 'rgba(255,176,84,0.16)');
    f.addColorStop(0.2, 'rgba(250,150,84,0.17)');
    f.addColorStop(0.38, 'rgba(110,110,240,0.17)');
    f.addColorStop(0.62, 'rgba(40,96,255,0.24)');
    f.addColorStop(1, 'rgba(60,150,255,0.26)');
    g.fillStyle = f;
    g.fill();
  }
  glow(g, 24, 96, 10, 30, [[0, 'rgba(205,240,255,0.95)'], [0.5, 'rgba(130,200,255,0.55)'], [1, 'rgba(90,150,255,0)']]);
});

// Cloud puff: overlapping soft lobes, so it never looks like a plain disc.
const puff = (dark) => bake('puff' + dark, 128, 128, (g) => {
  const rnd = rng(dark ? 5 : 4);
  for (let i = 0; i < 13; i++) {
    const a = rnd() * TAU, d = rnd() * 26, r = 20 + rnd() * 16;
    // Smoke mixes soot with paler ash, or it vanishes over a black pan
    const v = 40 + (i % 4) * 26, c = dark ? `${v + 4},${v},${v - 3}` : '255,255,255';
    glow(g, 64 + Math.cos(a) * d, 64 + Math.sin(a) * d, r, r, [[0, `rgba(${c},0.3)`], [0.5, `rgba(${c},0.15)`], [1, `rgba(${c},0)`]]);
  }
});

const ember = () => bake('ember', 64, 64, (g) => {
  glow(g, 32, 32, 32, 32, [[0, 'rgba(255,190,80,0.95)'], [0.25, 'rgba(255,112,24,0.7)'], [0.6, 'rgba(220,48,8,0.28)'], [1, 'rgba(160,20,0,0)']]);
});

const halo = () => bake('halo', 128, 128, (g) => {
  glow(g, 64, 64, 64, 64, [[0, 'rgba(70,120,255,0)'], [0.68, 'rgba(70,120,255,0.3)'], [1, 'rgba(70,110,255,0)']]);
});

function stamp(ctx, img, x, y, w, h, a) {
  ctx.globalAlpha = a;
  ctx.drawImage(img, x - w / 2, y - h / 2, w, h);
}

// Soft contact shadow for moving things: shade() in paint.js looks the same but builds a gradient on every call.
const smudge = () => bake('smudge', 128, 128, (g) => glow(g, 64, 64, 64, 64, [[0, 'rgba(0,0,0,1)'], [0.6, 'rgba(0,0,0,0.45)'], [1, 'rgba(0,0,0,0)']]));
export function drawShade(ctx, x, y, rx, ry, a = 0.35) {
  const was = ctx.globalAlpha;
  stamp(ctx, smudge(), x, y, rx * 2, ry * 2, was * a);
  ctx.globalAlpha = was;
}

// ---------- fire ----------
function drawTongue(ctx, x, y, dir, len, wid, a) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(dir + Math.PI / 2);
  ctx.globalAlpha *= a;
  ctx.drawImage(tongue(), -wid / 2, -len, wid, len * 1.12);
  ctx.restore();
}

const flicker = (time, i) => 0.78 + 0.16 * Math.sin(time * 11 + i * 2.4) + 0.12 * Math.sin(time * 23 + i * 5.1) + 0.1 * rand(i);

// Ring of gas flames licking out from under a pan of radius r. Draw it before the pan.
export function drawFlame(ctx, x, y, r, time, level = 1) {
  if (level <= 0.01) return;
  ctx.save();
  const h = r * 2.75;
  stamp(ctx, halo(), x, y, h, h, 0.7 * clamp(level));
  ctx.globalAlpha = 1;
  const n = 30;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + 0.05 * Math.sin(time * 5 + i * 1.7);
    const len = r * 0.42 * flicker(time, i) * lerp(0.45, 1, level);
    drawTongue(ctx, x + Math.cos(a) * r * 0.93, y + Math.sin(a) * r * 0.93, a, len, r * 0.2, 0.95);
  }
  ctx.restore();
}

// Straight burner seen through a slot (fryer). Flames point up from (x,y)..(x+w,y).
export function drawFlameRow(ctx, x, y, w, h, time, level = 1) {
  if (level <= 0.01) return;
  const n = Math.max(3, Math.round(w / (h * 0.42)));
  for (let i = 0; i < n; i++) drawTongue(ctx, x + ((i + 0.5) / n) * w, y, -Math.PI / 2, h * flicker(time, i) * level, (w / n) * 1.7, 1);
}

// ---------- charcoal ----------
// Lump positions shared with the grill painter, as fractions of the bed (-0.5..0.5).
const coals = new Map();
export function coalSpots(w, h) {
  const ny = 5, nx = Math.max(3, Math.round((ny * w) / h));
  const key = nx;
  if (!coals.has(key)) {
    const rnd = rng(77), out = [];
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        out.push({ x: (i + 0.5 + (rnd() - 0.5) * 0.6) / nx - 0.5, y: (j + 0.5 + (rnd() - 0.5) * 0.5) / ny - 0.5, r: (0.55 + rnd() * 0.25) / ny, rot: rnd() * TAU, heat: rnd() });
      }
    }
    coals.set(key, out);
  }
  return coals.get(key);
}

// Glow of a charcoal bed centred on (x,y). It breathes: patches brighten and fade under the ash.
export function drawEmbers(ctx, x, y, w, h, time, level = 1) {
  if (level <= 0.01) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  coalSpots(w, h).forEach((c, i) => {
    const pulse = 0.5 + 0.3 * Math.sin(time * (0.7 + c.heat) + i * 1.9) + 0.2 * Math.sin(time * 2.3 + c.x * 9);
    const px = x + c.x * w, py = y + c.y * h, d = c.r * h;
    // Heat shows in the gap beside each lump more than on its ashy top
    stamp(ctx, ember(), px + d * 0.7, py + d * 0.55, d * 2.2, d * 1.7, clamp((0.35 + 0.65 * c.heat) * pulse * 1.5 * level));
    if (c.heat > 0.55) stamp(ctx, ember(), px, py, d * 1.7, d * 1.4, clamp(pulse * 0.65 * level));
  });
  ctx.restore();
}

// ---------- liquids ----------
// Bubbles swelling and popping in hot oil or broth, thickest in a band around the food.
export function drawBubbles(ctx, x, y, r, time, strength = 1, color = [214, 150, 50]) {
  const n = Math.round(76 * clamp(strength) * quality);
  if (!n) return;
  const body = col(tone(color, 0.45), 0.5), edge = col(tone(color, 0.85), 0.95), dark = col(tone(color, -0.5), 0.4);
  ctx.save();
  for (let i = 0; i < n; i++) {
    const cyc = time * (1.1 + rand(i) * 1.6) + rand(i + 0.5) * 9;
    const k = Math.floor(cyc), t = cyc - k, id = i * 13.7 + k * 3.1;
    const a = rand(id) * TAU, d = r * (0.5 + 0.5 * Math.sqrt(rand(id + 1)));
    const bx = x + Math.cos(a) * d, by = y + Math.sin(a) * d;
    const size = r * (0.024 + 0.07 * rand(id + 2) ** 2) * (0.4 + t * 0.6);
    if (t < 0.86) {
      ctx.beginPath();
      ctx.arc(bx, by, size, 0, TAU);
      ctx.fillStyle = body;
      ctx.fill();
      ctx.lineWidth = Math.max(0.5, size * 0.22);
      ctx.strokeStyle = dark;
      ctx.stroke();
      ctx.strokeStyle = edge;
      ctx.beginPath();
      ctx.arc(bx, by, size * 0.78, Math.PI * 0.95, Math.PI * 1.65);
      ctx.stroke();
    } else {
      // Pop: a thin ring spreading out
      const q = (t - 0.86) / 0.14;
      ctx.globalAlpha = 1 - q;
      ctx.lineWidth = Math.max(0.4, size * 0.14);
      ctx.strokeStyle = edge;
      ctx.beginPath();
      ctx.arc(bx, by, size * (1 + q * 0.7), 0, TAU);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}

// Falling stream from a spout at (x0,y0) to the surface at (x1,y1), with ripples where it lands.
export function drawPour(ctx, x0, y0, x1, y1, color, time) {
  const len = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
  const w = 12, n = 14; // the stream is as thick as the spout, however short the fall
  ctx.save();
  // Ripples
  for (let i = 0; i < 3; i++) {
    const t = frac(time * 1.5 + i / 3);
    ctx.beginPath();
    ctx.arc(x1, y1, w * (0.8 + t * 2.4), 0, TAU);
    ctx.lineWidth = w * 0.16;
    ctx.strokeStyle = col(tone(color, 0.55), 0.6 * (1 - t));
    ctx.stroke();
  }
  // Ribbon: wide at the spout, gathered in the middle, wobbling faster near the bottom
  const side = (sd, k, off) => {
    for (let j = 0; j <= n; j++) {
      const i = sd > 0 ? j : n - j, t = i / n;
      const wob = Math.sin(t * 9 - time * 17) * w * 0.12 * t + off * w;
      const half = (w / 2) * k * (1 - 0.42 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.5) + 0.09 * Math.sin(t * 15 - time * 23));
      ctx.lineTo(lerp(x0, x1, t) + nx * (sd * half + wob), lerp(y0, y1, t) + ny * (sd * half + wob));
    }
  };
  for (const [k, off, c] of [[1.12, 0.03, col(tone(color, -0.35), 0.92)], [0.86, -0.02, col(color, 0.96)], [0.26, 0.17, col(tone(color, 0.7), 0.75)]]) {
    ctx.beginPath();
    side(1, k, off);
    side(-1, k, off);
    ctx.closePath();
    ctx.fillStyle = c;
    ctx.fill();
  }
  // Droplets kicked up
  for (let i = 0; i < 6; i++) {
    const cyc = time * 2.6 + rand(i) * 7, t = frac(cyc), a = rand(i + Math.floor(cyc) * 1.7) * TAU, d = w * (0.6 + t * 2);
    ctx.beginPath();
    ctx.arc(x1 + Math.cos(a) * d, y1 + Math.sin(a) * d - Math.sin(t * Math.PI) * w * 0.8, w * 0.12 * (1 - t * 0.6), 0, TAU);
    ctx.fillStyle = col(tone(color, 0.35), 0.85 * (1 - t));
    ctx.fill();
  }
  ctx.restore();
}

// ---------- vapour over a bay (no state: a loop of puffs driven by time) ----------
function vapour(ctx, dark, x, y, r, time, strength, n, speed, alpha) {
  if (strength <= 0.01) return;
  ctx.save();
  n = Math.ceil(n * quality);
  for (let i = 0; i < n; i++) {
    const cyc = time * speed * (0.8 + rand(i) * 0.4) + i / n, k = Math.floor(cyc), t = cyc - k, id = i * 7.3 + k * 2.9;
    const px = x + (rand(id) - 0.5) * r * 1.3 + Math.sin(time * 0.9 + i * 2) * r * 0.12 + t * r * 0.2;
    const py = y + (rand(id + 1) - 0.4) * r * 0.9 - t * r * 1.15;
    const size = r * (0.7 + t * 1.3);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rand(id + 2) * TAU + t * 0.6);
    stamp(ctx, puff(dark), 0, 0, size, size, clamp(Math.sin(t * Math.PI) * alpha * strength));
    ctx.restore();
  }
  ctx.restore();
}
export const drawSteam = (ctx, x, y, r, time, strength = 1) => vapour(ctx, false, x, y, r, time, strength, 8, 0.38, 0.6);
export const drawSmoke = (ctx, x, y, r, time, strength = 1) => vapour(ctx, true, x, y, r, time, strength, 10, 0.45, 0.9);

// ---------- one-shot particles ----------
const CAP = 220;

export function createFx() {
  const list = [];
  const R = (a, b) => a + Math.random() * (b - a);
  const add = (p) => {
    if (list.length >= CAP) list.shift();
    list.push({ t: 0, rot: R(0, TAU), ...p });
  };
  const cloud = (kind, x, y, strength) => {
    for (let i = 0; i < Math.ceil((1 + strength * 3) * quality); i++) {
      add({ kind, x: x + R(-14, 14), y: y + R(-10, 10), vx: R(-6, 12), vy: R(-46, -22), life: R(1, 1.9), size: R(34, 60) * (0.7 + strength * 0.5), a: kind === 'smoke' ? 0.75 : 0.5 });
    }
  };
  return {
    steam: (x, y, strength = 1) => cloud('steam', x, y, strength),
    smoke: (x, y, strength = 1) => cloud('smoke', x, y, strength),
    spark(x, y) {
      for (let i = 0; i < 14 * quality; i++) {
        const a = R(0, TAU), v = R(60, 230);
        add({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: R(0.25, 0.7), size: R(1, 2.4) });
      }
    },
    splash(x, y, color = [214, 150, 50]) {
      for (let i = 0; i < 12 * quality; i++) {
        const a = R(0, TAU), v = R(40, 150);
        add({ kind: 'drop', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: R(0.3, 0.55), size: R(1.6, 4.6), c: col(color, 0.95), hi: col(tone(color, 0.7), 0.9) });
      }
    },
    update(dt) {
      let n = 0;
      for (const p of list) {
        p.t += dt;
        if (p.t >= p.life) continue;
        const drag = Math.exp(-dt * (p.kind === 'steam' || p.kind === 'smoke' ? 0.6 : 3.2));
        p.vx *= drag;
        p.vy *= drag;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        list[n++] = p;
      }
      list.length = n;
    },
    draw(ctx) {
      ctx.save();
      for (const p of list) {
        const t = p.t / p.life;
        if (p.kind === 'steam' || p.kind === 'smoke') {
          const size = p.size * (0.6 + t * 1.5);
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot + t * 0.5);
          stamp(ctx, puff(p.kind === 'smoke'), 0, 0, size, size, Math.sin(Math.min(1, t * 1.15 + 0.1) * Math.PI) * p.a);
          ctx.restore();
        } else if (p.kind === 'spark') {
          const g = p.size * 7 * (1 - t * 0.5);
          ctx.globalCompositeOperation = 'lighter';
          stamp(ctx, ember(), p.x, p.y, g, g, 1 - t);
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = 1 - t * t;
          ctx.strokeStyle = '#ffd070';
          ctx.lineWidth = p.size * (1 - t * 0.6);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045);
          ctx.stroke();
        } else {
          // Drops hop toward the camera: biggest in mid flight
          const r = p.size * (0.7 + Math.sin(t * Math.PI) * 0.6);
          ctx.globalAlpha = 1 - t * t;
          ctx.fillStyle = p.c;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, TAU);
          ctx.fill();
          ctx.fillStyle = p.hi;
          ctx.beginPath();
          ctx.arc(p.x - r * 0.3, p.y - r * 0.35, r * 0.3, 0, TAU);
          ctx.fill();
        }
      }
      ctx.restore();
    },
    clear() {
      list.length = 0;
    },
    get count() {
      return list.length;
    },
  };
}
