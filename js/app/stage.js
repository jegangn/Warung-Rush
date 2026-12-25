// The stage is always 1600x900 logical px; CSS scales it to fit #viewport (the screen minus safe areas).
const W = 1600;
const H = 900;
let scale = 1;

function fit() {
  const { clientWidth: vw, clientHeight: vh } = document.getElementById('viewport');
  scale = Math.min(vw / W, vh / H) || 1;
  document.getElementById('stage').style.transform =
    `translate(${(vw - W * scale) / 2}px, ${(vh - H * scale) / 2}px) scale(${scale})`;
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
