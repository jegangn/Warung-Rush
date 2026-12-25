// The stage is always 1600x900 logical px; CSS scales it to fit #viewport (the screen minus safe areas).
import { paint, setSpriteDensity } from '../art/registry.js';

const W = 1600;
const H = 900;
let scale = 1;

// ---- backdrop ----
// Screens that are not 16:9 (an iPad is 4:3) leave bars beside the stage. Instead of black bars, the current
// screen's surface carries on past the stage edge, a little darker, so the kitchen seems to continue.
const PAD_X = 280, PAD_Y = 170, BW = W + PAD_X * 2, BH = H + PAD_Y * 2;
const backdrops = new Map(); // the last two: each is 11 MB
let spec = null, bars = false;

function buildBackdrop({ base, wall }) {
  const c = document.createElement('canvas');
  c.width = BW;
  c.height = BH;
  const g = c.getContext('2d');
  paint(g, base, BW / 2, BH / 2, Math.max(BW, BH), { w: BW, h: BH });
  if (wall) {
    // The wall band of the stage, and one more band of the same tiles above it.
    for (const y of [PAD_Y - wall.h / 2, PAD_Y + wall.h / 2]) paint(g, wall.id, BW / 2, y, wall.h, { w: BW, h: wall.h });
    const sh = g.createLinearGradient(0, PAD_Y + wall.h - 4, 0, PAD_Y + wall.h + 34);
    sh.addColorStop(0, 'rgba(0,0,0,.6)');
    sh.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = sh;
    g.fillRect(0, PAD_Y + wall.h - 4, BW, 38);
  }
  g.fillStyle = 'rgba(14,10,6,.38)';
  g.fillRect(0, 0, BW, BH);
  return c;
}

function showBackdrop() {
  const holder = document.getElementById('backdrop');
  if (!holder) return;
  holder.replaceChildren();
  if (!spec || !bars) return;
  const key = JSON.stringify(spec);
  if (!backdrops.has(key)) {
    for (const [k, old] of [...backdrops].slice(0, -1)) {
      backdrops.delete(k);
      old.width = 0;
    }
    backdrops.set(key, buildBackdrop(spec));
  }
  holder.append(backdrops.get(key));
}

/** What lies beyond the stage edge: { base: surface art id, wall?: { id, h } }. Pass null for plain dark. */
export function setBackdrop(next) {
  if (JSON.stringify(next) === JSON.stringify(spec)) return;
  spec = next;
  showBackdrop();
}

let fitted = '';
function fit() {
  // While she types the save code the keyboard covers half the screen: leave the stage alone, iOS shows the field.
  if (document.activeElement?.matches?.('input[type=text]')) return;
  if (window.scrollX || window.scrollY) window.scrollTo(0, 0); // iOS can leave the page scrolled after a turn
  const r = document.getElementById('viewport').getBoundingClientRect(), vv = window.visualViewport;
  // Fit what is really on screen. After a turn or a stray pinch, iOS can leave the page zoomed or shifted;
  // the visible part is then smaller than the page, and only visualViewport says where it is.
  const x = Math.max(r.left, vv ? vv.offsetLeft : r.left), y = Math.max(r.top, vv ? vv.offsetTop : r.top);
  const vw = Math.min(r.right, vv ? vv.offsetLeft + vv.width : r.right) - x;
  const vh = Math.min(r.bottom, vv ? vv.offsetTop + vv.height : r.bottom) - y;
  if (vw <= 0 || vh <= 0) return; // mid-turn: a later measure fits it
  const key = [x - r.left, y - r.top, vw, vh].map((n) => n.toFixed(1)).join();
  if (key === fitted) return;
  fitted = key;
  scale = Math.min(vw / W, vh / H);
  // Sprites match the pixels on screen, in quarter steps: a new density repaints them all, so small resizes must not
  // change it, nor the rotate notice, which covers the game anyway. Above 1.5 a day no longer fits the sprite cache.
  if (vw >= vh) setSpriteDensity(Math.min(1.5, Math.max(1, Math.ceil(devicePixelRatio * (vv?.scale || 1) * scale * 4) / 4)));
  document.getElementById('stage').style.transform =
    `translate(${x - r.left + (vw - W * scale) / 2}px, ${y - r.top + (vh - H * scale) / 2}px) scale(${scale})`;
  const had = bars;
  bars = vw - W * scale > 3 || vh - H * scale > 3;
  if (bars !== had) showBackdrop();
  window.dispatchEvent(new Event('stage:resize'));
}

export function initStage() {
  // After a turn iOS reports the new size late, and not always with an event: measure again while it settles.
  let later = [];
  const refit = () => {
    fit();
    later.forEach(clearTimeout);
    later = [60, 250, 600, 1200].map((ms) => setTimeout(fit, ms));
  };
  for (const type of ['resize', 'orientationchange', 'pageshow']) window.addEventListener(type, refit);
  document.addEventListener('visibilitychange', refit);
  document.addEventListener('focusout', refit);
  window.visualViewport?.addEventListener('resize', refit);
  window.visualViewport?.addEventListener('scroll', refit);
  new ResizeObserver(refit).observe(document.getElementById('viewport')); // the notch insets change without an event
  // iOS ignores user-scalable=no: two fingers down in a busy kitchen must not zoom the page.
  for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
    document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
  }
  document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
  // A long press must reach hold buttons, not open the browser menu.
  window.addEventListener('contextmenu', (e) => e.preventDefault());
  refit();
}

export function stageScale() {
  return scale;
}
