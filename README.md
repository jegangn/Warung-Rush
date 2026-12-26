# Warung Rush

A Malaysian cooking game for the browser. You take over your grandfather's stall and cook through 5 venues and 40 days: read the dockets, build each dish the way it is really made, keep the batch food fresh and the kitchen clean. There is also a shop, a recipe book with practice mode, an endless mode per venue and a relaxed mode where customers never lose patience.

Customers stand at the serving hatch and react to the wait and to the food: happy, sad or angry. Rush hours fill the queue behind them; clear one without losing or failing an order and it pays a bonus into the tips. A medal on the last day brings a letter from Tok Wan with your career totals. You can read it again from the title screen, and every day stays open for more cooking.

Tok Wan also leaves a note the first time you open each place on the map. There are 24 trophies to earn, pinned on a board next to your career records (from the title screen or the map), and How to Play explains the kitchen on six cards, from the title screen or the pause menu.

The 30 customers remember you. Serve one happily often enough and they become a regular with up to three hearts: they tip more, and the Regulars book shows who they are and what they like to eat. Perfect plates earn a dish up to three stars, and each star raises its price by 5%.

Three days with a medal open the Daily Special, a slate on the map with one new shift every calendar day. Tok Wan picks the place, the twist and the menu, and every try that day is the same shift. A medal pays an extra envelope of RM 25, 50 or 75, and the game counts how many days in a row you have won one.

It is made for an iPad held sideways, and works with a mouse, a keyboard or a phone in landscape. All pictures are made in code. Most sounds are public-domain recordings, listed in [CREDITS.md](CREDITS.md); the rest are made in code. There is no build step and nothing to install.

## Run it

Serve the folder with any static web server and open the address it prints:

```
bunx serve .
```

Opening `index.html` as a file does not work, because browsers block modules there. On HTTPS the game also installs as an app and plays offline.

## Test it

| Command | What it does |
|---|---|
| `bun test` | Rules, data, balance, art coverage, saves and the offline file list. Prints a table of ratings and income for every day. |
| `node tools/play.mjs` | Plays six days and today's Daily Special by touch, through every screen from title to shop, in Chromium and WebKit, and fails on any console error. Add `chromium` or `webkit` for one browser. Takes 4 to 7 minutes. |
| `node tools/shot.mjs "gallery.html?ids=nasi,sambal" out.png` | Takes a screenshot of any page. Options are listed at the top of the file. |

`gallery.html` shows every painter. Useful queries: `?ids=a,b`, `?group=prop`, `?compose=1`, `?fx=1`, `?scene=1`. `icon.html` draws the app icon.

| `node tools/fit.mjs` | Checks the stage fits the screen on phones and iPads: at load, after a turn, and when iOS leaves the page zoomed. |
| `node tools/sync.mjs` | Plays out online save between a phone and an iPad against the real handler, with a database in memory. |

The browser tools expect Playwright in `C:/dev/node_modules`.

## Saving

The game saves by itself on the device after every day (`js/app/save.js`, in `localStorage`). Safari clears that after
7 days without play unless the game is on the Home Screen, and a phone and an iPad each have their own copy.

Online save fixes both. In Settings, "Online save" gives a 12-character code; the same code on another device joins
the same game. No account, no password. A save is about 3 KB, one database row per code.

- `js/core/sync.js`: the code, and how two copies of a game merge (best medal per day, every upgrade, money from the
  device played last; "Start over" replaces the game on every device).
- `js/app/cloud.js`: talks to the server; stays off where there is none.
- `server/save-handler.js` and `api/save.js`: the server, a Vercel Function with a Neon Postgres database.

To set the server up once:

1. On vercel.com, import this GitHub repository as a new project (framework "Other", no build command).
2. In the project's Storage tab, add Neon (free plan). It sets `DATABASE_URL` by itself. Redeploy.
3. `https://<project>.vercel.app/api/save` must answer `{"online":true}`.
4. For the GitHub Pages site to use it too, put that address in `REMOTE` in `js/app/cloud.js` and add the site to
   `connect-src` in `index.html`.

The table is created on first use.

## Files

```
index.html, css/        page shell and styles
js/main.js              start-up
js/app/                 screen router, save file, 1600x900 stage scaling
js/core/                game rules: service (one day), grading, progress, trophies, bot. No browser code, seeded random
js/data/                dishes, ingredients, batches, venues, days, upgrades, technique cards, trophies
js/art/                 paint toolkit, registry, effects, composition; painters/ holds the pictures
js/audio/               sound engine
audio/                  recordings; the engine makes its own version of any that is missing
js/ui/screens/          one file per screen
js/ui/kitchen/          parts of the kitchen screen
sw.js, manifest.json    offline play and install
tests/, tools/          tests and developer tools
docs/                   design, plan and the list of art ids
```

After adding, moving or removing a module, stylesheet, icon or recording, run `node tools/precache.mjs`. It updates the offline file list in `sw.js`, and a test fails if you forget. When you release, also raise the version in `CACHE` at the top of `sw.js`.

## How the art works

- A **painter** is a function `(ctx, s, o)` that draws one thing, seen from above, centred on (0, 0) in a box of side `s`. It is registered under an id: `register('timun', (ctx, s, o) => { ... })`.
- `js/art/paint.js` is the toolkit: organic shapes, gradients, noise, shadows, gloss. `painters/exemplars.js` sets the style, so read it first. Light comes from the top left. Do not use `ctx.filter`.
- `o.d` is doneness (0 raw, 1 perfect, 2 burnt). `o.level` and `o.amount` say how full something is. Use `o.rnd()`, never `Math.random`, so a picture is the same every time.
- `js/art/registry.js` caches painted sprites. `js/art/compose.js` combines them into plates, pans, wells and trays. A missing painter shows as a pink disc.

## Add a dish

1. Add a `dish({ ... })` entry in `js/data/dishes.js`. Its stages are `pan` or `put` (add ingredients), `cook`, `fill`, `taps` and `timing`. Copy a similar dish.
2. Give `plating` one `[x, y, size]` for everything that can land on the plate, special requests included. Order in the list is draw order.
3. Add new ingredients to `js/data/ingredients.js` (or `batches.js` for food held in a well), and list them in `docs/art-ids.md`.
4. Paint every new ingredient and cooked result in `js/art/painters/`, and check them in the gallery.
5. If the dish is not a shop purchase (`premium`), make it required on a day at its venue in `js/data/days.js`.
6. Run `bun test`. The data tests name any rule the dish breaks, and the balance table shows its effect on the days.
