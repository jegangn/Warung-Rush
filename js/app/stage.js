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

function fit() {
  const { clientWidth: vw, clientHeight: vh } = document.getElementById('viewport');
  scale = Math.min(vw / W, vh / H) || 1;
  // Sprites match the pixels on screen, in quarter steps: a new density repaints them all, so small resizes must not
  // change it, nor the rotate notice, which covers the game anyway. Above 1.5 a day no longer fits the sprite cache.
  if (vw >= vh) setSpriteDensity(Math.min(1.5, Math.max(1, Math.ceil(devicePixelRatio * scale * 4) / 4)));
  document.getElementById('stage').style.transform =
    `translate(${(vw - W * scale) / 2}px, ${(vh - H * scale) / 2}px) scale(${scale})`;
  const had = bars;
  bars = vw - W * scale > 3 || vh - H * scale > 3;
  if (bars !== had) showBackdrop();
  window.dispatchEvent(new Event('stage:resize'));
}

export function initStage() {
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', fit);
  // A long press must reach hold buttons, not open the browser menu.
  window.addEventListener('contextmenu', (e) => e.preventDefault());
  fit();
}

export function stageScale() {
  return scale;
}
