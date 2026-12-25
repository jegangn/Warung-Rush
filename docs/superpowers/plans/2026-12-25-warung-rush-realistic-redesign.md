# Warung Rush Realistic Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task.

**Goal:** Replace the emoji game with a complete, realistic-looking Malaysian cooking game: 5 venues, 40 days, ~36 dishes, code-painted top-down kitchen.

**Architecture:** Static site, native ES modules, no build. Pure deterministic game logic in `js/core` (tested with `bun test`), data in `js/data`, Canvas 2D painters in `js/art`, DOM screens in `js/ui` on a fixed 1600×900 stage scaled to fit, Web Audio in `js/audio`.

**Tech Stack:** HTML, CSS, JavaScript (ES2022 modules), Canvas 2D, Web Audio, `bun test`, Playwright via `tools/shot.mjs` for screenshots.

**Spec:** `docs/superpowers/specs/2026-12-25-warung-rush-realistic-redesign-design.md` — read it first.

## Global Constraints

- No runtime dependencies, no bundler, no CDN except Google Fonts (`Barlow Condensed` 500/600/700, `Barlow` 400/500/600, `Courier Prime` 400/700).
- `ctx.filter` is banned. Blur = `shadowBlur` or gradients.
- No emoji anywhere in the game UI or art. No brand names (no Milo, Maggi, Ramly).
- `js/core/**` and `js/data/**` must not touch `document`, `window`, `localStorage` or import from `js/art`, `js/ui`, `js/audio`. They must import cleanly under bun.
- `js/art/painters/**` must not touch the DOM at import time (registration only), so bun can import them for coverage tests.
- All randomness in core goes through the service's seeded RNG. No `Math.random`, no `Date.now` in core.
- Text: English with Malay kitchen words. Dockets are uppercase.
- Currency `RM 12.50` (two decimals). Dates dd/MM/yyyy.
- Touch first: every tap target ≥ 60 px on a 1024-wide iPad, i.e. ≥ 94 stage px. Pointer Events only (`pointerdown`/`pointerup`/`pointercancel`), never `click` for gameplay.
- Agents: never delete files (`rm`, `del`, `Remove-Item`); move unwanted files to the scratchpad `trash/` folder. Never run `git add`, `git commit`, `git stash`, `git checkout`: the controller commits.
- bun is not on PATH: prefix commands with `export PATH="$HOME/.bun/bin:$PATH";`.
- Screenshot tool: `node tools/shot.mjs "<page>?<query>" <out.png> [--w 1600 --h 900 --wait 800 --webkit --touch --eval "js"]`. Save screenshots to the scratchpad, look at them with Read, keep them ≤ 1500 px on the long side.

## Review Focus

1. **Tab hidden or app backgrounded mid-service.** Expect: the game pauses itself; no time jump on return. Kitchen loop clamps `dt` to 0.1 s and pauses on `visibilitychange` (Task 10 test via `--eval`).
2. **Two fingers at once / very fast taps.** Expect: a hold (fill, chore) survives another finger tapping a tray; `pointercancel` ends holds; no double-serve. Service methods are idempotent per state (Task 3 tests `serve` twice, `fillStop` without start).
3. **Broken or old save in localStorage.** Expect: fresh save, no crash (Task 1 test: garbage string, wrong version, missing fields).
4. **Resize / rotate mid-game.** Expect: stage rescales, canvases redraw, state kept (Task 1 + Task 10 screenshots at 1024×768, 844×390, 1600×900).
5. **Dead ends:** no free bay, no clean plate, empty well, full bin, gas out. Expect: a visible reason and a way out; a day always ends. (Task 3 bot test: every day reaches `phase:'done'` within `duration + 240` simulated seconds, for both bots.)

---

## File Map

```
index.html                  shell: fonts, css, #stage, <script type="module" src="js/main.js">
css/base.css                reset, stage scaling, tokens, buttons, cards        (Task 1)
css/screens.css             meta screens                                        (Task 9)
css/kitchen.css             kitchen overlays                                    (Task 10)
manifest.json  sw.js  icons/                                                    (Task 1, icons Task 11)
gallery.html                dev: every painter                                  (exists)
tools/shot.mjs              dev: screenshots                                    (exists)
tools/play.mjs              dev: scripted full-day run in the browser           (Task 11)
js/main.js                  boot                                                (Task 1)
js/app/router.js save.js stage.js                                               (Task 1)
js/core/rng.js recipe.js grading.js service.js progress.js bot.js               (Task 3)
js/data/appliances.js ingredients.js batches.js dishes.js venues.js days.js upgrades.js customers.js techniques.js index.js   (Task 2)
js/art/paint.js registry.js painters/exemplars.js painters/index.js             (exist)
js/art/painters/surfaces.js vessels.js appliances.js props.js                   (Task 4)
js/art/fx.js compose.js                                                         (Task 4)
js/art/painters/trays_a.js trays_b.js cooked.js                                 (Tasks 6, 7, 8)
js/audio/audio.js                                                               (Task 5)
js/ui/widgets.js                                                                (Task 1)
js/ui/screens/title.js map.js briefing.js receipt.js shop.js recipes.js settings.js   (Task 9)
js/ui/screens/kitchen.js + js/ui/kitchen/*.js                                   (Task 10)
js/ui/kitchen/coach.js                                                          (Task 11)
tests/*.test.js
```

## Contract C1 — Data (`js/data`)

All exports are plain frozen-style objects. `js/data/index.js` re-exports everything.

```js
// appliances.js — exactly these six ids
export const APPLIANCES = {
  wok:     { id:'wok',     name:'Wok',      art:'appliance_wok',     perfectWindow:2.5, okWindow:2.5, cueWindow:1.8, gas:true,  pullVerb:'Angkat' },
  fryer:   { id:'fryer',   name:'Kuali Goreng', art:'appliance_fryer', perfectWindow:3,  okWindow:3,   cueWindow:1.8, gas:true,  pullVerb:'Angkat' },
  grill:   { id:'grill',   name:'Pemanggang', art:'appliance_grill',  perfectWindow:3,   okWindow:3,   cueWindow:2,   gas:false, pullVerb:'Angkat' },
  griddle: { id:'griddle', name:'Kuali Leper', art:'appliance_griddle', perfectWindow:2.5, okWindow:2.5, cueWindow:1.8, gas:true, pullVerb:'Angkat' },
  pot:     { id:'pot',     name:'Periuk',   art:'appliance_pot',     perfectWindow:4,   okWindow:4,   cueWindow:2,   gas:true,  pullVerb:'Angkat' },
  steamer: { id:'steamer', name:'Pengukus', art:'appliance_steamer', perfectWindow:5,   okWindow:5,   cueWindow:2,   gas:true,  pullVerb:'Angkat' },
};

// ingredients.js
export const INGREDIENTS = { [id]: { id, name:'Taugeh', art: id /* painter id */, source:'tray'|'batch' } };
// For source:'batch', the id is also a key of BATCHES.

// batches.js — food cooked ahead and held in a well
export const BATCHES = { [id]: { id, name:'Sambal Tumis', cookAt:'well'|<applianceId>, cookTime:10, portions:8, freshFor:100,
                                  actions?: [{kind, at}] /* only when cookAt is an appliance */ } };

// dishes.js
export const DISHES = { [id]: {
  id, name:'Mee Goreng Mamak', short:'MEE GORENG', desc:'one line for the recipe book',
  venue:1,                 // venue that unlocks it
  premium: 0 | costRM,     // > 0 = must be bought in the shop
  category:'drink'|'rice'|'noodle'|'bread'|'grill'|'snack'|'soup'|'dessert',
  hot: true|false,         // drinks only: hot drink (rain twist)
  price: 7.5, difficulty: 1..5, patience: 45,
  vessel:'vessel_plate',   // one of the vessel ids in Contract C3
  drink: null | { liquid:[r,g,b], foam:false, ice:false },
  stages: [Stage],
  plating: { [artId]: [x, y, size] },  // -0.5..0.5 from vessel centre, size as a fraction of vessel size; key order = draw order
  mods: [ { id:'pedas', label:'PEDAS', kind:'add'|'remove'|'swap'|'double', stage:0, item:'cili_padi', with?:'x', price?:1 } ],
  trays: [ingredientId],   // ≤ 12, fixed order = fixed tray positions; superset of every item any stage or mod can need
} };

// Stage kinds
{ type:'add',    target:'pan'|'vessel', appliance?:<id> /* required for pan */, items:[ingredientId] }
{ type:'cook',   appliance:<id>, time: 8 /* s to perfect, ≥ 4 */, actions:[{ kind:'toss'|'flip'|'turn'|'stir'|'baste', at:0.4 }], result:<artId> }
{ type:'fill',   liquid:<ingredientId>, label:'Air panas', target:0.8, tol:0.05, rate:0.45 /* level per second */ }
{ type:'taps',   action:'tebar'|'potong'|'tepuk'|'kacau'|'kisar'|'lipat'|'tumbuk', label:'Tebar doh', count:4, result?:<artId> }
{ type:'timing', action:'tarik'|'lipat'|'balik', label:'Tarik!', hits:2, speed:1.1 /* sweeps per second */, zone:0.16 /* half-width, 0..0.5 */ }
```

Data rules (each is a test in `tests/data.test.js`):
- An `add` with `target:'pan'` is immediately followed by a `cook` on the same appliance.
- For every cook action: `at * time + cueWindow(appliance) <= 0.8 * time`. Same for batch actions.
- `plating` has an entry for every art id that can land on the vessel: every vessel-add item (including items mods can add or swap in), every cook `result`, every taps `result`.
- Mods on one dish never share an `item`. `remove`/`swap`/`double` name an item present in that stage. Mod stage is an `add` stage.
- `trays` ⊇ all add items and mod items; every id exists in `INGREDIENTS`; batch ingredients exist in `BATCHES`.
- Every dish is cookable at its own venue: all appliances it uses are in that venue's `bays` (or `extraBays`), and batch `cookAt` too.
- Every drink has `drink` set, a `fill` stage and a drink vessel.

```js
// venues.js — ids 1..5
export const VENUES = [ { id:1, key:'warung', name:'Warung Tok Wan', place:'Kampung Sungai Lui, Selangor', blurb:'...',
  mapPos:[x,y] /* 0..1 on the peninsular map */, bays:['wok','fryer'], extraBays:['wok','fryer'], wells:2,
  unlockPoints:0, counter:'counter_wood', ambience:'morning'|'night'|'seaside'|'kopitiam'|'mamak',
  crowd:{ drink:3, rice:2, noodle:2, snack:1 } /* category weights */ } ];
// unlockPoints: 0, 10, 24, 40, 58.

// days.js — 40 entries, ids 'v1d1'..'v5d8'
export const DAYS = [ { id:'v1d1', venue:1, n:1, title:'Hari Pertama', blurb:'...',
  twist:null|'rain'|'kenduri'|'critic'|'inspector'|'gas'|'festival',
  duration:150, required:['teh_tarik','nasi_lemak'], slots:3 /* menu size incl. required */,
  spawn:[7,10] /* seconds between tickets */, maxTickets:3, rushes:[{at:0.5,len:20}], modChance:0.1, tutorial:true|undefined } ];

// upgrades.js
export const UPGRADES = [ { id, group:'kitchen'|'front'|'staff', name, desc:['level 1 text','level 2 text'], costs:[300,700], art:<artId> } ];
// ids and effects (interpreted by core/progress.js kitchenConfig):
//  bay        +1 bay per level (venue.extraBays[level-1])            2 levels
//  well       +1 holding well per level                               3 levels
//  heatlamp   freshness ×1.25 / 1.5 / 1.75                            3 levels
//  bigpot     +2 portions per batch per level                         3 levels
//  burner     cook time ×0.9 / 0.82 / 0.75 (windows unchanged)        3 levels
//  plates     +4 clean plates per level (base 8)                      2 levels
//  gas        gas lasts ×1.5 / ×2                                     2 levels
//  fans       patience ×1.1 / 1.2 / 1.3                               3 levels
//  tipjar     tips ×1.2 / 1.4 / 1.6                                   3 levels
//  helper     1: washes 1 plate every 4 s. 2: also swaps gas and empties the bin after 3 s   2 levels
export const COSMETICS = [ { id:'counter_marble', kind:'counter'|'plates', name, cost, art } ]; // counter_steel/marble/wood, plates classic/floral/enamel

// customers.js
export const CUSTOMERS = ['Makcik Ros','Uncle Lim','Pak Samad','Aunty Chong','Priya','Raju','Mei Ling','Hafiz','Siti','Amir','Ah Kow','Tok Wan', ...]; // ≥ 24
// techniques.js — one card per stage kind/action, shown the first time it appears
export const TECHNIQUES = { [key]: { title, text } }; // keys: 'add','cook','toss','flip','turn','stir','baste','fill','taps','timing','batch','chores','mods'
```

## Contract C2 — Core (`js/core`)

```js
// rng.js
export function makeRng(seed) → { next():0..1, int(n), pick(arr), weighted([{w,...}]) }

// recipe.js
export function resolveStages(dish, modIds) → Stage[]            // deep copy with mods applied
export function modPrice(dish, modIds) → number
export function appliancesOf(dish, BATCHES) → Set<applianceId>   // incl. batch cookAt appliances
export function batchesOf(dish, INGREDIENTS) → Set<batchId>

// grading.js
export const GRADES = ['sempurna','sedap','bolehlah','gagal'];
export function orderGrade({ grades:['perfect'|'ok'|'bad'], mistakes, raw }) → grade
//   raw → 'gagal'. score = mistakes*2 + bad*2 + ok*1.  0 → sempurna, 1–2 → sedap, 3–5 → bolehlah, ≥6 → gagal
export function payFor(price, grade, vip) → RM       // × 1 / 0.8 / 0.5 / 0, × 3 if vip
export function tipFor(pay, grade, patienceFrac, streak, tipMul, hintsOff) → RM
//   only sempurna/sedap: pay × 0.25 × patienceFrac × (1 + min(streak,10)×0.1) × tipMul × (hintsOff ? 1.15 : 1), rounded to 0.10
export function dayRating(stats) → 0..1               // (sempurna + 0.7 sedap + 0.3 bolehlah) / (served + expired)
export function medalFor(rating) → 0|1|2|3            // ≥0.5 / ≥0.72 / ≥0.9

// progress.js  (takes plain save objects; no storage access)
export function medalPoints(save) → number
export function venueUnlocked(save, venue) → bool
export function dayUnlocked(save, day) → bool         // day 1 of an unlocked venue, or previous day has any medal
export function dishAvailable(save, dish, venue) → bool  // dish.venue ≤ venue.id, appliances fit this venue's kitchen, premium owned
export function kitchenConfig(save, venue) → { bays:[applianceId], wells, freshMul, portionsBonus, cookMul, patienceMul, plates, gasMul, tipMul, helper }
export function applyDayResult(save, dayId, result, mode) → newSave   // adds RM, keeps best medal + rating
export function buy(save, kind:'upgrade'|'dish'|'cosmetic', id) → { ok, save, reason? }

// service.js
export function createService({ day, venue, menu:[dishId], kitchen, mode:'normal'|'santai'|'practice'|'endless', seed, hintsOff:false, data /* the js/data index */ }) → {
  state,                              // see below; read-only for callers
  update(dt), drainEvents(),
  // prep phase
  setWellBatch(wellIndex, batchId|null), open(),
  // tickets
  selectTicket(id),
  addItem(ingredientId) → { ok, reason?:'no_ticket'|'not_add'|'wrong'|'no_bay'|'no_portion'|'no_plate' },
  tapBay(i) → { ok, what:'cue'|'pull'|'start'|'bin'|'too_early'|'none', grade? },
  fillStart(), fillStop() → { ok, grade? },
  tap() → { ok, done },
  hit() → { ok, grade?, done },
  serve(id?) → { ok, grade?, pay?, tip? },
  binWork(id?) → { ok },
  // wells and chores
  startBatch(wellIndex, batchId) → { ok, reason?:'busy'|'no_bay' },
  binWell(wellIndex) → { ok },
  choreStart(kind:'plates'|'gas'|'bin'), choreStop(),
  finish()                            // practice/endless: end now
}
```

State shape:

```js
state = {
  phase:'prep'|'open'|'closing'|'done', t, duration, rush:false, twist, mode,
  tickets:[{ id, no, dishId, mods:[modId], customer, table, vip:false,
             patience, patienceMax, stages:[Stage], stageIndex,
             status:'new'|'working'|'needs_bay'|'cooking'|'ready',
             need:[ingredientId], added:[ingredientId],        // current add stage
             bay:null|index, vessel:[{ art, d }],              // what is on the plate so far (d = doneness of cooked items, else 1)
             fill:null|{ level, filling }, taps:0, timing:null|{ pos /* 0..1 marker */, hits },
             mistakes:0, grades:[], raw:false, hasPlate:false }],
  selected:null|id,
  bays:[{ type, item:null|{ ticketId:null|id, wellIndex:null|i, contents:[artId] /* raw things in the pan */, result:artId|null,
                             t, time, d /* 0..2 */, state:'loading'|'cooking'|'burnt',
                             zone:'raw'|'under'|'perfect'|'over'|'burnt',
                             actions:[{ kind, at, status:'pending'|'active'|'perfect'|'ok'|'missed' }],
                             cue:null|{ kind, left, total } } }],
  wells:[{ batchId:null|id, state:'empty'|'cooking'|'ready'|'stale', t, time, portions, portionsMax, fresh, freshMax }],
  chores:{ plates:{ clean, dirty, max }, gas:{ level /* 0..1 */ }, bin:{ level, max:6 }, active:null|{ kind, progress } },
  stats:{ served, sempurna, sedap, bolehlah, gagal, expired, earnings, tips, fines, streak, bestStreak },
  result:null|{ rating, medal, earnings, tips, fines, total, stats }   // set when phase becomes 'done'
}
```

Rules:
- **Phases.** `prep`: only `setWellBatch` (well becomes `ready`, full, fresh) and `open`. `open` for `duration` seconds with spawning, then `closing` (no spawns) until the rail is empty, then `done` and event `day_end`. Practice: one ticket of the dish at a time, respawn 1 s after serve, no patience, no chores drain, ends on `finish()`. Endless: no duration; spawn gap shrinks 3% per served order (floor 45% of start); ends when `gagal + expired >= 3`.
- **Spawning.** First ticket at t = 2 s. Then gaps uniform in `day.spawn`, × 0.55 during a rush, never above `day.maxTickets` on the rail. Dish picked from `menu` by `venue.crowd[category]` weight; twist `rain` triples weight of `hot` drinks and soups; `festival` shrinks gaps × 0.85. With chance `day.modChance` a ticket gets 1 mod, with `modChance²` 2 mods (no shared item). `kenduri`: at 35% and 70% of the day, 3 tickets spawn at once (may exceed `maxTickets`). `critic`: one ticket at 50% is `vip` (patience × 0.8, pay × 3; any grade but sempurna counts as gagal in stats). `gas`: gas drains × 2. `inspector`: while the bin is full or `plates.clean === 0 && plates.dirty > 0` for 10 s, fine RM 10 and repeat every 10 s (event `fine`).
- **Patience.** `dish.patience × kitchen.patienceMul`, drains 1/s in `open` and `closing`, not in santai/practice. At 0 → ticket removed, `expired++`, streak 0, any bay it holds becomes free (contents binned), event `ticket_expired`.
- **Plates.** The first successful action on a ticket (`addItem`, `tap`, `fillStart`, `hit`, bay start) takes one clean plate; none → `reason:'no_plate'` and event `plates_out`. Serving returns it dirty 12 s later; `binWork` and expiry return it dirty at once. Chore `plates`: washing takes `max(1, 0.4 × dirty)` seconds of hold, then all clean.
- **Add stage.** `addItem` on the selected ticket: item in `need` → moves to `added` (batch item also needs a `ready` well with portions, which loses one; else `no_portion`). Item not in `need` → `mistakes++`, event `wrong_item`, `reason:'wrong'`. Pan target: the first add reserves the first free bay of that appliance (`no_bay` if none) and items show in `bay.item.contents`, bay state `loading`. When `need` is empty the stage completes (grade perfect); pan → the following cook stage starts at once.
- **Cook stage.** If the ticket holds no bay (stage did not follow a pan add): status `needs_bay`; `tapBay(i)` on a free bay of the right type with this ticket selected starts it: everything on the vessel moves into the bay (`contents`) and the vessel is emptied. Timeline with `T = stage.time × kitchen.cookMul` and the appliance windows `pw`, `ow`: `t < 0.8T` raw, `< T` under, `≤ T+pw` perfect, `≤ T+pw+ow` over, after that burnt. `d = t/T` up to 1, then `1 + (t−T)/(pw+ow)`. Each action opens a cue at `at×T` for `cueWindow` seconds: tap in the first 60% → perfect, rest → ok, not tapped → `missed` (grade bad), cooking continues. `tapBay`: active cue → perform it; else zone raw → `too_early` (nothing happens); under → pull, grade ok; perfect → pull, grade perfect; over → pull, grade ok; burnt → bin (bay freed, bin +1, ticket restarts at stage 0 with an empty vessel, keeps its mistakes, grade bad recorded). Pull puts `{ art: stage.result, d }` on the vessel and frees the bay. A lit bay with gas at 0 stops cooking (t frozen) until gas is swapped.
- **Fill.** Level rises `rate` per second between `fillStart` and `fillStop`. On stop: `|level−target| ≤ tol` perfect, `≤ 2×tol` ok, else bad. Level reaching 1.08 stops by itself: bad. One attempt.
- **Taps.** `count` calls of `tap()` finish it, grade perfect. `result` (if any): when the previous stage was `cook` or `taps` and the vessel is not empty it replaces the vessel's last item (keeping its `d`); otherwise it is appended with `d` 1.
- **Timing.** Marker `pos` sweeps 0→1→0 at `speed` sweeps/s while the ticket is at this stage (also when not selected). `hit()`: `|pos−0.5| ≤ zone` perfect, `≤ 2×zone` ok, else bad. Each hit is recorded as its own grade; after `hits` hits the stage ends.
- **Ready and serve.** After the last stage: status `ready`. `serve` grades (Contract grading), pays, tips, updates stats and streak, removes the ticket. Calling `serve` on a ticket that is not ready returns `{ok:false}`.
- **binWork.** Frees the ticket's bay (contents binned), bin +1, restart at stage 0, vessel emptied, `mistakes` kept. Bin full (`level ≥ max`) → `{ok:false}` and event `bin_full`. Chore `bin`: 1.5 s hold.
- **Wells.** `startBatch`: `cookAt:'well'` → well `cooking` for `cookTime × cookMul`, then `ready` with `portions + portionsBonus`, `fresh = freshFor × freshMul`. `cookAt` appliance → needs a free bay (`no_bay`); the bay cooks it like a cook stage (pull in the window; grade ignored but burnt = binned, well stays empty); pulled → well `ready`. `fresh` counts down only while `ready`; at 0 → `stale` (portions unusable) until `binWell` (bin +1). Portions 0 → `empty`, event `well_empty`.
- **Gas.** Level −`1/150` per second per bay whose appliance has `gas:true` and is cooking, ÷ `kitchen.gasMul`. Events `gas_low` at 0.15, `gas_out` at 0. Chore `gas`: 2 s hold → level 1.
- **Helper.** Level 1: every 4 s washes one dirty plate. Level 2: also refills gas 3 s after `gas_out` and empties a full bin after 3 s.
- **Events** (`drainEvents` returns and clears): `ticket_new`, `ticket_expired`, `served{grade,pay,tip,id,dishId}`, `item_added`, `wrong_item`, `stage_done{grade}`, `cook_start{bay}`, `cue{bay,kind}`, `cue_hit{bay,grade}`, `cue_missed{bay}`, `pulled{bay,zone}`, `burnt{bay}`, `binned`, `batch_ready{well}`, `batch_stale{well}`, `well_empty{well}`, `gas_low`, `gas_out`, `plates_out`, `bin_full`, `chore_done{kind}`, `rush_start`, `rush_end`, `fine`, `closing`, `day_end{result}`.

```js
// bot.js — headless player
export function runBot(service, { tapDelay:0.35, reaction:0.3, mistakeRate:0, maxSeconds }) → result
// Steps the service at dt = 0.05. Policy: keep wells stocked for the menu, do chores when needed, react to cues first,
// pull in the perfect window, otherwise advance the ticket with the least patience. One action per tapDelay.
```

## Contract C3 — Art (`js/art`)

Exists: `paint.js` (toolkit), `registry.js` (`register(id, fn, info)`, `paint`, `sprite`, `drawSprite`, `has`, `ids`, `info`), `painters/exemplars.js` (the art bible: read it before painting anything).

Painter ids:
- **Surfaces:** `counter_steel` ✔, `counter_marble`, `counter_wood`, `board_wood` ✔, `tray_steel` ✔, `rail_steel`, `tile_wall`.
- **Vessels:** `vessel_leaf_plate` ✔, `vessel_plate`, `vessel_bowl`, `vessel_glass_mug` ✔, `vessel_cup_saucer`, `vessel_tall_glass`, `vessel_basket`, `vessel_paper`, `vessel_steel_tray`, `vessel_dessert_bowl`, `vessel_oval_plate`. Drink vessels (`glass_mug`, `cup_saucer`, `tall_glass`, `dessert_bowl`) take `o.liquid [r,g,b]`, `o.level`, `o.foam`, `o.ice`. Plates take `o.variant` = plate cosmetic id.
- **Appliances:** `appliance_wok` ✔, `appliance_fryer`, `appliance_grill`, `appliance_griddle`, `appliance_pot`, `appliance_steamer`, `well_bain`.
- **Props:** `prop_sink` (o.amount = dirty plates 0..1), `prop_gas` (o.level), `prop_bin` (o.level), `prop_bell`, `prop_plates` (o.amount), `prop_docket_clip`.
- **Food:** one painter per `INGREDIENTS[..].art`, per cook `result`, per taps `result`. Cooked results react to `o.d`. Batch foods react to `o.amount`.

```js
// fx.js
export function createFx() → { steam(x,y,strength), smoke(x,y,strength), spark(x,y), splash(x,y,color), update(dt), draw(ctx), clear() }
export function drawFlame(ctx, x, y, r, time, level)        // animated gas flame ring under a pan
export function drawEmbers(ctx, x, y, w, h, time, level)    // charcoal glow
export function drawBubbles(ctx, x, y, r, time, strength, color)   // frying oil / boiling
export function drawPour(ctx, x0, y0, x1, y1, color, time)  // liquid stream

// compose.js
export function drawVessel(ctx, dish, x, y, s, { items:[{art,d}], level, foam, plates /* cosmetic id */ })
export function drawBay(ctx, bay, appliance, x, y, s, time, { lit })   // appliance + contents (loading: raw items scattered; cooking: result at d) + live fx
export function drawWell(ctx, well, x, y, s)
export function drawTray(ctx, ingredientId, x, y, s, { empty })
export function dishIcon(dish, s) → canvas    // finished dish with every default item, for menus and the recipe book
```

## Contract C4 — App shell (`js/app`, `js/ui`)

```js
// stage.js: #stage is 1600×900, scaled with CSS transform to fit the viewport, letterboxed. Portrait → rotate overlay.
export function initStage() ; export function stageScale() → number
// save.js: key 'warung-rush-2-save'
export function loadSave() → save ; export function writeSave(save) ; export function resetSave() → save ; export function defaultSave() → save
// save = { v:1, rm:0, medals:{[dayId]:{medal,rating,santai}}, upgrades:{[id]:level}, dishes:[premiumIds], cosmetics:{counter,plates,owned:[]},
//          settings:{sfx:1,music:1,santai:false,hints:true,lefty:false}, seen:{techniques:[],intro:[]}, endless:{[venueId]:best}, lastMenu:{[dayId]:[dishIds]} }
// router.js
export function registerScreen(name, { mount(root, params, app) → unmount }) ; export function go(name, params)
// app = { go, save (live object), commit(save) /* write + replace */, audio }
// widgets.js
export function el(tag, attrs, ...children) ; export function onTap(node, fn) /* pointerup inside, with press feedback + audio tick */ ; export function rm(n) → 'RM 12.50'
export function canvasEl(w, h) → { canvas, ctx } /* dpr-aware, logical size w×h */
```

Screens: `title`, `map`, `briefing {dayId}`, `kitchen {dayId, menu} | {practice:dishId} | {endless:venueId}`, `receipt {dayId, result, mode}`, `shop`, `recipes`, `settings`.

```js
// audio.js
export function createAudio() → { unlock(), setVolumes({sfx,music}), play(name, opts?), loop(name, level 0..1) /* sizzle, fry, boil, grill, rain, crowd, fan */, music(on), stopAll() }
// one-shots: tap, wrong, add, chop, pour, tarik, toss, flip, sizzle_in, pull, burnt, bell, docket, serve_sempurna, serve_sedap, serve_bolehlah, serve_gagal, expire, coin, buy, wash, gas, bin, rush, medal, page, ignite
```

---

## Tasks

Waves: **Wave 1** = Tasks 1–5 in parallel. **Wave 2** = Tasks 6–10 in parallel. **Wave 3** = Task 11, then Task 12.

### Task 1: App shell

**Files:** create `index.html`, `css/base.css`, `js/main.js`, `js/app/{stage,save,router}.js`, `js/ui/widgets.js`, `sw.js`, `manifest.json`, `.gitignore`, `package.json`, `tests/save.test.js`, stub screens `js/ui/screens/*.js` (each shows its name and buttons to the others so navigation can be tested; `kitchen.js` stub too).

**Interfaces:** produces Contract C4 (except audio).

- Replace the old `index.html` completely. CSP meta: `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'`.
- `css/base.css`: tokens (see Task 9 design language), `#stage{width:1600px;height:900px;transform-origin:0 0}`, `touch-action:none`, no scroll/zoom/selection/callout, safe-area aware letterbox, rotate overlay in portrait.
- `stage.js`: rescale on `resize` and `orientationchange`; dispatches `stage:resize` on `window`.
- `save.js`: `loadSave` never throws: bad JSON, wrong `v`, missing fields → merged over `defaultSave()`.
- `sw.js`: cache name `warung-rush-2-v1`. Network-first for navigations and `.js/.css/.json` (fall back to cache offline), cache-first for fonts and icons. `skipWaiting` + `clients.claim`. Registered from `main.js` only on `https:`.
- `manifest.json`: name "Warung Rush", landscape, standalone, theme `#1b1d1f`.
- `.gitignore`: `node_modules/`, `.superpowers/`. `package.json`: `{ "name":"warung-rush", "private":true, "type":"module", "scripts":{ "test":"bun test" } }`.
- Tests (`tests/save.test.js`, with a fake `localStorage` injected via `globalThis`): garbage string → default; `{v:0}` → default; partial save keeps known fields and fills the rest; `writeSave` then `loadSave` round-trips.
- Verify: `bun test tests/save.test.js` passes. Screenshots at 1600×900, 1024×768, 844×390 show the title stub scaled and centred; 390×844 shows the rotate overlay. No console errors.

### Task 2: Game data

**Files:** create everything in `js/data/`, `tests/data.test.js`.

**Interfaces:** produces Contract C1 exactly. Consumes nothing.

- Dishes: the spec's venue table, 34–38 dishes. Every stage kind is used by at least 4 dishes; every appliance by at least 3. Each venue introduces at least one new technique. Each dish has 2–4 mods that a Malaysian customer would really say (KURANG MANIS, TAK NAK TAUGEH, TAMBAH TELUR MATA, PEDAS, SAMBAL LEBIH, KUAH BANJIR, AIS KURANG, BUNGKUS is not a mod).
- Follow real methods. Worked examples to match in spirit:
  - **Teh Tarik:** add→vessel [teh_pekat, susu_pekat]; fill air_panas 0.8; timing tarik hits 2. Mods: KURANG MANIS (swap susu_pekat→susu_cair), TEH O (remove susu_pekat), TEH HALIA (add halia).
  - **Mee Goreng Mamak:** add→pan wok [bawang_putih, mee_kuning, sos_mee, tauhu, taugeh, telur]; cook wok 8 s, toss at 0.3 and 0.55, result mee_goreng; add→vessel [limau, bawang_goreng].
  - **Nasi Lemak:** add→vessel [nasi, sambal, telur_rebus, timun, kacang_bilis]. nasi and sambal are batches. Mods: TAMBAH AYAM (add ayam_goreng, a fryer batch, +RM 4), SAMBAL LEBIH (double sambal), TAK NAK TIMUN.
  - **Roti Canai:** taps tebar ×4 (result roti_doh); cook griddle 6 s, flip at 0.45, result roti_canai; taps tepuk ×2; add→vessel [kuah_dal]. Mod: KUAH KARI (swap kuah_dal→kuah_kari), KUAH BANJIR (double).
  - **Satay:** add→pan grill [satay_ayam ×1 item]; cook grill 9 s, turn at 0.3, baste at 0.55, result satay_masak; add→vessel [kuah_kacang, nasi_impit, timun_bawang].
- Limits: ≤ 95 ingredient ids, ≤ 16 batches, ≤ 12 trays per dish. Reuse ingredients across dishes.
- `plating` for every dish laid out so the plate looks composed, not stacked in the centre (see how `gallery.html?scene=1` places nasi lemak).
- Prices RM 2–18, harder = dearer. Patience 28–75 s. Day durations 150 s (v1d1) rising to 300 s (v5d8). `spawn` from [8,11] down to [3.5,5.5]. `maxTickets` 3 → 7. Each venue's day 8 is twist `festival`; each venue has at least one of rain/kenduri/critic/inspector/gas from venue 2 on; venue 1 days 1–3 have no twist. `v1d1` is `tutorial:true`, required teh_tarik + nasi_lemak, slots 2.
- Upgrade costs: cheapest RM 150, dearest RM 3,000; all upgrades + premium dishes + cosmetics total RM 11,000–13,000.
- Day titles and blurbs: short, warm, local (e.g. "Hujan Lebat", "Kenduri Kahwin Kak Long", "Pengkritik Makanan Datang").
- Tests: every rule under Contract C1, plus: ids unique; 40 days, 8 per venue; `required.length ≤ slots`; required dishes belong to venue ≤ the day's venue; at least one drink among each day's available dishes.
- Verify: `bun test tests/data.test.js` passes. Print a table (dish, venue, price, stages) and the list of all art ids needed (ingredient arts, cook results, taps results) into `docs/art-ids.md`: Wave 2 painters work from it.

### Task 3: Core logic

**Files:** create `js/core/{rng,recipe,grading,service,progress,bot}.js`, `tests/{recipe,grading,service,progress,bot}.test.js`, `tests/fixtures.js` (a tiny data set shaped like Contract C1: 2 venues, 3 days, 5 dishes covering all five stage kinds, 2 batches, one of them `cookAt:'fryer'`).

**Interfaces:** consumes Contract C1 shapes (through the `data` argument, never by importing `js/data`). Produces Contract C2 exactly.

- TDD, one behaviour per test. Minimum test list:
  - recipe: add/remove/swap/double mods; `resolveStages` does not mutate the dish.
  - grading: the score table; pay table; tip rounding to 0.10; `dayRating` with expired orders; medal thresholds at 0.5/0.72/0.9 exactly.
  - service: prep→open→closing→done; spawn cap; patience expiry frees the bay; wrong item counts a mistake; pan add reserves a bay and `no_bay` when full; cook zones at 0.5T, 0.9T, T+1, T+pw+1, burnt; cue perfect/ok/missed; `too_early` changes nothing; fill perfect/ok/bad/overflow; taps; timing; serve pays and removes; `serve` twice → second `{ok:false}`; `fillStop` without start → `{ok:false}`; binWork; bin full; batch on well and on fryer; stale well; portions run out → `no_portion`; plates run out → `no_plate`, washing restores; gas out freezes cooking, swap resumes; helper levels; each twist; santai never expires; practice respawns; endless ends at 3 lost; same seed → same ticket sequence.
  - progress: medal points; unlock thresholds; `kitchenConfig` per upgrade level; `buy` fails without money and at max level; `applyDayResult` keeps the best medal.
  - bot: on every fixture day both bots reach `phase:'done'` within `duration + 240` s; the skilled bot (defaults) earns medal 3 on the fixture days.
- Verify: `bun test tests/recipe.test.js tests/grading.test.js tests/service.test.js tests/progress.test.js tests/bot.test.js` all pass.

### Task 4: Art system — surfaces, vessels, appliances, props, effects, composition

**Files:** create `js/art/painters/{surfaces,vessels,appliances,props}.js`, `js/art/{fx,compose}.js`; modify `js/art/painters/index.js` (add imports), `gallery.html` (add `?fx=1` live effects demo and `?compose=1` demo that draws a bay in each state and a well in each state using inline sample data).

**Interfaces:** consumes `paint.js`, `registry.js`. Produces every non-food id in Contract C3 and `fx.js`/`compose.js` exactly.

- Read `js/art/paint.js` and `js/art/painters/exemplars.js` first; match their quality and structure. Look at `gallery.html?scene=1` to see the bar.
- Appliances: each must read instantly as the real thing from above. Fryer: steel tank of amber oil with a wire basket. Grill: long charcoal trough with glowing embers under a wire rack. Griddle: thick round black tawa with oil sheen. Pot: tall stock pot, broth surface. Steamer: stacked bamboo or steel steamer with a perforated tray, lid off. `well_bain`: steel insert sitting in a bain-marie frame.
- `drawBay` for a `loading` bay scatters each raw ingredient sprite at seeded positions inside the pan; for `cooking` it draws the `result` painter at `d` and adds live effects scaled by heat (flame ring for gas appliances via `drawFlame`, embers for the grill, bubbles for fryer/pot, steam for steamer/pot); `burnt` adds dark smoke.
- `drawVessel` draws the vessel then `items` in `dish.plating` key order at their plating slots; items not in `plating` fall back to a ring layout. Drinks pass `level`/`foam`/`liquid`/`ice` to the vessel painter and draw plated items (lime slice, ice) on top.
- Performance: static pictures come from `sprite()`; only flames, bubbles, steam, smoke, pour are drawn per frame. `fx` caps at 220 particles.
- Verify by screenshot and by eye, in both Chromium and `--webkit`: `gallery.html?group=surface`, `?group=vessel`, `?group=appliance`, `?group=prop`, `?fx=1`, `?compose=1`. Fix anything that looks flat, cartoonish or unreadable. Report the screenshot paths.

### Task 5: Audio

**Files:** create `js/audio/audio.js`, `audio-test.html` (dev page: a button per sound and a slider per loop).

**Interfaces:** produces `createAudio()` from Contract C4.

- Web Audio only, everything synthesised: filtered noise for sizzle/fry/boil/rain/fan, short envelopes for taps and chops, bell = two detuned sine partials with long decay, docket printer = burst of ticks, crowd = band-passed noise with slow random swells, pour = noise with rising band-pass.
- `loop(name, level)` cross-fades to the level over 150 ms; level 0 stops the source.
- Music: a slow, soft pentatonic loop (plucked tone + low pad), 60–70 bpm, seeded so it does not repeat exactly; quiet by default (gain ≤ 0.12).
- `unlock()` resumes the context on the first user gesture; every method is a safe no-op before that and when `AudioContext` is missing.
- Master limiter (DynamicsCompressor) so stacked sounds never clip.
- Verify: `node tools/shot.mjs audio-test.html <out.png> --eval "window.selfTest()"` where `selfTest()` creates the audio, calls every one-shot and loop once and returns the list of names that threw (must be empty).

### Tasks 6, 7, 8: Food painters

**Files:** create `js/art/painters/trays_a.js` (Task 6), `trays_b.js` (Task 7), `cooked.js` (Task 8); each adds its import to `js/art/painters/index.js`; create `tests/art-coverage.test.js` (Task 8).

**Interfaces:** consumes `paint.js`, `registry.js`, `docs/art-ids.md`. Produces a painter for every food art id.

- Split: Task 6 = raw/tray ingredient ids A–L (alphabetical by id), Task 7 = M–Z, Task 8 = every cook `result`, taps `result` and batch food. Ids already painted in `exemplars.js` are skipped.
- Every painter: seeded, centred, fits its box, one drop shadow via `layer()`, reads at 90 px (tray size) and at 300 px (plate size). Cooked results react to `o.d` (0 raw, 1 perfect, 2 burnt) with a visible, appetising peak at 1. Batch foods react to `o.amount`.
- Real appearance first: look at how the dish actually looks (char kuey teow is flat dark-glazed ribbons with cockles and chives; roti canai is a golden disc with spiral flaky layers and brown blisters; kuah kacang is a coarse orange-brown sauce with oil at the edge).
- Group in the registry: `group:'tray'` or `group:'cooked'`.
- Task 8 test (`tests/art-coverage.test.js`): import `js/art/painters/index.js` and the data; assert `has(id)` for every ingredient art, cook result, taps result, vessel, appliance art and upgrade/cosmetic art.
- Verify by screenshot and by eye in Chromium and `--webkit`: `gallery.html?group=tray` / `?group=cooked`. Any painter that looks like a coloured blob is not done. Report the screenshot paths.

### Task 9: Meta screens

**Files:** create `css/screens.css`, `js/ui/screens/{title,map,briefing,receipt,shop,recipes,settings}.js` (replace the stubs); modify `index.html` (css link).

**Interfaces:** consumes C1 data, C2 `progress.js`, `grading.js`, C3 `sprite`/`dishIcon`/`paint`, C4 shell and audio.

- Use the `ui-ux-pro-max` skill for the UI work.
- Design language: real kitchen objects, no generic app chrome. Backgrounds are painted surfaces (canvas, from the art registry). Title = enamel signboard over a lit warung counter with a few finished dishes. Map = printed road map of Peninsular Malaysia pinned to a cork board, a pin per venue, medal tally per venue, day list for the chosen venue as a paper list. Briefing = a clipboard: day title, twist note, crowd forecast bars, required dishes stamped "WAJIB", pick the rest from dish cards (dish picture, price, difficulty dots, equipment needed), "MULA" button. Receipt = thermal paper slip printing line by line, medal stamped at the end. Shop = supplier catalogue with tabs Kitchen / Front / Staff / Dishes / Look. Buku Resipi = notebook: dish picture left, stages right in order with ingredient pictures, special requests, "LATIHAN" button. Settings = simple panel.
- Tokens: steel `#1b1d1f` / `#2a2d30` / `#3a3e42`, paper `#f4efe4`, ink `#22201c`, signal red `#c8102e`, turmeric `#e0a526`, pandan `#3f8f4a`. Barlow Condensed for headings, Barlow for body, Courier Prime for dockets and the receipt.
- Flow: title → map → briefing → kitchen → receipt → (next day | map | shop). Briefing remembers the last menu per day (`save.lastMenu`). Receipt applies `applyDayResult` once and commits the save. Locked venues show the points still needed.
- Menu rules: required dishes fixed; total = `day.slots`; at least one drink; only `dishAvailable` dishes.
- Settings: sfx and music sliders, Santai switch, recipe hints switch (off = +15% tips), left-handed switch, reset save (two-step confirm, in-page, no `confirm()`).
- Verify by screenshot at 1600×900 and 1024×768 for every screen (use `--eval` to seed a mid-game save and navigate), in Chromium and `--webkit`. No console errors. Report the screenshot paths.

### Task 10: Kitchen screen

**Files:** create `css/kitchen.css`, `js/ui/screens/kitchen.js` (replace stub), `js/ui/kitchen/{scene,tickets,trays,board,hud,input}.js`; modify `index.html` (css link).

**Interfaces:** consumes C1, C2 `createService` + `kitchenConfig`, C3 `compose.js` + `fx.js` + registry, C4 shell and audio.

- Layout on the 1600×900 stage: ticket rail y 0–170 (dockets 190×150, HUD at x 1410–1600: clock, RM today, streak, pause); cook line y 170–520 (bays evenly spaced, appliance drawn at ~230 px, doneness ring, cue badge); bottom row y 520–900: wells and chores x 0–400, work board x 400–1000 (vessel ~330 px, stage panel, bell, bin button), trays x 1000–1600 (4×3 grid). `settings.lefty` mirrors the bottom row.
- One full-stage canvas draws counter, rail, bays, wells, props, board, vessel and effects every frame from `service.state` (static parts cached). DOM overlays: dockets, tray buttons (transparent hit areas with name + hotkey label over canvas-drawn trays), HUD, stage panel, well menu, pause menu.
- Loop: `requestAnimationFrame`, `dt` clamped to 0.1 s, `service.update(dt)`, drain events → audio + fx + floating feedback ("SEMPURNA +RM 8.00"), then render. Pause on `visibilitychange` and on the pause button (resume / restart / quit to map).
- Prep phase: wells show "choose" slots; a list of the batches this menu needs; "BUKA KEDAI" starts service.
- Dockets: number, table, customer, dish `short`, mods in bold red, patience strip (green → turmeric → red), selected state, "READY" state; VIP dockets gold-edged. New dockets slide in with the printer sound.
- Stage panel per stage kind: add = needed items as small pictures ticking off (hidden when `settings.hints` is off); cook = "on the wok" pointer to the bay; fill = vertical gauge with target band, hold-to-pour button, live pour stream; taps = big tap button with count; timing = sweeping marker over a zone bar, tap button.
- Bays: tap anywhere on the bay. Cue badge shows the action name (TOSS, FLIP, TURN, STIR, BASTE) with a shrinking ring; done-window ring turns green; over = turmeric; burnt = smoke, "BUANG" label.
- Wells: portions as pips, freshness bar; tap an empty/stale well → menu of this menu's batches → `startBatch`; cooking shows progress.
- Chores: sink, gas, bin are hold buttons with a progress ring; they pulse when needed.
- Keyboard: 1–7 select ticket, tray hotkeys Q W E R / A S D F / Z X C V, Space = context action (tap / hit / hold-to-fill / serve when ready), Enter = serve, B = bin work, P = pause.
- Feedback: wrong item shakes the tray and flashes red; no free bay / no plate / no portion shows a short reason toast near the cause.
- End of day → `app.go('receipt', { dayId, result, mode })`. Practice mode has an "End practice" button → recipes. Endless → receipt with endless score.
- Debug hook for tests: `window.__kitchen = { service, bot(opts) }` where `bot` drives the live service with `runBot`-style actions at real speed × `opts.speed`.
- Verify: screenshots of prep, mid-service with 4 tickets and 2 bays cooking, a fill stage, a timing stage, a burnt bay, pause menu, at 1600×900 and 1024×768, Chromium and `--webkit`. `--eval` a bot run of `v1d1` at speed 20 to `day_end` with no console errors, and a run where `document.dispatchEvent(new Event('visibilitychange'))` with `document.hidden` stubbed true pauses the loop. Report the screenshot paths.

### Task 11: Tutorial, technique cards, balance, PWA assets

**Files:** create `js/ui/kitchen/coach.js`, `tools/play.mjs`, `tests/balance.test.js`, new `icons/*.png`; modify `js/ui/screens/kitchen.js`, `sw.js` (asset list), `js/data/*` (tuning only), `README.md`.

**Interfaces:** consumes everything.

- Coach: on `day.tutorial`, a step-by-step guide driven by service state (highlight ring + one-line caption, game clock paused while a caption waits for the pointed action): choose batches → open → select the docket → add items → serve; then the teh tarik fill and timing. Skippable.
- Technique cards: first time a stage kind/action appears for the player (`save.seen.techniques`), show its `TECHNIQUES` card once, pausing the clock.
- Balance test over the real data: for each of the 40 days, menu = required + cheapest available dishes, kitchen = upgrades a player could afford by then (venue index − 1 levels of each, capped). Skilled bot → medal 3 on every day; casual bot (`tapDelay 0.9, reaction 0.8, mistakeRate 0.06`) → medal ≥ 1 on venue 1–2 days in normal mode and on all days in santai. Every day ends. Tune `js/data` numbers until it passes; print income per day and compare with shop totals.
- `tools/play.mjs`: Playwright run in Chromium and WebKit with touch: fresh save → title → map → briefing → kitchen (bot at speed 20) → receipt → shop, asserting no console errors and that the medal was saved.
- Icons: render a finished dish with `dishIcon` on a dark steel background at 512, 192 and 180 px via `tools/shot.mjs`.
- `sw.js` precache list = every file the game loads (generate it from the import graph; a test asserts each listed file exists).
- README: what the game is, how to run (`bunx serve` or any static server), how to test, file map.
- Verify: `bun test` all green; `node tools/play.mjs` passes in both browsers.

### Task 12: Whole-game review and polish (controller)

- Play a full day by hand in the browser pane with touch emulation; play v3 and v5 days with the bot at speed 4 and watch.
- Review screenshots of every screen for anything that breaks the realistic look; fix.
- `/simplify` on the diff; code review; fix findings; final `bun test` + `tools/play.mjs`.
