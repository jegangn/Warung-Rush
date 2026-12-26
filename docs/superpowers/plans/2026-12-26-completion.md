# Completion Pass Implementation Plan

**Goal:** Give the game the parts a finished game has and this one lacks: long-term goals (trophies and a record book), a story that starts as well as ends (a note from Tok Wan at each venue), help that can be read at any time (How to Play), and customers who look like different people.

**Architecture:** Three tasks. A (rules and data) and B (art) touch different files and run at the same time. C (screens) builds on both.

**Tech stack:** unchanged. Static site, native ES modules, no build, no new dependencies. Canvas 2D painters in `js/art/painters`, pure rules in `js/core`, data in `js/data`, screens in `js/ui/screens`, tests with `bun test`.

## Global constraints

- Every word the player reads is English. Dish and venue names stay as they are.
- Stage is 1600x900 stage px, scaled to about 0.41 on a phone and 0.64 on an iPad. Anything tapped is at least 94 stage px on its short side. Text the player needs is at least 22 stage px.
- No `ctx.filter`, no `color-mix()`, no new fonts, no images or downloads: art is painted in code like the rest.
- Respect `prefers-reduced-motion` (the global rule in `css/base.css` already shortens animations; do not add motion that carries meaning).
- Old saves must keep loading. New save fields get defaults in `defaultSave()`.
- `bun test` stays green. Agents never run git, never delete files (move temp files to the scratchpad `trash/`).

## The 24 trophies (exact)

| id | name | how (shown to the player) | tier | emblem |
|---|---|---|---|---|
| first_plate | First Plate | Serve your first customer. | bronze | plate |
| clean_sheet | Clean Sheet | Finish a day with nothing failed and nobody lost. | bronze | tick |
| perfect_day | Perfect Day | Make every order of a day perfect. | gold | star |
| on_a_roll | On a Roll | 15 perfect orders in a row. | bronze | flame |
| unstoppable | Unstoppable | 40 perfect orders in a row. | gold | flame |
| rush_tamer | Rush Tamer | Clear every rush hour on a day with two or more. | silver | clock |
| crowd_pleaser | Crowd Pleaser | Send 30 customers home happy in one day. | silver | heart |
| critics_choice | Critic's Choice | Serve the food critic a perfect plate. | silver | notebook |
| spotless | Spotless | Get through the health officer's visit without a fine. | silver | clipboard |
| rain_or_shine | Rain or Shine | Win a gold medal on a rainy day. | silver | umbrella |
| by_heart | By Heart | Win a gold medal with recipe hints off. | gold | book |
| regulars | Regulars | Serve 500 customers. | bronze | crowd |
| feed_the_nation | Feeding the Nation | Serve 2,500 customers. | gold | crowd |
| gold_standard | Gold Standard | Win 10 gold medals. | silver | medal |
| solid_gold | Solid Gold | Win gold on all 40 days. | gold | medal |
| venue_1 | Tok Wan's Pride | Win a medal on all 8 days at Warung Tok Wan. | silver | wok |
| venue_2 | Night Market Star | Win a medal on all 8 days at Pasar Malam. | silver | lantern |
| venue_3 | Kopitiam Regular | Win a medal on all 8 days at Kopitiam Sin Heng. | silver | cup |
| venue_4 | Mamak Legend | Win a medal on all 8 days at Mamak 24 Jam. | silver | dough |
| venue_5 | Captain of the Coast | Win a medal on all 8 days at Restoran Tepi Laut. | silver | fish |
| the_letter | A Letter from Tok Wan | Finish the last day. | gold | letter |
| fully_kitted | Fully Kitted | Buy every upgrade in the shop. | gold | spanner |
| full_menu | Full Menu | Own every dish. | silver | menu |
| night_owl | Night Owl | Serve 50 good orders in one Open Late shift. | silver | moon |

Rules (ctx is the day just finished; without ctx only the career rules run):

- Day rules need `ctx.mode === 'normal'` and `result.stats.served >= 8`: clean_sheet (`gagal === 0 && expired === 0`), perfect_day (`sempurna === served && expired === 0`), rush_tamer (`rushes >= 2 && rushesClean === rushes`), crowd_pleaser (`happy >= 30`), spotless (`day.twist === 'inspector' && fines === 0 && medal >= 1`), rain_or_shine (`day.twist === 'rain' && medal === 3`), by_heart (`save.settings.hints === false && medal === 3`).
- on_a_roll / unstoppable: `bestStreak >= 15 / 40`; critics_choice: `stats.criticsWon >= 1`. Mode 'normal' or 'endless'.
- Career rules read the save only: first_plate (`totals.served >= 1`), regulars (500), feed_the_nation (2500), gold_standard (10 medals of 3), solid_gold (every day in DAYS has medal 3), venue_n (every day of venue n has medal >= 1), the_letter (`ended`), fully_kitted (every UPGRADES entry at `costs.length`), full_menu (every premium dish in `save.dishes`), night_owl (largest value in `save.endless` >= 50).
- Relaxed mode ('santai') and practice earn no day rule. Career rules count everything the save holds.
- A trophy once earned is never removed.

## Task A: rules and data (core agent)

**Files:** create `js/data/trophies.js`, `js/core/trophies.js`, `tests/trophies.test.js`; modify `js/data/index.js`, `js/core/service.js`, `js/app/save.js`, `js/core/sync.js`, `tests/service.test.js`, `tests/sync.test.js`, `tests/save.test.js`, `tests/fixtures.js` as needed.

**Produces:**
- `TROPHIES` (the table above, in that order, fields `id, name, how, tier, emblem`), exported from `js/data/index.js`.
- `awardTrophies(save, ctx, data) -> { save, fresh }` in `js/core/trophies.js`. `ctx` is `null` or `{ day, mode, result, now }` (`day` an entry of DAYS or null in endless, `result` what the kitchen passes to `applyDayResult`, `now` a timestamp chosen by the caller, default 0). `data` is the `js/data` index. `fresh` is the list of ids earned by this call, in table order. `save.trophies[id] = now`. Returns the same `save` object when nothing is new. Pure: no Date, no storage.
- `save.trophies: {}` in `defaultSave()` (an open map; `cleanSave` must keep unknown ids and drop values that are not numbers).
- `stats.criticsWon` in the service: counts critic (vip) orders served perfect.
- `mergeSaves` keeps every trophy of both saves (the earlier timestamp when both have it).

**Tests (each a real case, with the exact values above):** every trophy has one test that earns it and one near miss; Relaxed and practice earn no day rule; calling twice gives `fresh: []` and the same object; a save without `trophies` loads with `{}`; merge keeps both sides' trophies; the critic counter rises only on a perfect critic order.

## Task B: art (art agent)

**Files:** modify `js/art/painters/people.js`, `js/data/customers.js` (LOOKS only; the CUSTOMERS name list must not change), `js/art/painters/index.js`, `gallery.html`, `tests/people.test.js`; create `js/art/painters/badges.js`.

**Produces:**
- Faces that read as 31 different people (30 customers and the critic). Today they share one head shape. Add real variety through LOOKS: head and jaw shape, nose, eyes and brows, ears, age (lines, grey hair, receding hairline), build and neck, more skin tones. The six moods (`delighted, happy, calm, restless, sad, angry`) must stay as readable as they are now at 184 stage px on a phone. `person` and `person_far` keep their ids, options and box (they are drawn with pad 1), and stay cheap to paint (one new face a frame is the budget).
- Painter `badge` with options `{ emblem, tier, earned }`: an enamel pin badge, 22 emblems (`plate, tick, star, flame, clock, heart, notebook, clipboard, umbrella, book, crowd, medal, wok, lantern, cup, dough, fish, letter, spanner, menu, moon` and a plain fallback), rim metal by tier (`bronze, silver, gold`). `earned: false` is the same badge in dull pewter with the emblem only embossed, clearly locked but recognisable. Readable at 150 stage px on a phone.
- Gallery groups: `?group=people` keeps working; add `?group=badge` showing every emblem in every tier, earned and locked.

**Tests:** every customer and the critic paints in every mood without error and the 31 looks are pairwise different in at least three LOOKS fields; every emblem paints in every tier, earned and locked.

## Task C: screens (UI agent, after A and B)

**Files:** create `js/ui/screens/trophies.js`, `js/ui/screens/guide.js`; modify `js/main.js`, `js/ui/screens/title.js`, `map.js`, `receipt.js`, `kitchen.js` (day end and pause menu), `shop.js`, `css/screens.css`, `css/kitchen.css`, `README.md`; then `node tools/precache.mjs` and bump `CACHE` in `sw.js`.

1. **Earning.** After `applyDayResult` at day end, after a shop purchase, and once at start-up (old saves get what they already earned, silently), run `awardTrophies` and commit the result.
2. **Receipt.** Trophies new since `before` show beside the receipt as pinned badges with their names under "NEW TROPHY". With none, the receipt looks as it does now. More than three: show three and "+N more".
3. **Trophy board** (`trophies` screen, from the title chalkboard as "TROPHIES" with "n of 24" as its note, and from the map). A felt board in a wooden frame, 24 badges in a 6x4 grid, each a button. Tapping one shows a paper tag with its name, how to earn it, and "Earned" or "Not yet". Below or beside it, the record book: customers served, happy customers, perfect plates, rush hours cleared, gold medals, best Open Late shift. BACK returns to where the player came from (`params.from`).
4. **How to Play** (`guide` screen, from the title chalkboard as "HOW TO PLAY", and as "How to play" in the kitchen pause menu, where it opens over the paused kitchen and closes back to the pause menu). Six cards, one at a time with NEXT and BACK, each a painted picture made from existing art plus at most three short lines:
   1. Orders: tap a slip on the counter. The bar under it is the customer's patience.
   2. The recipe slip: add what it lists from the trays, in any order unless it says so.
   3. Cooking: put it on the heat, do what the red word says, take it off when the ring turns green.
   4. The wells: food cooked ahead. Fill them in the morning; it goes stale, so cook more before it runs out.
   5. Chores: wash plates, change the gas, empty the bin. Hold to work.
   6. Money and medals: perfect plates in a row raise the tip; rush hour pays a bonus; medals open new places.
   Check each line against what the game really does before writing it; correct the line, not the game.
5. **Notes from Tok Wan.** The first time the player opens a venue on the map (`save.seen.intro` gains `venue1`..`venue5`; venue 1 on the first START), a handwritten note in the style of the ending letter, with Tok Wan's face (`person`, `who: 'Tok Wan'`), and one button, "OPEN UP". Texts, exact:
   1. "My knees say rest. My stall says no. So it is yours now. Start small: tea and nasi lemak. Do two things well before you do ten. I will be in my chair, watching."
   2. "A friend in Kuala Terengganu has a canopy and no cook. I told her about you. Charcoal does not wait, and neither does a night market crowd. Watch the grill."
   3. "Sin Heng has poured coffee since before I was born. The uncles will tell you how it should taste, every morning, whether you ask or not. Listen. Then make it properly."
   4. "Kuala Lumpur never closes, so the mamak never closes. Stretch the dough thin, pull the tea high, and do not look at the clock."
   5. "A real restaurant, by the sea. Big families, big fish, a long line of orders. Everything you learned on the road is for this. I have booked a table."
   Each is signed "Tok Wan". A save that already has medals at a venue never sees that venue's note.
6. The title chalkboard now holds up to six lines; it must stay inside the stage and keep 94 px rows.

**Checks:** `bun test`; `node tools/play.mjs` (it must still pass: dismiss the new note where the play-through meets it); screenshots in WebKit with touch at 852x393 and 1024x768 of the trophy board (none earned, some, all), a tag open, the receipt with one and with four new trophies, all six guide cards, the guide over a paused kitchen, and all five notes.

## Review focus

1. A finished old save (all gold, ended) opens: it must get its career trophies silently, see no venue notes, and not be shown 15 "new" trophies on the next receipt.
2. Relaxed mode and practice must not earn day trophies; endless must not crash on `day: null`.
3. The play-through and the tutorial on day 1 must still work with the venue 1 note in front of them.
4. Phone: the 6x4 badge grid and the tag at scale 0.41; tap targets; nothing outside the stage.
5. Faces: the first new face of a rush must not hitch the kitchen; memory stays inside the sprite cache limit on late days.
