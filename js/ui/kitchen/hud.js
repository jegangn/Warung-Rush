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
  let clock, till, key = '', rushLen = 1;
  const clockBox = el('div', { class: 'led-clock' }), tillBox = el('div', { class: 'till' });
  const label = el('span'), fuse = el('i', { class: 'rush-fuse' }), streak = el('span', { class: 'till-streak' });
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
    clockBox.replaceChildren(label, clock.canvas, fuse);
    tillBox.replaceChildren(till.canvas, el('b', null, 'RM'), streak);
    key = '';
  }
  resize();

  return {
    resize,
    rushStart(len) { rushLen = len; },
    update() {
      fuse.style.transform = `scaleX(${(state.rushLeft / rushLen).toFixed(3)})`;
      const { stats } = state;
      const secs = Math.max(0, Math.ceil(state.duration ? state.duration - state.t : state.t));
      const lost = stats.gagal + stats.expired;
      const word = state.phase === 'closing' ? 'CLOSED' : state.rush ? 'RUSH' : endless ? `LIVES ${Math.max(0, 3 - lost)}` : 'TIME';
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
      streak.textContent = stats.streak > 1 ? `PERFECT ×${stats.streak}` : '';
    },
  };
}

/** `labels`: rectangles { l, t, r, b } a note must never cover (the words under the pans). */
export function createNotes(root, labels = []) {
  const recent = new Map(), GAP = 10;
  const taken = new Map(); // note on screen -> its rectangle
  let signUntil = 0;
  /** The free height nearest to y for a w x h paper centred on x. */
  function place(x, y, w, h) {
    const walls = [...taken.values(), ...labels].filter((o) => x - w / 2 < o.r + GAP && x + w / 2 > o.l - GAP);
    const free = (c) => c - h / 2 >= 8 && c + h / 2 <= 892 && walls.every((o) => c + h / 2 <= o.t - GAP || c - h / 2 >= o.b + GAP);
    const spots = [y, ...walls.flatMap((o) => [o.t - GAP - h / 2, o.b + GAP + h / 2])].filter(free);
    return spots.sort((a, b) => Math.abs(a - y) - Math.abs(b - y))[0] ?? y;
  }
  return {
    /** A scrap of paper near the cause of something. kind: '' | 'bad' | 'good' | 'grade'. With life = Infinity it stays until removed. */
    note(text, x, y, kind = '', life = 1500) {
      const now = performance.now();
      if (now - (recent.get(String(text)) ?? -9999) < 900) return null;
      recent.set(String(text), now);
      const stays = life === Infinity;
      const node = el('div', { class: `k-note ${kind}${stays ? ' stays' : ''}`, role: 'status' }, [].concat(text).map((l, i) => el(i ? 'span' : 'b', null, l)));
      if (!stays) node.style.animationDuration = `${life}ms`;
      root.append(node);
      const w = node.offsetWidth, h = node.offsetHeight;
      const cx = Math.min(1592 - w / 2, Math.max(8 + w / 2, x)), cy = place(cx, Math.min(892 - h / 2, Math.max(40 + h / 2, y)), w, h);
      node.style.left = `${cx}px`;
      node.style.top = `${cy}px`;
      taken.set(node, { l: cx - w / 2, r: cx + w / 2, t: cy - h / 2, b: cy + h / 2 });
      node.drop = () => { taken.delete(node); node.remove(); };
      if (!stays) setTimeout(node.drop, life);
      return node;
    },
    /** A sign hung in the hatch; `big` hangs in the middle of the kitchen. */
    banner(text, sub, big) {
      const node = el('div', { class: `k-banner${big ? ' big' : ''}`, role: 'status' }, el('b', null, text), sub ? el('span', null, sub) : '');
      // One at a time: they hang in the same place. The big one hangs elsewhere and never waits.
      const now = performance.now(), wait = big ? 0 : Math.max(0, signUntil - now);
      if (!big) signUntil = now + wait + 2200;
      setTimeout(() => { root.append(node); setTimeout(() => node.remove(), 2200); }, wait);
    },
  };
}

/** Returns a function that closes it. */
export function openPause(root, title, buttons) {
  const veil = el('div', { class: 'k-veil dark' }, el('section', { class: 'pause-card', role: 'dialog', 'aria-label': 'Paused' },
    el('h2', null, 'Paused'), el('p', null, title),
    buttons.map(([text, action, fn]) => onTap(el('button', { class: `pause-row ${action}`, 'data-action': action }, text), fn))));
  root.append(veil);
  return () => veil.remove();
}
