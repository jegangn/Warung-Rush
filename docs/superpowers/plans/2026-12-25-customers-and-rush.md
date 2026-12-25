# Customers, moods and rush hour: design and plan

**Goal:** the player sees people walk up to a serving hatch, wait, and react to their order (happy, sad or angry). Rush hour becomes a visible event with a real queue and a reward. The campaign gets an ending.

**Why:** the owner's wife plays on an iPad. She asked to see the customers and how they feel about the food. The kitchen today shows only paper dockets.

**Tech:** unchanged. Static site, native ES modules, Canvas 2D painters, pure core in `js/core`, `bun test`, `node tools/play.mjs`, `node tools/shot.mjs`.

## Global constraints

- No build step, no new dependencies, no `ctx.filter` (Safari), no `color-mix()`.
- All player-facing words in English. Proper names of people, dishes and places stay.
- Art is painted in code with the toolkit in `js/art/paint.js`, light from the top left, same finish as the food. People are painted with dignity: realistic proportions, no caricature of any ethnic group.
- `js/core` stays pure and deterministic (no DOM, no `Math.random`, seeded `rng` only).
- All 428 existing tests keep passing. `node tools/play.mjs` keeps passing in Chromium and WebKit.
- Fixed 1600 x 900 stage. iPad landscape (1024 x 768) is the main target; a phone in landscape (844 x 390) must stay usable.
- Workers never run git commands and never delete files: move temp files to the scratchpad `trash/` folder.

## Shared vocabulary

Moods, used by core, art and UI: `delighted`, `happy`, `calm`, `restless`, `sad`, `angry`.

## Contract A: core (`js/core`, `js/app/save.js`)

`js/core/mood.js` (new, pure):

```js
/** While waiting. share = patience / patienceMax. */
export function waitMood(share)   // > 0.6 'happy', > 0.35 'calm', > 0.15 'restless', else 'angry'
/** After the plate lands. */
export function serveMood(grade)  // sempurna 'delighted', sedap 'happy', bolehlah 'sad', gagal 'angry'
```

`createService` changes:

- Events gain fields: `ticket_new { ..., customer }`, `served { ..., mood, customer }`, `ticket_expired { ..., customer, mood: 'angry' }`.
- `stats` gains `happy`, `sad`, `angry` (served delighted or happy counts as happy; sad as sad; angry and every expired ticket as angry), and `rushes`, `rushesClean`, `rushBonus`.
- **Queue.** `state.queue` is the number of people waiting behind the counter (0..`QUEUE_MAX`, start with 4). An arrival that finds the rail full joins the queue instead of holding the spawn timer. When a slot frees and the queue is not empty, one person steps up after `QUEUE_STEP` seconds (start with 1.2) and becomes a ticket with full patience. Events: `queue_join`, `queue_step`. When the doors close the queue empties without penalty (`queue_left { n }`).
- **Rush.** For each entry of `day.rushes`: `rush_soon { in }` once, 8 s before the start (at open if the start is earlier than 8 s); `rush_start { len }`; `rush_end { clean, bonus, served }`. `state.rush` stays a boolean. New: `state.rushLeft` (seconds left, 0 outside a rush) and `state.rushIn` (seconds to the next rush, `null` when none is left).
- **Rush bonus.** A rush is clean when no ticket expired and no order was graded gagal between its start and its end, and at least 2 orders were served in it. A clean rush pays `1.5 * served` ringgit (in whole sen) into `stats.tips` and `stats.rushBonus`. A rush cut short by closing time is judged the same way.
- **Endless mode** gets rushes: the first at t = 60 s, then every 90 s, 25 s long. Rush logic no longer depends on `timed`.
- Balance: every balance test stays green. Tune `QUEUE_MAX`, `QUEUE_STEP` or the rush spawn factor first; change day data only if that fails, and report it.

`js/core/progress.js` and `js/app/save.js`:

- `save.totals = { served, happy, perfect, rushes }`, default zeros, added by `migrate()` for old saves, summed in `applyDayResult` (not in practice mode).
- `applyDayResult` sets `next.ended = true` the first time `v5d8` earns a medal. `defaultSave().ended` is `false`.

## Contract B: art (`js/art/painters`, `js/data/customers.js`)

`js/data/customers.js`: `CUSTOMERS` (names) is unchanged. Add `LOOKS`, one entry per name plus `critic`: whatever fields the painter needs (skin tone, age, sex, headwear, hair, clothes, glasses, facial hair). The look fits the name: for example Makcik Ros is an older Malay woman in a tudung, Uncle Lim an older Chinese man, Gurdeep a Sikh man with a turban and beard, Cikgu Aminah a teacher with glasses, Tok Wan a very old man in a kopiah, Anak Tok Ketua a teenager.

Painters (all registered in the registry, group `people` or `hatch`):

| id | options | what |
|---|---|---|
| `person` | `{ who, mood }` | Front-view head and shoulders in a box of side `s`: top of the head or headwear near `-0.48 s`, shoulders run off the bottom at `+0.5 s`, shoulder width at most `0.96 s`, head about `0.52 s` tall, face centre near `-0.12 s`. The mood must read when the head is 55 px tall on screen: brows, eyes, mouth, cheeks, a small head tilt. |
| `person_far` | `{ seed, night }` | A soft, out-of-focus figure for the queue behind: head and shoulders, no face detail, same box. |
| `hatch_morning`, `hatch_night`, `hatch_kopitiam`, `hatch_mamak`, `hatch_seaside` | `{ w, h }` | The view through the serving hatch of each venue (kampung road in morning sun; night market lamps; coffee shop tables and fans; street at night with a TV glow; dusk over the sea). Soft and low in contrast, darker toward the bottom, so faces stand out in front of it. |
| `hatch_sill` | `{ w, h, material }` (`wood`, `steel`, `marble`) | The ledge at the bottom of the hatch that customers stand behind. |
| `mood_bubble` | `{ mood }` | A small speech bubble with a drawn sign for the mood (no words). |

Tests: `tests/people.test.js`: every name in `CUSTOMERS` and `critic` has a look; every painter id above exists; painting each person in each mood on a stub context does not throw (follow how the existing painter tests stub the canvas, if any; otherwise check registration only).

`gallery.html?group=people` shows every person in every mood; `?group=hatch` the five views.

## Contract C1: kitchen screen

- The tiled wall becomes the serving hatch: `hatch_<venue.ambience>` behind, `hatch_sill` (wood for venues 1 and 5, steel for 2 and 4, marble for 3) in front. The hatch band grows from 172 to about 212 stage pixels; the cook line moves down and shrinks a little to make room. Nothing below y = 524 moves. Check 2, 4 and 6 bays.
- New `js/ui/kitchen/crowd.js`. Each ticket has one customer standing in its slot, head fully visible (90 px tall or more at stage scale) between the top frame and the order slip.
  - **Coming in:** walks in from the side of the hatch to the slot in about 0.5 s with a walking bob. The docket is usable at once; the game never waits for an animation.
  - **Waiting:** face from `waitMood(patience share)`. Calm people stand still, restless ones sway, angry ones shake. The critic is `who: 'critic'`.
  - **Served:** face from `serveMood(grade)`, a `mood_bubble`, a short hop or slump, then walks out. Expired: angry face, bubble, storms out fast.
  - Two people with the same look never stand at the counter together: pick another look for the second one.
  - Slots follow the dockets: when an order leaves, the others shuffle along.
- **Queue:** `state.queue` people stand behind as `person_far`, plus a small "N waiting" plate when N > 0.
- **Dockets** become order slips standing on the sill in front of each customer, about 96 px tall: number and name, dish, requests, patience strip, READY stamp. They stay DOM buttons with the same `data-ticket` attribute and the same classes (`selected`, `ready`, `cooking`, `late`, `vip`, `gone`).
- **Rush hour:** `rush_soon` shows the banner "RUSH HOUR SOON" and far figures start to gather; `rush_start` keeps the existing banner; while it lasts the clock label shows RUSH with a bar that drains with `state.rushLeft`; `rush_end` shows a note: clean "RUSH CLEARED +RM x", otherwise "Rush over". The crowd sound follows tickets plus queue.
- The tutorial (coach rings and arrows) still points at the right things.
- `tools/play.mjs` still passes; update its selectors only if a selector had to change.

## Contract C2: receipt and ending

- Receipt: rows "Happy customers", "Unhappy customers" (sad + angry), and, when the day had rushes, "Rush hours cleared x of y" and "Rush bonus".
- New screen `ending` (`js/ui/screens/ending.js`, registered in `js/main.js`): shown once, from the receipt's first button, when `save.ended` is true and `save.seen.intro` lacks `'ending'`. A handwritten letter from Tok Wan handing over the stall, a row of regulars (`person`, `delighted`), the totals from `save.totals`, medal points, credits (design and code; sounds: see CREDITS.md), one button "KEEP COOKING" back to the map. Opening it adds `'ending'` to `save.seen.intro`.
- Title tally shows "Customers served" when `save.totals.served > 0`.

## Review focus

1. Old saves without `totals` or `ended` load and play. Test in `tests/save.test.js`.
2. A day that closes in the middle of a rush ends the rush once and pays at most one bonus. Test in `tests/service.test.js`.
3. Queue never exceeds the cap, never survives closing time, never spawns after the doors close. Test in `tests/service.test.js`.
4. Seven tickets on a phone-sized screen: slips do not overlap unreadably and every head shows. Screenshot check.
5. Sprite memory: a long day must not grow past the 120 MB sprite limit (the cache evicts; check that nothing holds its own canvases per customer).

## Tasks

| # | Task | Files | Depends on |
|---|---|---|---|
| A | Core rules and saves | `js/core/{service,mood,progress,bot}.js`, `js/app/save.js`, `tests/{service,mood,progress,save,balance,bot}.test.js`, `tests/fixtures.js` | none |
| B | People and hatch art | `js/data/customers.js`, `js/art/painters/{people,hatch,index}.js`, `gallery.html`, `tests/people.test.js` | none |
| C1 | Kitchen screen | `js/ui/kitchen/*`, `js/ui/screens/kitchen.js`, `css/kitchen.css`, `tools/play.mjs` | A, B |
| C2 | Receipt and ending | `js/ui/screens/{receipt,ending,title}.js`, `css/screens.css`, `js/main.js`, `README.md` | A, B |
| D | Review, precache, cache bump, deploy | `sw.js`, whole branch | all |
