// Gameplay input. Buttons act on pointerdown, so the answer comes in the same frame.
export const TRAY_KEYS = ['Q', 'W', 'E', 'R', 'A', 'S', 'D', 'F', 'Z', 'X', 'C', 'V'];

// Tapping must not move focus, or Space would press the last button again.
const keepFocus = (node) => node.addEventListener('mousedown', (e) => e.preventDefault());

export function press(node, fn) {
  node.addEventListener('pointerdown', (e) => { if (e.button === 0) fn(e); });
  // Enter/Space on a focused button and screen readers arrive as a click with detail 0.
  node.addEventListener('click', (e) => { if (e.detail === 0) fn(e); });
  keepFocus(node);
  return node;
}

/** down() runs on touch, up(cancelled) once when that same finger lifts, or when the system takes the touch away.
 *  A down() that returns false started nothing, so its up() is skipped: it would stop what another finger holds. */
export function hold(node, down, up) {
  let pointer = null;
  const end = (e) => {
    if (e.pointerId !== pointer) return;
    pointer = null;
    for (const type of ['pointerup', 'pointercancel']) window.removeEventListener(type, end);
    node.classList.remove('held');
    up(e.type !== 'pointerup');
  };
  node.addEventListener('pointerdown', (e) => {
    // A finger whose end was never reported no longer has the capture: it must not block the button for good.
    if (e.button !== 0 || (pointer !== null && node.hasPointerCapture(pointer))) return;
    node.setPointerCapture(e.pointerId);
    if (down() === false) return;
    pointer = e.pointerId;
    node.classList.add('held');
    // The button may be taken off the page while it is held (another order is picked), so listen on the window too.
    for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, end);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) node.addEventListener(type, end);
  node.addEventListener('keydown', (e) => { if (e.code === 'Space' && !e.repeat) down(); });
  node.addEventListener('keyup', (e) => { if (e.code === 'Space') up(false); });
  keepFocus(node);
  return node;
}

/** act: { ticket(i), tray(i), contextDown(), contextUp(cancelled), serve(), bin(), pause() }. Returns the unbind function. */
export function bindKeys(act) {
  let spaceHeld = false;
  const onButton = (e) => e.target.closest?.('button');
  const down = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Space' || e.code === 'Enter') {
      if (onButton(e)) return; // a button focused with Tab handles these itself
      e.preventDefault();
      if (e.repeat) return;
      if (e.code === 'Enter') act.serve();
      else spaceHeld = act.contextDown() !== false;
      return;
    }
    if (e.repeat) return;
    const key = e.key.toUpperCase();
    if (key >= '1' && key <= '9') act.ticket(+key - 1);
    else if (key === 'B') act.bin();
    else if (key === 'P' || key === 'ESCAPE') act.pause();
    else if (TRAY_KEYS.includes(key)) act.tray(TRAY_KEYS.indexOf(key));
  };
  const up = (e) => {
    if (e.code !== 'Space' || !spaceHeld) return;
    spaceHeld = false;
    act.contextUp(false);
  };
  const blur = () => { if (spaceHeld) { spaceHeld = false; act.contextUp(true); } };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', blur);
  return () => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
    window.removeEventListener('blur', blur);
  };
}
