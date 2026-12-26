import { stageScale } from '../app/stage.js';

let tapSound = () => {};
export function setTapSound(fn) {
  tapSound = fn;
}

// Function values become properties (onpointerdown), the rest attributes; null and false are skipped except on aria-*.
export function el(tag, attrs, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (typeof v === 'function') node[k] = v;
    else if (k.startsWith('aria-') && v != null) node.setAttribute(k, v);
    else if (v != null && v !== false) node.setAttribute(k, v === true ? '' : v);
  }
  node.append(...children.flat(Infinity).filter((c) => c != null && c !== false));
  return node;
}

export function onTap(node, fn) {
  let pointer = null;
  const fire = (e) => {
    if (node.disabled) return;
    tapSound();
    fn(e);
  };
  const release = () => {
    pointer = null;
    node.classList.remove('pressed');
  };
  node.addEventListener('pointerdown', (e) => {
    // A finger whose end was never reported no longer has the capture: it must not block the button for good.
    if (e.button !== 0 || node.disabled || (pointer !== null && node.hasPointerCapture(pointer))) return;
    node.setPointerCapture(e.pointerId);
    pointer = e.pointerId;
    node.classList.add('pressed');
  });
  node.addEventListener('pointerup', (e) => {
    if (e.pointerId !== pointer) return;
    release();
    const r = node.getBoundingClientRect();
    if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) fire(e);
  });
  for (const type of ['pointercancel', 'lostpointercapture']) {
    node.addEventListener(type, (e) => { if (e.pointerId === pointer) release(); });
  }
  // A tapped button must not take focus, or the Space hotkey would press it again.
  node.addEventListener('mousedown', (e) => e.preventDefault());
  // Enter/Space on a focused button and screen readers send a click with detail 0.
  node.addEventListener('click', (e) => { if (e.detail === 0) fire(e); });
  return node;
}

// The variation selector keeps iOS from drawing the heart as a colour emoji.
export const GLYPH = { heart: '\u2665\uFE0E', star: '\u2605\uFE0E' };

export function rm(n) {
  return `RM ${n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
}

// Drawing uses logical w x h; the bitmap matches the real screen pixels, capped at 2x.
export function canvasEl(w, h) {
  const canvas = document.createElement('canvas');
  const k = Math.min(2, Math.max(1, devicePixelRatio * stageScale()));
  canvas.width = Math.round(w * k);
  canvas.height = Math.round(h * k);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  const ctx = canvas.getContext('2d');
  ctx.scale(canvas.width / w, canvas.height / h);
  return { canvas, ctx };
}
