// Food for lontong, bubur kacang, ayam percik, laksam and tau fu fah: trays, wells and cooked results.
// Shapes never depend on o.d or o.amount: those only change colours and scale.
import { register } from '../registry.js';
import { TAU, rng, col, mix, tone, vary, clamp, lerp, cooked, blobPath, roundRect, ellipse, gloss, shade, dome, layer, scatter, noiseTex, texture, strand, lin, rad, bevel } from '../paint.js';

const SOFT = { blur: 0.035, dx: 0.012, dy: 0.018, a: 0.42 };
const FLAT = { blur: 0.025, dx: 0.008, dy: 0.012, a: 0.35 };
const TRAY = { group: 'tray' };
const STEPS = { group: 'cooked', steps: [{ amount: 0.2 }, { amount: 0.6 }, { amount: 1 }] };

// ---------- helpers ----------
const fill = (g, c, a = 1) => {
  g.fillStyle = Array.isArray(c) ? col(c, a) : c;
  g.fill();
};
const dot = (g, x, y, rx, ry, rot, c, a = 1) => {
  ellipse(g, x, y, rx, ry, rot);
  fill(g, c, a);
};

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

// One piece in a heap, d = its longest side. draw() works in the piece's own turned frame; the light is added after, unturned.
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

// Soft-edged coloured patch.
function soft(g, x, y, rx, ry, c, a, rot = 0) {
  if (a <= 0) return;
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(1, ry / rx);
  ellipse(g, 0, 0, rx, rx);
  fill(g, rad(g, 0, 0, 0, 0, 0, rx, [0, col(c, a)], [0.55, col(c, a * 0.65)], [1, col(c, 0)]));
  g.restore();
}

// Sauce pool: thin rim, thick body, raised lit edge. inside() draws clipped to the body.
function pool(g, R, seed, { rim, light, mid, deep }, inside, wob = 0.045) {
  blobPath(g, 0, 0, R, R * 0.95, rng(seed), wob, 15);
  fill(g, rim);
  const body = () => blobPath(g, 0, 0, R * 0.95, R * 0.9, rng(seed), wob, 15);
  body();
  fill(g, rad(g, -R * 0.3, -R * 0.35, R * 0.05, 0, 0, R, [0, light], [0.6, mid], [1, deep]));
  g.save();
  g.clip();
  texture(g, -R, -R, R * 2, R * 2, noiseTex(256, 71, 46, 34, 1.4), 0.3, 'soft-light');
  inside();
  g.restore();
  body();
  bevel(g, R * 0.045, R, 0.38, 0.28);
}

function oilDrop(g, x, y, r, c, a = 0.6) {
  dot(g, x, y, r, r * 0.85, 0.3, c, a);
  g.lineWidth = Math.max(0.4, r * 0.14);
  g.strokeStyle = col(tone(c, -0.45), 0.35);
  g.stroke();
  gloss(g, x - r * 0.35, y - r * 0.35, r * 0.45, r * 0.25, -0.6, 0.8);
}

// Slow streaks where coconut cream has not quite mixed in.
function swirls(g, R, rnd, n, w, pale, dark) {
  g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const a = rnd() * TAU, r = R * (0.2 + rnd() * 0.65);
    g.lineWidth = w * (0.5 + rnd());
    g.strokeStyle = i % 3 ? pale : dark;
    g.beginPath();
    g.ellipse((rnd() - 0.5) * R * 0.3, (rnd() - 0.5) * R * 0.3, r, r * 0.85, rnd(), a, a + 1 + rnd() * 1.8);
    g.stroke();
  }
}

// Length of long bean lying flat, cut across at both ends.
function bean(g, x, y, rot, len, w, c, rnd) {
  piece(g, x, y, len * 1.1, rot, (p) => {
    const h = len / 2, b = (rnd() - 0.5) * len * 0.16;
    const body = (k, dy, style) => {
      p.lineCap = 'butt';
      p.lineWidth = w * k;
      p.strokeStyle = style;
      p.beginPath();
      p.moveTo(-h, dy);
      p.quadraticCurveTo(0, b + dy, h, dy);
      p.stroke();
    };
    const up = Math.cos(rot) >= 0 ? -1 : 1;
    body(1, 0, col(tone(c, -0.32)));
    body(0.76, up * w * 0.08, col(c));
    body(0.4, up * w * 0.17, col(tone(c, 0.2)));
    body(0.1, up * w * 0.24, 'rgba(255,255,255,0.55)');
    // Seeds push the pod out in soft bumps
    for (let i = 0; i < 4; i++) soft(p, (i / 3 - 0.5) * len * 0.72, b * 0.4, len * 0.07, w * 0.32, tone(c, 0.35), 0.35);
    dot(p, h, 0, w * 0.2, w * 0.5, 0, tone(c, 0.2));
    dot(p, h, 0, w * 0.13, w * 0.33, 0, [222, 234, 176]);
    dot(p, h, 0, w * 0.07, w * 0.14, 0, [150, 176, 92]);
  }, 0.1, 0.2, 0.5);
}

// ---------- lontong ----------
// Sayur lodeh: turmeric coconut gravy with cabbage, long beans, carrot and fried tofu.
register('kuah_lodeh', (ctx, s, o) => {
  const { rnd } = o;
  hd(ctx, s, (g) => {
    const k = lerp(0.62, 1, o.amount), R = s * 0.42;
    g.scale(k, k);
    pool(g, R, 61, { rim: 'rgba(238,190,74,0.85)', light: '#f9e39a', mid: '#efcd6c', deep: '#cf9c38' }, () => {
      swirls(g, R, rnd, 12, s * 0.022, 'rgba(255,246,206,0.3)', 'rgba(196,136,30,0.16)');
      scatter(260, rnd, R, R * 0.95, (x, y, rot) => {
        const v = rnd();
        dot(g, x, y, s * (0.002 + v * 0.003), s * 0.002, rot, v > 0.6 ? [176, 104, 14] : [255, 244, 190], 0.5);
      });
      // Vegetables in a ring first: the rice cakes cover the middle
      const ring = (n, a0, r0, fn) => {
        for (let i = 0; i < n; i++) {
          const a = a0 + (i / n) * TAU + (rnd() - 0.5) * 0.4, r = R * (r0 + (rnd() - 0.5) * 0.14);
          fn(Math.cos(a) * r, Math.sin(a) * r * 0.94, rnd() * TAU, i);
        }
      };
      const cabbage = (x, y, rot) => {
        const d = s * (0.13 + rnd() * 0.04), c = vary(mix([236, 238, 190], [186, 208, 120], rnd()), rnd, 0.05);
        piece(g, x, y, d, rot, (p) => {
          blobPath(p, 0, 0, d * 0.48, d * 0.36, rnd, 0.24, 9);
          fill(p, lin(p, -d * 0.4, -d * 0.3, d * 0.4, d * 0.3, [0, col(tone(c, 0.25))], [0.5, col(c)], [1, col(tone(c, -0.16))]));
          p.save();
          p.clip();
          // Pale rib with veins running off it, then soft wilted folds
          p.lineCap = 'round';
          for (const [w, st] of [[0.13, 'rgba(120,140,60,0.25)'], [0.085, 'rgba(252,250,226,0.9)']]) {
            p.lineWidth = d * w;
            p.strokeStyle = st;
            p.beginPath();
            p.moveTo(-d * 0.5, d * 0.05);
            p.quadraticCurveTo(0, -d * 0.08, d * 0.5, 0);
            p.stroke();
          }
          for (let i = 0; i < 6; i++) {
            const vx = (i / 6 - 0.45) * d;
            p.lineWidth = d * 0.018;
            p.strokeStyle = 'rgba(252,252,226,0.75)';
            p.beginPath();
            p.moveTo(vx, 0);
            p.quadraticCurveTo(vx + d * 0.1, (i % 2 ? 1 : -1) * d * 0.16, vx + d * 0.22, (i % 2 ? 1 : -1) * d * 0.36);
            p.stroke();
            soft(p, vx + d * 0.1, (i % 2 ? 1 : -1) * d * 0.22, d * 0.1, d * 0.035, [110, 130, 50], 0.4, i % 2 ? 0.7 : -0.7);
          }
          p.restore();
          gloss(p, -d * 0.12, -d * 0.12, d * 0.14, d * 0.05, -0.5, 0.7);
        }, 0.12, 0.22, 0.45);
      };
      const carrot = (x, y, rot) => piece(g, x, y, s * 0.095, rot, (p) => {
        const c = vary([236, 124, 32], rnd, 0.06), w = s * 0.082, h = s * 0.03;
        roundRect(p, -w / 2, -h / 2, w, h, h * 0.25);
        fill(p, lin(p, 0, -h / 2, 0, h / 2, [0, col(tone(c, 0.25))], [1, col(tone(c, -0.12))]));
        gloss(p, -w * 0.15, -h * 0.2, w * 0.25, h * 0.14, 0, 0.7);
      }, 0.12, 0.25);
      const tofu = (x, y, rot) => piece(g, x, y, s * 0.13, rot, (p) => {
        const w = s * 0.1, c = vary([214, 150, 62], rnd, 0.06);
        roundRect(p, -w / 2, -w * 0.42, w, w * 0.84, w * 0.12);
        fill(p, col(tone(c, -0.12)));
        p.save();
        p.clip();
        texture(p, -w, -w, w * 2, w * 2, noiseTex(256, 77, 12, 12, 1.8), 0.5, 'soft-light');
        roundRect(p, -w * 0.42, -w * 0.3, w * 0.84, w * 0.62, w * 0.1);
        fill(p, [250, 238, 204]);
        scatter(26, rnd, w * 0.38, w * 0.27, (a, b, q) => dot(p, a, b, w * (0.012 + rnd() * 0.02), w * 0.014, q, [196, 164, 104], 0.55));
        p.restore();
      }, 0.15, 0.3);
      ring(9, 0.2, 0.66, cabbage);
      ring(5, 0.9, 0.3, cabbage);
      ring(6, 0.5, 0.74, (x, y, rot) => tofu(x, y, rot));
      ring(12, 0.1, 0.72, (x, y, rot) => bean(g, x, y, rot, s * (0.11 + rnd() * 0.03), s * 0.026, vary([92, 142, 44], rnd, 0.1), rnd));
      ring(6, 0.4, 0.34, (x, y, rot) => bean(g, x, y, rot, s * 0.12, s * 0.026, vary([92, 142, 44], rnd, 0.1), rnd));
      ring(9, 0.35, 0.62, carrot);
      // Gravy runs back over the vegetables, so they sit in it and not on it
      scatter(34, rnd, R * 0.9, R * 0.86, (x, y, rot) => soft(g, x, y, s * (0.03 + rnd() * 0.035), s * (0.014 + rnd() * 0.014), [244, 212, 118], 0.72, rot), 0.4);
      scatter(34, rnd, R * 0.94, R * 0.9, (x, y) => oilDrop(g, x, y, s * (0.004 + rnd() * rnd() * 0.014), [238, 160, 20], 0.5), 0.35);
      // Red chilli, sliced on the slant
      ring(7, 0.7, 0.62, (x, y, rot) => {
        dot(g, x + s * 0.003, y + s * 0.005, s * 0.019, s * 0.011, rot, [70, 30, 0], 0.4);
        dot(g, x, y, s * 0.018, s * 0.0105, rot, [204, 34, 20]);
        dot(g, x, y, s * 0.011, s * 0.0055, rot, [246, 206, 130]);
      });
    });
    dome(g, 0, 0, R, 0.08, 0.14);
    gloss(g, -R * 0.42, -R * 0.55, R * 0.26, R * 0.06, -0.65, 0.6);
  }, FLAT);
}, STEPS);

// ---------- bubur kacang ----------
// Coconut milk drawn out by the spoon: arms that thin as they wind outwards, with beans breaking through.
function cream(g, R, rnd) {
  for (const [a0, turn, r1] of [[0.4, 3.6, 0.84], [2.5, 3.2, 0.76], [4.5, 3.8, 0.86]]) {
    for (let i = 0; i < 90; i++) {
      const t = i / 89, a = a0 + t * turn, q = R * lerp(0.12, r1, t), w = R * lerp(0.13, 0.02, t ** 0.8) * (0.8 + rnd() * 0.4);
      soft(g, Math.cos(a) * q, Math.sin(a) * q * 0.94, w * 1.5, w, [252, 246, 230], lerp(0.75, 0.35, t), a + 1.57);
    }
  }
  scatter(60, rnd, R * 0.7, R * 0.66, (x, y, rot) => {
    const r = R * 0.034;
    dot(g, x, y, r, r * 0.72, rot, vary([128, 124, 60], rnd, 0.15), 0.8);
    gloss(g, x - r * 0.3, y - r * 0.35, r * 0.4, r * 0.2, -0.6, 0.6);
  });
}

// Burst mung beans in thick porridge. sweet 0..1 = palm sugar stirred in.
function mung(ctx, s, o, sweet) {
  const { rnd } = o;
  hd(ctx, s, (g) => {
    const k = lerp(0.62, 1, o.amount), R = s * 0.42;
    const c = (a, b) => mix(a, b, sweet), css = (a, b) => col(c(a, b));
    g.scale(k, k);
    pool(g, R, 83, { rim: col(c([128, 118, 58], [116, 74, 30]), 0.9), light: css([172, 164, 92], [192, 156, 98]), mid: css([138, 130, 62], [162, 126, 72]), deep: css([96, 88, 36], [112, 80, 40]) }, () => {
      const hull = c([104, 118, 44], [106, 108, 44]), flesh = c([214, 204, 128], [218, 192, 124]), skin = c([128, 126, 60], [158, 122, 70]);
      for (let pass = 0; pass < 3; pass++) {
        scatter(190, rnd, R * 0.97, R * 0.92, (x, y, rot, i) => {
          const r = s * (0.0145 + rnd() * 0.004), h = vary(tone(hull, -0.12 + pass * 0.1), rnd, 0.16);
          dot(g, x + r * 0.3, y + r * 0.45, r * 1.05, r * 0.78, rot, tone(skin, -0.75), 0.5);
          if ((i + pass) % 5 < 2) {
            // Split open: soft yellow inside with the green skin curling off one side
            dot(g, x, y, r * 1.12, r * 0.86, rot, vary(flesh, rnd, 0.1));
            dot(g, x + Math.cos(rot) * r * 0.15, y + Math.sin(rot) * r * 0.15, r * 0.5, r * 0.14, rot, tone(flesh, -0.35), 0.7);
            dot(g, x + Math.cos(rot + 1.57) * r * 0.55, y + Math.sin(rot + 1.57) * r * 0.55, r * 0.9, r * 0.3, rot, h, 0.95);
          } else {
            ellipse(g, x, y, r, r * 0.74, rot);
            fill(g, rad(g, x - r * 0.35, y - r * 0.4, 0, x, y, r * 1.1, [0, col(tone(h, 0.32))], [0.5, col(h)], [1, col(tone(h, -0.35))]));
            // The pale eye of the bean
            if (i % 3 === 0) dot(g, x + Math.cos(rot) * r * 0.1, y + Math.sin(rot) * r * 0.1, r * 0.3, r * 0.08, rot, [236, 232, 196], 0.7);
          }
          gloss(g, x - r * 0.35, y - r * 0.35, r * 0.4, r * 0.2, -0.6, 0.6);
        }, 0.5);
        // Thick liquid closes over most of them
        scatter(46, rnd, R, R * 0.95, (x, y, rot) => soft(g, x, y, s * (0.03 + rnd() * 0.05), s * (0.02 + rnd() * 0.02), skin, 0.62 - pass * 0.13, rot));
      }
      if (sweet) cream(g, R, rnd);
    });
    dome(g, 0, 0, R, 0.1, 0.2);
    gloss(g, -R * 0.42, -R * 0.5, R * 0.3, R * 0.07, -0.65, 0.5);
    for (let i = 0; i < 12; i++) gloss(g, (rnd() - 0.6) * R * 1.3, (rnd() - 0.6) * R * 1.3, s * (0.012 + rnd() * 0.016), s * 0.007, -0.6, 0.6);
  }, FLAT);
}
register('kacang_hijau', (ctx, s, o) => mung(ctx, s, o, 0), STEPS);
register('bubur_kacang', (ctx, s, o) => mung(ctx, s, o, 1), { group: 'cooked' });

// ---------- ayam percik ----------
register('kuah_percik', (ctx, s, o) => {
  const { rnd } = o;
  hd(ctx, s, (g) => {
    const k = lerp(0.62, 1, o.amount), R = s * 0.4;
    g.scale(k, k);
    pool(g, R, 97, { rim: 'rgba(206,74,10,0.9)', light: '#f4a856', mid: '#e68134', deep: '#c65a18' }, () => {
      swirls(g, R, rnd, 16, s * 0.026, 'rgba(255,206,140,0.26)', 'rgba(140,36,4,0.18)');
      // Ground chilli, shallot and lemongrass thicken it
      scatter(460, rnd, R, R * 0.95, (x, y, rot) => {
        const v = rnd(), r = s * (0.004 + v * 0.007);
        dot(g, x + r * 0.3, y + r * 0.4, r, r * 0.65, rot, [110, 34, 4], 0.3);
        dot(g, x, y, r, r * 0.62, rot, v > 0.86 ? [196, 34, 14] : vary([236, 146, 70], rnd, 0.16), 0.75);
      });
      scatter(26, rnd, R * 0.9, R * 0.85, (x, y, rot) => dot(g, x, y, s * 0.006, s * 0.0045, rot, [250, 224, 160], 0.85));
      scatter(46, rnd, R * 0.95, R * 0.9, (x, y) => oilDrop(g, x, y, s * (0.004 + rnd() * rnd() * 0.018), [206, 54, 6], 0.55), 0.35);
    }, 0.075);
    dome(g, 0, 0, R, 0.08, 0.14);
    gloss(g, -R * 0.38, -R * 0.48, R * 0.28, R * 0.08, -0.65, 0.65);
    for (let i = 0; i < 9; i++) gloss(g, (rnd() - 0.6) * R * 1.2, (rnd() - 0.6) * R * 1.2, s * 0.022, s * 0.01, -0.6, 0.6);
  }, { blur: 0.015, dx: 0.005, dy: 0.008, a: 0.35 });
}, STEPS);

// A whole leg clamped in split bamboo, grilled over charcoal and glazed with percik sauce.
register('ayam_percik', (ctx, s, o) => {
  const { d, rnd } = o;
  const glaze = cooked([242, 204, 172], [216, 100, 24], [44, 25, 16], d);
  const char = cooked([190, 110, 70], [42, 18, 9], [8, 6, 5], d);
  const curd = cooked([248, 220, 194], [240, 150, 62], [66, 38, 22], d);
  const wood = cooked([224, 200, 146], [196, 156, 94], [62, 42, 28], d);
  const wet = d <= 1 ? 0.5 + 0.5 * d : clamp(1 - (d - 1) * 1.4), on = clamp(d * 1.2 - 0.15);
  const leg = (g) => {
    const p = (...v) => v.map((n) => n * s);
    g.beginPath();
    g.moveTo(...p(-0.36, -0.06));
    g.bezierCurveTo(...p(-0.35, -0.2, -0.22, -0.245, -0.1, -0.22));
    g.bezierCurveTo(...p(-0.02, -0.205, 0.03, -0.175, 0.07, -0.13));
    g.bezierCurveTo(...p(0.15, -0.085, 0.24, -0.075, 0.33, -0.045));
    g.quadraticCurveTo(...p(0.362, 0, 0.325, 0.045));
    g.bezierCurveTo(...p(0.2, 0.08, 0.13, 0.14, 0.02, 0.18));
    g.bezierCurveTo(...p(-0.1, 0.235, -0.25, 0.225, -0.32, 0.14));
    g.quadraticCurveTo(...p(-0.375, 0.05, -0.36, -0.06));
    g.closePath();
  };
  hd(ctx, s, (g) => {
    g.rotate(-0.42);
    const stick = (y, x0, x1) => {
      strand(g, x0 * s, y * s, x1 * s, (y + 0.012) * s, 0, s * 0.026, wood, 0.4);
      for (let i = 0; i < 5; i++) strand(g, (x0 + 0.02) * s, (y + (rnd() - 0.5) * 0.016) * s, (x1 - 0.02) * s, (y + 0.012 + (rnd() - 0.5) * 0.016) * s, 0, s * 0.0025, tone(wood, -0.35), 0);
    };
    stick(-0.015, -0.46, 0.3);
    stick(0.045, -0.445, 0.3);
    // Knuckle of the drumstick
    const bone = cooked([246, 226, 208], [214, 178, 128], [64, 46, 34], d);
    g.lineCap = 'round';
    g.lineWidth = s * 0.045;
    g.strokeStyle = col(tone(bone, -0.15));
    g.beginPath();
    g.moveTo(s * 0.3, 0);
    g.lineTo(s * 0.395, s * 0.004);
    g.stroke();
    dot(g, s * 0.405, -s * 0.014, s * 0.027, s * 0.023, 0, tone(bone, 0.15));
    dot(g, s * 0.402, s * 0.02, s * 0.025, s * 0.02, 0, bone);

    leg(g);
    fill(g, rad(g, -s * 0.16, -s * 0.1, s * 0.02, -s * 0.03, 0, s * 0.42, [0, col(tone(glaze, 0.2))], [0.5, col(glaze)], [1, col(mix(tone(glaze, -0.45), char, 0.4))]));
    g.save();
    leg(g);
    g.clip();
    texture(g, -s / 2, -s / 2, s, s, noiseTex(256, 91, 30, 24, 2), 0.55, 'soft-light');
    // Skin browns unevenly under the sauce
    scatter(40, rnd, s * 0.36, s * 0.22, (x, y, rot, i) => soft(g, x, y, s * (0.03 + rnd() * 0.05), s * (0.02 + rnd() * 0.03), i % 3 ? tone(glaze, -0.4) : tone(glaze, 0.25), 0.4 * on, rot));
    // Pores, then coarse coconut and chilli paste baked on
    scatter(300, rnd, s * 0.38, s * 0.24, (x, y, rot) => {
      const r = s * (0.004 + rnd() * 0.01), v = rnd();
      dot(g, x + r * 0.4, y + r * 0.6, r, r * 0.7, rot, tone(glaze, -0.65), 0.35);
      dot(g, x, y, r, r * 0.66, rot, v > 0.88 ? cooked([240, 190, 160], [186, 26, 12], [30, 12, 8], d) : vary(mix(glaze, curd, v), rnd, 0.12), 0.75);
    });
    // Thick licks of sauce brushed along the leg
    for (let i = 0; i < 20; i++) {
      const x = (-0.28 + rnd() * 0.5) * s, y = (rnd() - 0.5) * s * (0.32 - Math.max(0, x / s) * 0.7), a = 0.1 + (rnd() - 0.5) * 0.8, len = s * (0.05 + rnd() * 0.08), w = s * (0.014 + rnd() * 0.014);
      soft(g, x + s * 0.004, y + s * 0.012, len * 1.05, w, tone(glaze, -0.6), 0.5 * on, a);
      soft(g, x, y, len, w, curd, 0.8 * on, a);
      soft(g, x - len * 0.2, y - w * 0.2, len * 0.5, w * 0.45, tone(curd, 0.25), 0.55 * on * wet, a);
    }
    // Char: bars from the rack, then the raised edges
    for (let i = 0; i < 5; i++) {
      const x = (-0.27 + i * 0.125) * s, w = s * (0.013 + rnd() * 0.006), q = 0.55 + rnd() * 0.45;
      for (let j = 0; j < 9; j++) soft(g, x + (j / 8 - 0.5) * s * 0.17, (j / 8 - 0.5) * s * 0.46, s * 0.04, w * (0.7 + rnd() * 0.7), char, clamp(on * q - rnd() * 0.4) * 0.85, 1.22);
    }
    const rim = [[-0.35, -0.02], [-0.34, -0.13], [-0.27, -0.2], [-0.17, -0.23], [-0.06, -0.21], [0.05, -0.15], [0.16, -0.09], [0.27, -0.06], [0.32, 0.03], [0.22, 0.075], [0.12, 0.13], [0.0, 0.18], [-0.11, 0.21], [-0.22, 0.21], [-0.31, 0.14], [-0.35, 0.06]];
    rim.forEach(([x, y]) => {
      const q = rnd(), r = s * (0.026 + q * 0.04);
      soft(g, x * s, y * s, r * 1.25, r, char, clamp(d * 1.15 - q * 0.45) * 0.95, rnd() * 3);
      for (let i = 0; i < 6; i++) dot(g, x * s * 0.95 + (rnd() - 0.5) * s * 0.07, y * s * 0.93 + (rnd() - 0.5) * s * 0.06, s * (0.003 + rnd() * 0.006), s * 0.0035, rnd() * 3, char, on * 0.8);
    });
    // Fold where the thigh meets the drumstick
    shade(g, s * 0.075, s * 0.01, s * 0.03, s * 0.17, 0.1 + 0.2 * on, 0.16);
    g.restore();
    // Volume in this turned frame: light from the top left of the picture
    g.save();
    leg(g);
    g.clip();
    gloss(g, -s * 0.17, -s * 0.1, s * 0.15, s * 0.055, 0.1, 0.42 * wet);
    gloss(g, s * 0.16, -s * 0.035, s * 0.1, s * 0.018, 0.2, 0.5 * wet);
    for (let i = 0; i < 14; i++) gloss(g, (-0.3 + rnd() * 0.5) * s, (-0.17 + rnd() * 0.2) * s, s * (0.01 + rnd() * 0.016), s * 0.007, 0.1, 0.75 * wet);
    g.restore();
    const k = clamp(d - 1);
    if (k) {
      g.save();
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = `rgba(12,8,6,${0.45 * k * k})`;
      g.fillRect(-s, -s, s * 2, s * 2);
      g.restore();
    }
    dome(g, 0, s * 0.02, s * 0.42, 0.06, 0.3);
  }, { blur: 0.04, dx: 0.015, dy: 0.022, a: 0.45 });
}, { group: 'cooked', cook: true });

// ---------- laksam ----------
const RICE = [246, 243, 232];

// Rolled rice-noodle sheets, whole.
register('laksam_gulung', (ctx, s, o) => {
  const { rnd } = o;
  hd(ctx, s, (g) => {
    const L = s * 0.66, W = s * 0.155;
    g.rotate(-0.3);
    [-1.5, -0.5, 0.5, 1.5].forEach((n, i) => {
      const len = L * (i === 0 || i === 3 ? 0.84 : 1), tilt = (rnd() - 0.5) * 0.06;
      piece(g, (rnd() - 0.5) * s * 0.03, n * W * 1.02, len * 1.12, tilt, (p) => {
        const c = vary(RICE, rnd, 0.015);
        roundRect(p, -len / 2, -W / 2, len, W, W * 0.34);
        fill(p, lin(p, 0, -W / 2, 0, W / 2, [0, '#e9e4d2'], [0.22, '#fffefa'], [0.55, col(c)], [0.85, '#d6cfb8'], [1, '#b5ac92']));
        p.save();
        p.clip();
        // Overlapping lip of the sheet and faint steam wrinkles
        p.lineCap = 'round';
        for (const [dy, w, st] of [[0.012, 0.02, 'rgba(120,108,76,0.35)'], [0, 0.012, 'rgba(255,255,255,0.95)']]) {
          p.lineWidth = s * w;
          p.strokeStyle = st;
          p.beginPath();
          p.moveTo(-len / 2, W * 0.14 + dy * s);
          p.bezierCurveTo(-len * 0.2, W * 0.24 + dy * s, len * 0.2, W * 0.04 + dy * s, len / 2, W * 0.18 + dy * s);
          p.stroke();
        }
        for (let k = 0; k < 16; k++) soft(p, (rnd() - 0.5) * len, (rnd() - 0.5) * W, s * 0.03, s * 0.005, [150, 138, 104], 0.22, 1.4 + rnd() * 0.4);
        p.restore();
        // End of the roll: the sheet wound round itself
        const ex = len / 2 - W * 0.14;
        dot(p, ex, 0, W * 0.17, W * 0.45, 0, [226, 219, 198]);
        p.strokeStyle = 'rgba(128,114,80,0.7)';
        p.lineWidth = s * 0.005;
        p.beginPath();
        for (let a = 0; a < TAU * 2.3; a += 0.25) p.lineTo(ex + Math.cos(a) * W * 0.15 * (1 - a / 17), Math.sin(a) * W * 0.4 * (1 - a / 17));
        p.stroke();
        gloss(p, -len * 0.16, -W * 0.22, len * 0.22, W * 0.07, 0, 0.95);
        gloss(p, len * 0.22, -W * 0.2, len * 0.08, W * 0.05, 0, 0.8);
      }, 0.05, 0.14, 0.5);
    });
  });
}, TRAY);

// The same rolls cut into short lengths: some show the cut face, some lie on their side.
register('laksam_potong', (ctx, s, o) => {
  const { rnd } = o;
  // Wound sheet on a cut face: loose, slightly squashed layers with dark gaps
  const spiral = (p, x, rx, ry) => {
    const a0 = rnd() * TAU, f1 = rnd() * TAU, turns = 2.1 + rnd() * 0.5;
    for (const [off, w, st] of [[0, 0.13, 'rgba(190,176,138,0.35)'], [0, 0.05, 'rgba(136,118,78,0.75)'], [-0.05, 0.05, 'rgba(255,255,255,0.95)']]) {
      p.lineCap = 'round';
      p.lineWidth = ry * w;
      p.strokeStyle = st;
      p.beginPath();
      for (let t = 0; t <= 1; t += 0.012) {
        const a = a0 + t * turns * TAU, q = (0.12 + 0.72 * t) * (1 + 0.09 * Math.sin(a * 2 + f1) + 0.05 * Math.sin(a * 3));
        p.lineTo(x + Math.cos(a) * q * rx + off * ry, Math.sin(a) * q * ry + off * ry);
      }
      p.stroke();
    }
  };
  hd(ctx, s, (g) => {
    blobPath(g, 0, 0, s * 0.33, s * 0.31, rnd, 0.06, 14);
    fill(g, '#d8ccac');
    const face = (x, y, r) => piece(g, x, y, r * 2.6, rnd() * TAU, (p) => {
      const ry = r * (0.84 + rnd() * 0.1), seed = rnd() * 1e9, path = () => blobPath(p, 0, 0, r, ry, rng(seed), 0.05, 12);
      path();
      fill(p, '#f7f3e6');
      spiral(p, 0, r, ry);
      path();
      p.lineWidth = r * 0.06;
      p.strokeStyle = 'rgba(255,255,255,0.7)';
      p.stroke();
    }, 0.02, 0.14, 0.62);
    const side = (x, y, rot, len, w) => piece(g, x, y, len * 1.3, rot, (p) => {
      const lit = Math.cos(rot) >= 0 ? 1 : -1, y0 = (-w / 2) * lit;
      roundRect(p, -len / 2, -w / 2, len, w, w * 0.22);
      fill(p, lin(p, 0, y0, 0, -y0, [0, '#e9e4d2'], [0.25, '#fffefa'], [0.6, '#f6f2e5'], [0.88, '#dcd5be'], [1, '#bdb498']));
      p.lineWidth = w * 0.045;
      p.strokeStyle = 'rgba(140,124,84,0.5)';
      p.beginPath();
      p.moveTo(-len / 2, y0 * -0.3);
      p.quadraticCurveTo(0, y0 * -0.15, len * 0.36, y0 * -0.32);
      p.stroke();
      ellipse(p, len / 2 - w * 0.12, 0, w * 0.24, w * 0.48);
      fill(p, '#f3eedd');
      spiral(p, len / 2 - w * 0.12, w * 0.23, w * 0.46);
      gloss(p, -len * 0.1, y0 * 0.5, len * 0.26, w * 0.07, 0, 0.95);
    }, 0.03, 0.12, 0.6);
    const at = (n, r, a0, fn) => { for (let i = 0; i < n; i++) { const a = a0 + (i / n) * TAU; fn(Math.cos(a) * r * s, Math.sin(a) * r * 0.95 * s, i, a); } };
    at(9, 0.255, 0.3, (x, y, i, a) => (i % 3 === 1 ? side(x, y, a + 1.3, s * 0.2, s * 0.14) : face(x, y, s * (0.086 + rnd() * 0.008))));
    at(5, 0.115, 0.7, (x, y, i) => (i === 1 || i === 3 ? side(x, y, i === 1 ? -0.5 : 0.35, s * 0.21, s * 0.145) : face(x, y, s * (0.088 + rnd() * 0.008))));
    // Gravy caught between the pieces
    scatter(9, rnd, s * 0.24, s * 0.23, (x, y, rot) => soft(g, x, y, s * 0.05, s * 0.022, [246, 234, 206], 0.55, rot));
  });
}, { group: 'cooked' });

// Fish simmered in coconut milk until it falls apart: cream-white, peppery, a little oil.
register('kuah_laksam', (ctx, s, o) => {
  const { rnd } = o;
  hd(ctx, s, (g) => {
    const k = lerp(0.62, 1, o.amount), R = s * 0.42;
    g.scale(k, k);
    pool(g, R, 29, { rim: 'rgba(222,200,150,0.85)', light: '#fffaf0', mid: '#f7edd8', deep: '#dccaa2' }, () => {
      swirls(g, R, rnd, 16, s * 0.026, 'rgba(255,255,246,0.45)', 'rgba(170,138,84,0.16)');
      // Pounded fish, in soft tufts
      scatter(54, rnd, R * 0.92, R * 0.88, (x, y, rot) => {
        soft(g, x, y, s * 0.036, s * 0.02, [206, 178, 128], 0.36, rot);
        for (let i = 0; i < 6; i++) {
          const q = rot + (rnd() - 0.5) * 0.9, len = s * (0.008 + rnd() * 0.013), u = x + (rnd() - 0.5) * s * 0.034, v = y + (rnd() - 0.5) * s * 0.022;
          strand(g, u - Math.cos(q) * len, v - Math.sin(q) * len, u + Math.cos(q) * len, v + Math.sin(q) * len, (rnd() - 0.5) * 0.5, s * (0.005 + rnd() * 0.005), vary([236, 220, 188], rnd, 0.08), 0.2);
        }
      }, 0.55);
      scatter(26, rnd, R * 0.9, R * 0.86, (x, y, rot) => soft(g, x, y, s * 0.04, s * 0.018, [250, 240, 216], 0.6, rot));
      // Black pepper, shallot and ginger
      scatter(130, rnd, R * 0.96, R * 0.92, (x, y, rot) => dot(g, x, y, s * (0.002 + rnd() * 0.0035), s * 0.0024, rot, rnd() > 0.35 ? [66, 48, 32] : [160, 110, 54], 0.75));
      scatter(12, rnd, R * 0.86, R * 0.8, (x, y, rot) => strand(g, x, y, x + Math.cos(rot) * s * 0.045, y + Math.sin(rot) * s * 0.045, 0.45, s * 0.008, [208, 160, 164], 0.35));
      scatter(36, rnd, R * 0.95, R * 0.9, (x, y) => oilDrop(g, x, y, s * (0.004 + rnd() * rnd() * 0.013), [232, 196, 104], 0.45), 0.35);
    });
    dome(g, 0, 0, R, 0.08, 0.16);
    gloss(g, -R * 0.4, -R * 0.52, R * 0.3, R * 0.07, -0.65, 0.75);
  }, FLAT);
}, STEPS);

// Raw long beans sliced short, as ulam.
register('kacang_panjang', (ctx, s, o) => {
  const { rnd } = o;
  hd(ctx, s, (g) => {
    shade(g, 0, 0, s * 0.34, s * 0.31, 0.35);
    scatter(58, rnd, s * 0.29, s * 0.265, (x, y, rot) => {
      bean(g, x, y, rot, s * (0.1 + rnd() * 0.055), s * 0.043, vary(mix([72, 138, 44], [112, 168, 66], rnd()), rnd, 0.08), rnd);
    }, 0.6);
    // A few thin rounds on top show the pale inside
    scatter(9, rnd, s * 0.23, s * 0.21, (x, y, rot) => piece(g, x, y, s * 0.056, rot, (p) => {
      dot(p, 0, 0, s * 0.025, s * 0.022, 0, [70, 128, 40]);
      dot(p, 0, 0, s * 0.02, s * 0.0175, 0, [206, 224, 154]);
      dot(p, 0, 0, s * 0.01, s * 0.008, 0, [134, 168, 78]);
    }, 0.1, 0.2));
  });
}, TRAY);

// Vietnamese coriander: narrow leaves with a dark thumbprint, on reddish stems.
register('daun_kesum', (ctx, s, o) => {
  const { rnd } = o;
  const blade = (g, x, y, rot, len, c) => {
    const w = len * 0.17, up = Math.cos(rot) >= 0 ? -1 : 1, b = (rnd() - 0.5) * len * 0.22;
    piece(g, x + Math.cos(rot) * len * 0.5, y + Math.sin(rot) * len * 0.5, len * 1.05, rot, (p) => {
      p.translate(-len / 2, 0);
      const half = (sd) => {
        p.beginPath();
        p.moveTo(0, 0);
        p.bezierCurveTo(len * 0.16, sd * w * 1.25 + b * 0.4, len * 0.6, sd * w + b, len, 0);
        p.quadraticCurveTo(len * 0.5, b, 0, 0);
      };
      for (const sd of [-1, 1]) {
        half(sd);
        fill(p, lin(p, 0, 0, 0, sd * w, [0, col(tone(c, sd === up ? 0.05 : -0.28))], [1, col(tone(c, sd === up ? 0.26 : -0.1))]));
        p.save();
        p.clip();
        // The dark chevron, then side veins
        soft(p, len * 0.42, sd * w * 0.4, len * 0.1, w * 0.62, [44, 26, 34], 0.62, sd * 0.8);
        p.lineWidth = len * 0.008;
        p.strokeStyle = 'rgba(206,232,150,0.4)';
        p.beginPath();
        for (let i = 1; i < 8; i++) {
          p.moveTo(len * i * 0.115, b * 0.6);
          p.lineTo(len * (i * 0.115 + 0.12), sd * w * 1.1 + b * 0.6);
        }
        p.stroke();
        p.restore();
      }
      p.lineWidth = len * 0.017;
      p.strokeStyle = 'rgba(196,216,140,0.85)';
      p.beginPath();
      p.moveTo(0, 0);
      p.quadraticCurveTo(len * 0.5, b, len * 0.98, 0);
      p.stroke();
      gloss(p, len * 0.5, up * w * 0.45 + b * 0.5, len * 0.2, w * 0.14, 0, 0.45);
    }, 0.05, 0.12, 0.5);
  };
  hd(ctx, s, (g) => {
    const sprig = (x0, y0, rot, len, n) => {
      const cx = Math.cos(rot), sy = Math.sin(rot), at = (t) => [x0 + cx * len * t - sy * Math.sin(t * 3) * len * 0.07, y0 + sy * len * t + cx * Math.sin(t * 3) * len * 0.07];
      for (let i = 0; i < 6; i++) strand(g, ...at(i / 6), ...at((i + 1) / 6), 0, s * 0.015, mix([150, 74, 58], [120, 146, 66], i / 6), 0.3);
      for (let i = 0; i < n; i++) {
        const t = 0.12 + (i / (n - 1)) * 0.88, [x, y] = at(t);
        dot(g, x, y, s * 0.011, s * 0.009, 0, [128, 58, 48]);
        const side = i === n - 1 ? 0 : (i % 2 ? 1 : -1) * (0.75 + rnd() * 0.35);
        blade(g, x, y, rot + side, s * lerp(0.25, 0.17, t) * (0.9 + rnd() * 0.2), vary(mix([58, 112, 42], [104, 156, 62], t), rnd, 0.08));
      }
    };
    sprig(-s * 0.34, s * 0.24, -0.62, s * 0.52, 8);
    sprig(-s * 0.16, s * 0.34, -0.95, s * 0.42, 7);
    sprig(-s * 0.3, -s * 0.02, -0.3, s * 0.46, 8);
  }, { blur: 0.022, dx: 0.01, dy: 0.015, a: 0.42 });
}, TRAY);

// ---------- tau fu fah ----------
// Silken tofu as it sets in the pot: one smooth, trembling surface.
register('tauhu_lembut', (ctx, s, o) => {
  const { rnd } = o;
  hd(ctx, s, (g) => {
    const k = lerp(0.62, 1, o.amount), R = s * 0.41;
    g.scale(k, k);
    pool(g, R, 53, { rim: 'rgba(232,218,178,0.85)', light: '#fffdf5', mid: '#f8f1df', deep: '#dccfae' }, () => {
      // Shallow steps left by the flat scoop
      for (let i = 0; i < 4; i++) {
        const y = R * (0.02 + i * 0.2), x = R * (0.34 - i * 0.07);
        for (const [dy, w, st] of [[0.03, 0.09, 'rgba(150,126,78,0.13)'], [0.015, 0.035, 'rgba(150,126,78,0.28)'], [-0.012, 0.022, 'rgba(255,255,255,0.95)']]) {
          g.lineCap = 'round';
          g.lineWidth = R * w;
          g.strokeStyle = st;
          g.beginPath();
          g.ellipse(x, y + dy * R, R * (0.56 - i * 0.05), R * 0.2, -0.12, 0.15, 2.9);
          g.stroke();
        }
      }
      scatter(14, rnd, R * 0.85, R * 0.8, (x, y) => {
        const r = s * (0.003 + rnd() * 0.005);
        dot(g, x + r * 0.3, y + r * 0.3, r, r, 0, [170, 148, 100], 0.45);
        gloss(g, x - r * 0.3, y - r * 0.3, r, r, 0, 0.9);
      });
    }, 0.025);
    dome(g, 0, 0, R, 0.1, 0.14);
    gloss(g, -R * 0.35, -R * 0.42, R * 0.42, R * 0.12, -0.6, 0.9);
    gloss(g, R * 0.3, R * 0.62, R * 0.22, R * 0.04, -0.3, 0.6);
  }, FLAT);
}, STEPS);

// Thin scooped sheets, laid over each other like shingles, with syrup already finding the gaps.
register('tau_fu_fah', (ctx, s, o) => {
  const { rnd } = o;
  hd(ctx, s, (g) => {
    blobPath(g, 0, 0, s * 0.3, s * 0.28, rnd, 0.05, 16);
    fill(g, '#e8cf9e');
    const sheet = (x, y, rx, ry, rot) => {
      const seed = rnd() * 1e9;
      g.save();
      g.translate(x, y);
      hd(g, rx * 2.1, (p) => {
        p.rotate(rot);
        const path = (k, dy = 0) => blobPath(p, 0, dy, rx * k, ry * k, rng(seed), 0.075, 13);
        // Light passes through the thin lip, so it goes warm where the syrup is under it
        path(1);
        fill(p, lin(p, -rx * 0.4, -ry, rx * 0.4, ry, [0, '#f3ead6'], [0.4, '#fffdf7'], [0.72, '#fdf8ec'], [0.9, '#f6e8cb'], [1, '#e6c892']));
        p.save();
        p.clip();
        // Steps and ripples left by the flat scoop
        p.lineCap = 'round';
        for (let i = 0; i < 2; i++) {
          const v = ry * (-0.1 + i * 0.4 + rnd() * 0.2), b = ry * (0.16 + rnd() * 0.14), u = rx * (0.3 + rnd() * 0.4);
          for (const [dy, w, st] of [[0.06, 0.2, 'rgba(178,146,92,0.07)'], [0.05, 0.1, 'rgba(178,146,92,0.1)'], [-0.03, 0.05, 'rgba(255,255,255,0.6)']]) {
            p.lineWidth = ry * w;
            p.strokeStyle = st;
            p.beginPath();
            p.moveTo(-u, v + dy * ry);
            p.quadraticCurveTo(0, v + b + dy * ry, u, v + dy * ry);
            p.stroke();
          }
        }
        p.restore();
        // Wet front lip
        path(0.965);
        p.lineWidth = ry * 0.045;
        p.strokeStyle = lin(p, 0, -ry, 0, ry, [0, 'rgba(255,255,255,0)'], [0.6, 'rgba(255,255,255,0.2)'], [1, 'rgba(255,255,255,0.95)']);
        p.stroke();
        gloss(p, rx * (rnd() - 0.6) * 0.5, -ry * 0.15, rx * 0.3, ry * 0.07, 0.05, 1);
      }, { blur: 0.035, dx: 0.008, dy: 0.022, a: 0.36 }, 1.3);
      g.restore();
    };
    // From the back of the bowl to the front, each row covering the edge of the last
    [[-0.1, -0.25, 0.19], [0.12, -0.23, 0.2], [-0.2, -0.13, 0.18], [0.02, -0.13, 0.24], [0.22, -0.08, 0.17], [-0.13, 0, 0.22], [0.13, 0.02, 0.22],
      [-0.22, 0.11, 0.17], [0.21, 0.14, 0.17], [-0.02, 0.12, 0.24], [-0.11, 0.23, 0.18], [0.1, 0.24, 0.18]].forEach(([x, y, r]) => {
      sheet((x + (rnd() - 0.5) * 0.03) * s, (y + (rnd() - 0.5) * 0.03) * s, r * s, r * s * (0.54 + rnd() * 0.14), (rnd() - 0.5) * 0.7 + x);
    });
    // Thin syrup in the hollows
    g.save();
    g.globalCompositeOperation = 'source-atop';
    scatter(13, rnd, s * 0.3, s * 0.28, (x, y) => soft(g, x, y, s * (0.025 + rnd() * 0.03), s * (0.007 + rnd() * 0.007), [206, 138, 48], 0.4, (rnd() - 0.5) * 0.7));
    g.restore();
  }, { blur: 0.03, dx: 0.01, dy: 0.016, a: 0.35 });
}, { group: 'cooked' });

// Clear ginger syrup: light amber, see-through at the edge, with a few slivers of ginger.
register('sirap_halia', (ctx, s, o) => {
  const { rnd } = o;
  hd(ctx, s, (g) => {
    const R = s * 0.385, edge = (k) => blobPath(g, 0, 0, R * k, R * 0.95 * k, rng(19), 0.05, 13);
    edge(1);
    fill(g, rad(g, 0, 0, R * 0.1, 0, 0, R * 1.02, [0, 'rgba(206,138,34,0.96)'], [0.6, 'rgba(222,158,50,0.94)'], [0.9, 'rgba(240,192,92,0.88)'], [1, 'rgba(250,220,150,0.8)']));
    g.save();
    g.clip();
    // Light gathers on the far side
    soft(g, R * 0.45, R * 0.48, R * 0.6, R * 0.28, [255, 226, 140], 0.7, -0.75);
    edge(1);
    bevel(g, R * 0.06, R, 0.6, 0.35, true);
    scatter(9, rnd, R * 0.66, R * 0.6, (x, y, rot) => {
      const len = R * (0.13 + rnd() * 0.1), c = vary([244, 216, 120], rnd, 0.06);
      soft(g, x + R * 0.03, y + R * 0.045, len, R * 0.04, [120, 64, 4], 0.45, rot);
      strand(g, x - Math.cos(rot) * len, y - Math.sin(rot) * len, x + Math.cos(rot) * len, y + Math.sin(rot) * len, (rnd() - 0.5) * 0.3, R * 0.05, c, 0.5);
    });
    g.restore();
    gloss(g, -R * 0.4, -R * 0.5, R * 0.36, R * 0.09, -0.7, 0.95);
    gloss(g, R * 0.5, -R * 0.5, R * 0.16, R * 0.03, 0.7, 0.7);
    for (let i = 0; i < 5; i++) gloss(g, (rnd() - 0.5) * R * 1.2, (rnd() - 0.5) * R * 1.2, R * 0.05, R * 0.022, -0.6, 0.7);
  }, FLAT);
}, TRAY);
