// Paint toolkit: every painter in js/art/painters/ is built from these helpers.
// Rules of the look (the "art bible"):
//  - Top-down view. One light from the top-left. Shadows fall down-right.
//  - No outlines, no flat fills: every surface gets a gradient, texture or speckle.
//  - Colours are [r,g,b] arrays. Painters draw centred on (0,0) inside a box of side s.
//  - Never use ctx.filter (Safari). Blur = shadowBlur or radial gradients.

export const TAU = Math.PI * 2;

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

// Seeded random: same seed, same picture.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

// ---- colour ----
export const col = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// k < 0 darkens, k > 0 lightens.
export const tone = (c, k) => (k < 0 ? mix(c, [0, 0, 0], -k) : mix(c, [255, 255, 255], k));
export const vary = (c, rnd, amt = 0.08) => tone(c, (rnd() - 0.5) * 2 * amt);
export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const lerp = (a, b, t) => a + (b - a) * t;

// Doneness colour: d 0 raw, 1 perfect, 2 burnt.
export function cooked(raw, perfect, burnt, d) {
  return d <= 1 ? mix(raw, perfect, clamp(d)) : mix(perfect, burnt, clamp(d - 1));
}

// ---- shapes ----
// Closed organic outline around (cx,cy). wobble 0 = ellipse.
export function blobPath(ctx, cx, cy, rx, ry, rnd, wobble = 0.15, n = 12, rot = 0) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * TAU;
    const k = 1 + (rnd() - 0.5) * 2 * wobble;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % n];
    const mx = (p[0] + q[0]) / 2;
    const my = (p[1] + q[1]) / 2;
    if (i === 0) ctx.moveTo((pts[n - 1][0] + p[0]) / 2, (pts[n - 1][1] + p[1]) / 2);
    ctx.quadraticCurveTo(p[0], p[1], mx, my);
  }
  ctx.closePath();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function ellipse(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, TAU);
}

// ---- light ----
// Soft white glint. Use small ones on wet or oily food, long ones on glass and steel.
export function gloss(ctx, x, y, rx, ry, rot = -0.6, a = 0.6) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(255,255,255,${a})`);
  g.addColorStop(0.5, `rgba(255,255,255,${a * 0.35})`);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, TAU);
  ctx.fill();
  ctx.restore();
}

// Soft dark smudge, for contact shadows and depth under piled food.
export function shade(ctx, x, y, rx, ry, a = 0.35, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(0,0,0,${a})`);
  g.addColorStop(0.6, `rgba(0,0,0,${a * 0.45})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, TAU);
  ctx.fill();
  ctx.restore();
}

// Makes whatever is already drawn on this layer look domed: lit top-left, dark bottom-right.
// Only touches existing pixels (source-atop), so call it on a layer (see layer()).
export function dome(ctx, cx, cy, r, light = 0.28, dark = 0.32) {
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  let g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.05, cx, cy, r * 1.05);
  g.addColorStop(0, `rgba(255,255,255,${light})`);
  g.addColorStop(0.45, 'rgba(255,255,255,0)');
  g.addColorStop(0.75, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${dark})`);
  ctx.fillStyle = g;
  ctx.fillRect(cx - r * 1.2, cy - r * 1.2, r * 2.4, r * 2.4);
  g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  g.addColorStop(0.5, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${dark * 0.6})`);
  ctx.fillStyle = g;
  ctx.fillRect(cx - r * 1.2, cy - r * 1.2, r * 2.4, r * 2.4);
  ctx.restore();
}

// Draw onto a private layer, then stamp it with one clean drop shadow.
// draw(g) gets a context with (0,0) at the layer centre. Layer side = s * pad.
// shadow: { blur, dx, dy, a } in units of s (e.g. blur 0.04). Pass null for no shadow.
export function layer(ctx, s, draw, shadow = { blur: 0.05, dx: 0.02, dy: 0.03, a: 0.45 }, pad = 1.4) {
  const side = Math.ceil(s * pad);
  // Match the target's pixel density (retina canvases are scaled 2x), or the art comes out soft.
  const m = ctx.getTransform();
  const k = Math.min(3, Math.max(1, Math.hypot(m.a, m.b)));
  const c = makeCanvas(side * k, side * k);
  const g = c.getContext('2d');
  g.scale(k, k);
  g.translate(side / 2, side / 2);
  draw(g);
  ctx.save();
  if (shadow) {
    // Shadow offsets ignore the canvas transform, so scale them by hand.
    ctx.shadowColor = `rgba(0,0,0,${shadow.a})`;
    ctx.shadowBlur = s * shadow.blur * k;
    ctx.shadowOffsetX = s * shadow.dx * k;
    ctx.shadowOffsetY = s * shadow.dy * k;
  }
  ctx.drawImage(c, -side / 2, -side / 2, side, side);
  ctx.restore();
  c.width = 0; // Safari frees the memory now, not at some later garbage collection
}

// Calls fn(x, y, rot, i, edge) n times inside an ellipse. edge is 1 at the rim, 0 at the centre.
// Draw order runs rim to centre, so the middle of a pile sits on top.
export function scatter(n, rnd, rx, ry, fn, power = 0.5) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = rnd() * TAU;
    const r = Math.pow(rnd(), power);
    pts.push([Math.cos(a) * r * rx, Math.sin(a) * r * ry, rnd() * TAU, r]);
  }
  pts.sort((p, q) => q[3] - p[3]);
  pts.forEach((p, i) => fn(p[0], p[1], p[2], i, p[3]));
}

// ---- texture ----
const texCache = new Map();
// Tileable grey value-noise canvas. sx/sy = feature size in px (make one much bigger for streaks or grain).
export function noiseTex(size, seed, sx, sy, contrast = 1) {
  const key = `${size}|${seed}|${sx}|${sy}|${contrast}`;
  if (texCache.has(key)) return texCache.get(key);
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  const gw = Math.max(2, Math.round(size / sx));
  const gh = Math.max(2, Math.round(size / sy));
  const rnd = rng(seed);
  const lattice = new Float32Array(gw * gh);
  for (let i = 0; i < lattice.length; i++) lattice[i] = rnd();
  const smooth = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < size; y++) {
    const fy = (y / size) * gh;
    const y0 = Math.floor(fy) % gh;
    const y1 = (y0 + 1) % gh;
    const ty = smooth(fy - Math.floor(fy));
    for (let x = 0; x < size; x++) {
      const fx = (x / size) * gw;
      const x0 = Math.floor(fx) % gw;
      const x1 = (x0 + 1) % gw;
      const tx = smooth(fx - Math.floor(fx));
      const a = lattice[y0 * gw + x0] + (lattice[y0 * gw + x1] - lattice[y0 * gw + x0]) * tx;
      const b = lattice[y1 * gw + x0] + (lattice[y1 * gw + x1] - lattice[y1 * gw + x0]) * tx;
      const v = clamp(0.5 + (a + (b - a) * ty - 0.5) * contrast);
      const o = (y * size + x) * 4;
      // Mid grey = no change when blended with 'overlay' or 'soft-light'.
      img.data[o] = img.data[o + 1] = img.data[o + 2] = v * 255;
      img.data[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  texCache.set(key, c);
  return c;
}

// Lay a noise texture over the current clip/area. blend: 'overlay' | 'soft-light' | 'multiply'.
export function texture(ctx, x, y, w, h, tex, alpha = 0.5, blend = 'overlay') {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = blend;
  ctx.fillStyle = ctx.createPattern(tex, 'repeat');
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

// A curved strand (noodle, onion sliver, sprout). Dark underside, body, thin highlight.
export function strand(ctx, x0, y0, x1, y1, bend, w, c, hi = 0.35) {
  const mx = (x0 + x1) / 2 - (y1 - y0) * bend;
  const my = (y0 + y1) / 2 + (x1 - x0) * bend;
  ctx.lineCap = 'round';
  ctx.strokeStyle = col(tone(c, -0.55), 0.55);
  ctx.lineWidth = w * 1.25;
  ctx.beginPath();
  ctx.moveTo(x0 + w * 0.2, y0 + w * 0.3);
  ctx.quadraticCurveTo(mx + w * 0.2, my + w * 0.3, x1 + w * 0.2, y1 + w * 0.3);
  ctx.stroke();
  ctx.strokeStyle = col(c);
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(mx, my, x1, y1);
  ctx.stroke();
  if (hi > 0) {
    ctx.strokeStyle = `rgba(255,255,255,${hi})`;
    ctx.lineWidth = w * 0.28;
    ctx.beginPath();
    ctx.moveTo(x0 - w * 0.18, y0 - w * 0.22);
    ctx.quadraticCurveTo(mx - w * 0.18, my - w * 0.22, x1 - w * 0.18, y1 - w * 0.22);
    ctx.stroke();
  }
}

// A long wavy strand (cooked noodle, kuey teow ribbon, kangkung stem). wig = how curly (0.1 gentle, 0.35 tangled).
export function curl(ctx, x, y, rot, len, w, c, rnd, hi = 0.3, wig = 0.25) {
  const n = 5;
  const pts = [];
  const cx = Math.cos(rot), cy = Math.sin(rot);
  for (let i = 0; i <= n; i++) {
    const t = i / n - 0.5;
    const off = (rnd() - 0.5) * 2 * len * wig;
    pts.push([x + cx * len * t - cy * off, y + cy * len * t + cx * off]);
  }
  const trace = (dx, dy) => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0] + dx, pts[0][1] + dy);
    for (let i = 1; i < n; i++) {
      ctx.quadraticCurveTo(pts[i][0] + dx, pts[i][1] + dy, (pts[i][0] + pts[i + 1][0]) / 2 + dx, (pts[i][1] + pts[i + 1][1]) / 2 + dy);
    }
    ctx.lineTo(pts[n][0] + dx, pts[n][1] + dy);
  };
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = col(tone(c, -0.6), 0.6);
  ctx.lineWidth = w * 1.3;
  trace(w * 0.22, w * 0.32);
  ctx.stroke();
  ctx.strokeStyle = col(c);
  ctx.lineWidth = w;
  trace(0, 0);
  ctx.stroke();
  if (hi > 0) {
    ctx.strokeStyle = `rgba(255,255,255,${hi})`;
    ctx.lineWidth = w * 0.25;
    trace(-w * 0.2, -w * 0.24);
    ctx.stroke();
  }
}

// ---- gradients and edges (used by the cookware painters) ----
const ramp = (g, stops) => {
  for (const [t, c] of stops) g.addColorStop(t, c);
  return g;
};
export const lin = (ctx, x0, y0, x1, y1, ...stops) => ramp(ctx.createLinearGradient(x0, y0, x1, y1), stops);
export const rad = (ctx, x0, y0, r0, x1, y1, r1, ...stops) => ramp(ctx.createRadialGradient(x0, y0, r0, x1, y1, r1), stops);

// Stroke the current path as a soft edge lit from the top-left. k = half-size of the shape.
// sunk: the edge steps down, so the top-left is in shadow and the bottom-right catches the light.
export function bevel(ctx, w, k, light = 0.6, dark = 0.4, sunk = false) {
  const L = (a) => `rgba(255,255,255,${a})`, D = (a) => `rgba(0,0,0,${a})`;
  const d = k * 0.72;
  ctx.lineWidth = w;
  ctx.strokeStyle = sunk
    ? lin(ctx, -d, -d, d, d, [0, D(dark)], [0.45, D(0)], [0.55, L(0)], [1, L(light)])
    : lin(ctx, -d, -d, d, d, [0, L(light)], [0.45, L(0)], [0.55, D(0)], [1, D(dark)]);
  ctx.stroke();
}

export function ring(ctx, r, w, light, dark, sunk) {
  ellipse(ctx, 0, 0, r, r);
  bevel(ctx, w, r, light, dark, sunk);
}

// Turned-metal sheen: bright and dark wedges around the centre. Skipped where conic gradients are missing.
export function spin(ctx, r, a = 0.3) {
  if (!ctx.createConicGradient) return;
  const g = ctx.createConicGradient(0, 0, 0);
  [[0, -0.4], [0.12, 0.6], [0.24, -0.5], [0.36, 0.1], [0.48, -0.45], [0.625, 1], [0.76, -0.5], [0.87, 0.2], [1, -0.4]].forEach(([t, k]) => {
    g.addColorStop(t, k > 0 ? `rgba(255,255,255,${a * k})` : `rgba(0,0,0,${-a * k})`);
  });
  ctx.fillStyle = g;
  ellipse(ctx, 0, 0, r, r);
  ctx.fill();
}

// Paper folds: each crease is a thin fan, dark on one side and light on the other. Clip first.
export function creases(ctx, w, h, n, rnd, a = 0.1) {
  for (let i = 0; i < n; i++) {
    const x = (rnd() - 0.5) * w, y = (rnd() - 0.5) * h, rot = rnd() * TAU;
    const len = Math.min(w, h) * (0.2 + rnd() * 0.5), wid = len * (0.12 + rnd() * 0.25);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    for (const sd of [-1, 1]) {
      ctx.fillStyle = lin(ctx, 0, 0, 0, sd * wid, [0, sd > 0 ? `rgba(40,30,20,${a})` : `rgba(255,255,255,${a * 2.4})`], [1, sd > 0 ? 'rgba(40,30,20,0)' : 'rgba(255,255,255,0)']);
      ctx.beginPath();
      ctx.moveTo(-len / 2, 0);
      ctx.lineTo(len / 2, 0);
      ctx.lineTo(len * (rnd() - 0.5) * 0.6, sd * wid);
      ctx.fill();
    }
    ctx.restore();
  }
}
