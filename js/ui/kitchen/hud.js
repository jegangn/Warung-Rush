// LED clock, till, pause menu, paper notes and banners.
import { el, onTap, canvasEl } from '../widgets.js';

// Lit segments per digit: top, top right, bottom right, bottom, bottom left, top left, middle.
const SEGMENTS = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', ' ': '' };

/** Seven-segment text, right aligned at x. Unlit segments show faintly, as on a real display. */
function led(ctx, text, right, y, h, color, off) {
  const w = h * 0.54, t = h * 0.13, step = w + h * 0.2;
  const SEG = { a: [0, 0, 1], d: [0, h, 1], g: [0, h / 2, 1], f: [0, 0, 0], b: [w, 0, 0], e: [0, h / 2, 0], c: [w, h / 2, 0] };
  let x = right - [...text].reduce((n, ch) => n + (ch === ':' || ch === '.' ? h * 0.3 : step), 0) + h * 0.2;
  ctx.lineWidth = t;
  ctx.lineCap = 'round';
  for (const ch of text) {
    ctx.save();
    ctx.translate(x, y);
    ctx.transform(1, 0, -0.08, 1, h * 0.06, 0);
    if (ch === ':' || ch === '.') {
      ctx.fillStyle = color;
      for (const dy of ch === ':' ? [0.3, 0.7] : [1]) { ctx.beginPath(); ctx.arc(h * 0.05, h * dy, t * 0.62, 0, 7); ctx.fill(); }
      x += h * 0.3;
    } else {
      for (const [id, [sx, sy, flat]] of Object.entries(SEG)) {
        ctx.strokeStyle = SEGMENTS[ch].includes(id) ? color : off;
        ctx.beginPath();
        ctx.moveTo(sx + (flat ? t * 0.7 : 0), sy + (flat ? 0 : t * 0.7));
        ctx.lineTo(sx + (flat ? w - t * 0.7 : 0), sy + (flat ? 0 : h / 2 - t * 0.7));
        ctx.stroke();
      }
      x += step;
    }
    ctx.restore();
  }
}

export function createHud(root, service, { onPause, onFinish }) {
  const { state } = service, endless = state.mode === 'endless', practice = state.mode === 'practice';
  let clock, till, key = '';
  const clockBox = el('div', { class: 'led-clock' }), tillBox = el('div', { class: 'till' });
  const label = el('span'), streak = el('span', { class: 'till-streak' });
  const pause = onTap(el('button', { class: 'pause-key', 'aria-label': 'Pause', 'data-action': 'pause' }, el('i'), el('i')), onPause);
  const hud = el('div', { class: 'k-hud' }, clockBox, pause, tillBox);
  root.append(hud);
  if (practice) {
    hud.classList.add('practice');
    root.append(onTap(el('button', { class: 'end-practice', 'data-action': 'finish' }, 'End practice'), onFinish));
  }

  function resize() {
    clock = canvasEl(98, 50);
    till = canvasEl(182, 40);
    clockBox.replaceChildren(label, clock.canvas);
    tillBox.replaceChildren(till.canvas, el('b', null, 'RM'), streak);
    key = '';
  }
  resize();

  return {
    resize,
    update() {
      const { stats } = state;
      const secs = Math.max(0, Math.ceil(state.duration ? state.duration - state.t : state.t));
      const lost = stats.gagal + stats.expired;
      const word = state.phase === 'closing' ? 'TUTUP' : state.rush ? 'SIBUK' : endless ? `NYAWA ${Math.max(0, 3 - lost)}` : practice ? 'LATIHAN' : 'MASA';
      const money = (stats.earnings + stats.tips - stats.fines).toFixed(2);
      const next = `${secs}|${money}|${word}|${stats.streak}`;
      if (next === key) return;
      key = next;
      const red = '#ff4a3a', amber = '#ffb52e';
      clock.ctx.clearRect(0, 0, 98, 50);
      led(clock.ctx, `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, 92, 8, 34, state.duration && secs <= 20 ? red : amber, 'rgba(255,140,40,.08)');
      till.ctx.clearRect(0, 0, 182, 40);
      led(till.ctx, money.replace('-', ''), 176, 5, 25, '#7df0c2', 'rgba(120,240,190,.07)');
      label.textContent = word;
      label.classList.toggle('hot', state.rush || state.phase === 'closing');
      streak.textContent = stats.streak > 1 ? `SEMPURNA ×${stats.streak}` : '';
    },
  };
}

export function createNotes(root) {
  const recent = new Map();
  return {
    /** A scrap of paper near the cause of something. kind: '' | 'bad' | 'good' | 'grade' */
    note(text, x, y, kind = '', life = 1500) {
      const now = performance.now();
      if (now - (recent.get(String(text)) ?? -9999) < 900) return;
      recent.set(String(text), now);
      const lines = [].concat(text);
      const half = Math.max(...lines.map((l) => l.length)) * 7.8 + 26; // Courier at 25px, so long notes stay on screen
      const node = el('div', { class: `k-note ${kind}`, role: 'status', style: `left:${Math.min(1592 - half, Math.max(half + 8, x))}px;top:${Math.min(850, Math.max(60, y))}px;animation-duration:${life}ms` },
        lines.map((l, i) => el(i ? 'span' : 'b', null, l)));
      root.append(node);
      setTimeout(() => node.remove(), life);
    },
    /** A sign on the wall beside the dockets; `big` hangs in the middle of the kitchen. */
    banner(text, sub, big) {
      const node = el('div', { class: `k-banner${big ? ' big' : ''}`, role: 'status' }, el('b', null, text), sub ? el('span', null, sub) : '');
      root.append(node);
      setTimeout(() => node.remove(), 2200);
    },
  };
}

/** Returns a function that closes it. */
export function openPause(root, title, buttons) {
  const veil = el('div', { class: 'k-veil dark' }, el('section', { class: 'pause-card', role: 'dialog', 'aria-label': 'Paused' },
    el('h2', null, 'Rehat sekejap'), el('p', null, title),
    buttons.map(([text, action, fn]) => onTap(el('button', { class: `pause-row ${action}`, 'data-action': action }, text), fn))));
  root.append(veil);
  return () => veil.remove();
}
