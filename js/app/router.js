const screens = {};
let app;
let current = null;

export function initRouter(appObject) {
  app = appObject;
}

export function registerScreen(name, screen) {
  screens[name] = screen;
}

/** Draw the current screen again if it is one of `names`: its save changed under it. */
export function redraw(names) {
  if (current && names.includes(current.name)) go(current.name, current.params);
}

export function go(name, params = {}) {
  const screen = screens[name];
  if (!screen) throw new Error(`Unknown screen: ${name}`);
  current?.unmount?.();

  const root = document.createElement('section');
  root.className = `screen screen-${name}`;
  // Keep #backdrop (the surface beyond the stage edge); swap only the screen.
  const stage = document.getElementById('stage');
  for (const old of stage.querySelectorAll(':scope > .screen')) {
    old.remove();
    // Safari counts a canvas against the page's limit until it is garbage collected: hand the memory back now.
    for (const canvas of old.querySelectorAll('canvas')) canvas.width = 0;
  }
  stage.append(root);

  const me = (current = { name, params });
  const unmount = screen.mount(root, params, app);
  // mount() may itself call go(): then this screen is already gone, so clean it up now.
  if (current === me) me.unmount = unmount;
  else unmount?.();
}
