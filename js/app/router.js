const screens = {};
let app;
let current = null;

export function initRouter(appObject) {
  app = appObject;
}

export function registerScreen(name, screen) {
  screens[name] = screen;
}

export function go(name, params = {}) {
  const screen = screens[name];
  if (!screen) throw new Error(`Unknown screen: ${name}`);
  current?.unmount?.();

  const root = document.createElement('section');
  root.className = `screen screen-${name}`;
  document.getElementById('stage').replaceChildren(root);

  const me = (current = {});
  const unmount = screen.mount(root, params, app);
  // mount() may itself call go(): then this screen is already gone, so clean it up now.
  if (current === me) me.unmount = unmount;
  else unmount?.();
}
