# Regulars, Dish Mastery and the Daily Special: Implementation Plan

**Goal:** Give a player who knows the kitchen three reasons to keep cooking: customers who become regulars, dishes that
earn stars, and one new shift every calendar day.

**Architecture:** Rules stay in `js/core` (pure, data passed in, nothing mutated). Texts live in `js/data`. Screens read
the save. No new art painters: portraits use the `person` painter, dishes use `dishPic`, hearts and stars are text glyphs
styled in CSS.

**Tech:** native ES modules, no build, `bun test`, Playwright tools in `tools/`.

## Global constraints

- All wording in English (dish and place names stay as they are). Short natural sentences. No em dashes.
- `js/core` must not import `js/data` or touch the DOM; use the `data` argument.
- Old saves must load: every new save field has a default, and results from old code lack the new stats (treat as empty).
- Fixed 1600x900 stage. Every new screen or row must fit and be tappable at 852x393 (phone) and 1024x768 (iPad).
  No text under 20 stage px. `ctx.filter` and CSS `color-mix()` are banned.
- Agents never run git and never delete files (`mv` temp files to the scratchpad `trash/`).
- After adding a module: `node tools/precache.mjs`.

## Rules (the numbers)

| Thing | Rule |
|---|---|
| Hearts | A customer's happy serves over the whole career (mood happy or delighted, not the critic): 3, 8, 15 give 1, 2, 3 hearts |
| Heart reward | Tips from that customer are 10% bigger per heart |
| Favourite | Every named customer has one favourite dish. When it is on today's menu they order it half the time |
| Stars | A dish's perfect plates over the whole career: 5, 20, 50 give 1, 2, 3 stars |
| Star reward | That dish sells for 5% more per star |
| Daily Special opens | when 3 days have a medal |
| Daily Special | One per calendar date (local time): Tok Wan picks the venue, the twist and the whole menu. Same shift on every try that date |
| Envelope | RM 25 per medal point, paid once per date (a better medal later that date pays the difference) |
| Streak | Dates in a row with a medal |
| Practice mode | Counts for nothing, as now |

## Review focus

1. A save from before this pass (no `regulars`, `mastery`, `daily`) loads, plays a day and reaches the receipt.
2. The date changes while a daily special is being cooked: the result still lands on the special that was started.
3. The player buys a dish or an upgrade after the special was rolled: the special keeps its menu.
4. Receipt with the most extra rows (rush rows, envelope, 3 gains) still fits at both sizes.
5. Online-save merge keeps the larger count of every regular and every dish.

---

## Task A: rules, data, save (one agent)

**Files:** create `js/core/loyalty.js`, `js/core/daily.js`, `js/data/regulars.js`, `tests/loyalty.test.js`,
`tests/daily.test.js`; modify `js/core/service.js`, `js/core/progress.js`, `js/core/sync.js`, `js/app/save.js`,
`js/data/index.js`, `tests/*` as needed.

**Produces (exact names):**

- `js/data/regulars.js`
  - `REGULARS = { [name]: { fav, about, says } }`, one entry for every name in `CUSTOMERS` and no others.
    `fav` is a dish id that is not `premium`; every venue has at least 4 customers whose favourite is one of its dishes.
    `about`: who they are, at most 80 characters. `says`: what they say once they are a regular, at most 60 characters.
    Tok Wan's favourite is `teh_tarik`.
  - `DAILY_BLURBS`: 7 one-line blurbs, index = weekday (0 = Sunday), at most 80 characters each.
  - Both exported from `js/data/index.js`.
- `js/core/loyalty.js`
  - `HEARTS = [3, 8, 15]`, `STARS = [5, 20, 50]`, `FAV_CHANCE = 0.5`, `HEART_TIP = 0.1`, `STAR_PAY = 0.05`
  - `hearts(n) -> 0..3`, `stars(n) -> 0..3`
  - `toNext(n, steps) -> number | null` (how many more for the next level; null at the top)
  - `gains(before, after) -> { regulars: [name], dishes: [dishId] }`: those whose hearts or stars rose between two saves.
- `js/core/service.js`
  - `kitchen.hearts` (`{ name: 0..3 }`) and `kitchen.stars` (`{ dishId: 0..3 }`), both default `{}`.
  - `spawn`: a customer who is not the critic and whose `data.REGULARS?.[customer]?.fav` is on the menu orders it when
    `rng` rolls under `FAV_CHANCE`; the roll is made only in that case. The ticket and the `ticket_new` event carry `fav: true`.
  - `serve`: price x `(1 + STAR_PAY * stars)` before `payFor`; tip x `(1 + HEART_TIP * hearts)`, rounded like `tipFor`.
  - `stats.friends[name]++` on a happy or delighted serve that is not the critic; `stats.perfects[dishId]++` when the
    order counts as `sempurna`. Both start `{}`.
- `js/core/progress.js`
  - `kitchenConfig` adds `hearts` and `stars`, worked out from `save.regulars` and `save.mastery`.
  - `applyDayResult` adds `result.stats.friends` to `save.regulars` and `result.stats.perfects` to `save.mastery`
    (every mode except practice; missing stats count as empty).
  - `applyDayResult(save, 'daily', result, mode)`: no medal entry; money, totals, regulars and mastery as usual; then the
    daily fields below.
- `js/app/save.js`: `defaultSave()` gains `regulars: {}`, `mastery: {}` and
  `daily: { date: '', venue: 0, from: '', twist: '', menu: [], medal: 0, rating: 0, streak: 0, last: '', best: 0, won: 0 }`.
  `migrate` drops non-number values from `regulars` and `mastery`.
- `js/core/daily.js`
  - `dateKey(date: Date) -> 'YYYY-MM-DD'` in local time; `dayBefore(key) -> key`
  - `dailyOpen(save) -> boolean`
  - `rollDaily(save, date, data) -> save`: the same object when the special is closed or `save.daily.date === date`.
    Otherwise sets `date, venue, from, twist, menu`, resets `medal` and `rating` to 0, and sets `streak` to 0 when `last`
    is neither `date` nor the date before. The roll is seeded by the date string: venue among venues with a medalled day;
    `from` among that venue's medalled days (its duration, spawn, maxTickets, rushes, modChance, slots are used);
    twist from `['', '', 'rain', 'kenduri', 'festival', 'gas', 'inspector', 'critic']`; menu = `slots` dishes (fewer when
    the pool is smaller) from `dishAvailable(save, dish, venue, data)`, at least one drink, and on rain a hot drink when
    the pool has one.
  - `dailyDay(save, data) -> day | null`: `{ id: 'daily', venue, n: 0, title: 'Daily Special', blurb, twist (null for ''),
    duration, required: menu, slots: menu.length, spawn, maxTickets, rushes, modChance, date }`; null when there is no
    special or its day or a dish no longer exists.
  - `dailySeed(date) -> integer`
  - `DAILY_PAY = 25`; `dailyBonus(before, after) -> RM` paid by the result that turned `before` into `after`.
  - Result with a medal: `medal`/`rating` keep the best of the date; first medal of the date: `won + 1`, and `streak` is
    `streak + 1` when `last` is the date before, else 1; `last = date`; `best = max(best, streak)`.
- `js/core/sync.js` `mergeSaves`: `regulars` and `mastery` keep the larger count per key; `daily` comes from the later
  save with the larger `best` and `won`.

**Tests (names are the spec):**

- loyalty: `hearts at 2, 3, 8, 15, 400`; `stars at 4, 5, 20, 50`; `toNext`; `gains names only those that rose`
- service: `a regular orders the favourite about half the time when it is on the menu` (200 spawns, between 35% and 65%
  above the base rate is enough: assert the favourite is ordered more often than without REGULARS);
  `no favourite roll when the favourite is off the menu` (same tickets as with REGULARS empty, same seed);
  `a star raises the pay by 5%`; `a heart raises the tip by 10%`; `the critic earns no heart`;
  `friends and perfects are counted`
- progress: `a day adds to regulars and mastery`; `practice adds nothing`; `an old result without the new stats works`
- daily: `closed before 3 medals`; `same date, same special`; `new date, new roll and today's medal reset`;
  `menu has a drink, and a hot one in the rain`; `menu only holds dishes the player can cook`;
  `a medal pays 25 a point once, the difference on improvement`; `streak grows on consecutive dates and restarts after a gap`;
  `no medal entry is written for 'daily'`; `dailyDay is null when the special's dish is gone`
- data: `every customer has a favourite that exists and is not premium`; `every venue has 4 favourites`; text lengths
- save: `old save gains the new fields`; sync: `merge keeps the larger counts`

Run `bun test`; the balance table must still pass its own limits.

## Task B: Regulars book and stars (one agent, after A)

**Files:** create `js/ui/screens/regulars.js`; modify `js/main.js` (register), `js/ui/screens/map.js`, `title.js`,
`recipes.js`, `receipt.js`, `trophies.js`, `js/ui/kitchen/tickets.js`, `js/ui/screens/kitchen.js` (only if the new
config needs passing), `css/screens.css`, `css/kitchen.css`, `README.md`.

1. **Regulars book** (`regulars`, param `from`): a wall of 30 small framed portraits (`artPic('person', s, { who, mood: 'happy' })`)
   with the name and hearts under each; tapping one fills a card: large portrait, name, hearts, "Served happy N times",
   "N more for the next heart" (or a REGULAR stamp at 3), tip bonus, and
   - 0 hearts: "Has not become a regular yet."
   - 1 heart: `about`
   - 2 hearts: also the favourite dish (picture and name; tapping it opens the recipe)
   - 3 hearts: also `says`, in quotes.
   Opens on the customer with the most happy serves. Sorted: most hearts first, then the data order.
2. **Ways in:** a `REGULARS` tag on the map; a `REGULARS` line on the title chalkboard with the note
   "N of 30 know you" (the board then holds up to 7 lines; it must still fit).
3. **Docket:** a customer with hearts shows them after the name (`Pak Samad ♥♥`).
4. **Recipe book:** under the dish title: three stars (earned ones filled), "N perfect plates", "N more for the next star",
   and the price shown is the price with stars.
5. **Receipt:** under "Best streak", at most 3 rows of gains from `gains(before, save)`: hearts first
   (`New regular` for the first heart, `Good friend` after) then stars (`Mastered`), then "+N more".
6. **Trophy board record book:** add "Regulars: N of 30" and "Dishes with a star: N", and one line saying day trophies
   are earned in the normal mode, not Relaxed.

**Checks:** `bun test`; `node tools/play.mjs`; screenshots with `tools/shot.mjs` at 852x393 and 1024x768 of: the book
with an empty save, a rich save (all levels of hearts), the map tags, the title board with 7 lines, a recipe with 2 stars,
a receipt with 3 gains plus trophies plus rush rows. Look at every screenshot.

## Task C: Daily Special screens (one agent, after B)

**Files:** modify `js/ui/screens/map.js`, `briefing.js`, `kitchen.js`, `receipt.js`, `trophies.js`, `css/screens.css`,
`tools/play.mjs`, `README.md`.

1. **Map:** on mount `app.keep(rollDaily(app.save, dateKey(new Date()), data))` when it returns a new save. When
   `dailyDay(save, data)` exists, pin a DAILY SPECIAL card on the cork board: venue name, twist label (or "No surprises"),
   today's medal or "Not cooked yet", and "N days in a row" when the streak is 2 or more. Tap: `briefing { daily: 1 }`.
   It must not cover the venue cards, the map pins or the day list at either size.
2. **Briefing** with `params.daily`: the day is `dailyDay`; the menu is fixed, the dish grid is replaced by one line,
   "Tok Wan chose today's menu.", and the envelope rule ("A medal pays RM 25, 50 or 75 extra, once a day."). The form
   head shows "Daily Special" and today's date (dd/MM/yyyy). START goes to `kitchen { daily: 1 }` without touching `lastMenu`.
   No special (null): go to the map.
3. **Kitchen** `plan()`: `params.daily` gives `day = dailyDay(save, data)`, `menu = day.required`,
   `seed = dailySeed(day.date)`, `resultId: 'daily'`, title "Daily Special", mode normal or relaxed as usual.
   Restart keeps the params. No special: go to the map.
4. **Receipt** for `dayId === 'daily'`: the day comes from `dailyDay(before, data)`; day name "DAILY SPECIAL";
   rows "Tok Wan's envelope" (`dailyBonus(before, save)`, only when above 0) and "Days in a row"; NEW BEST when the
   medal or rating beat the earlier try that date; tabs: TRY AGAIN (to the daily briefing), SHOP, MAP. No NEXT DAY.
5. **Record book:** "Daily specials won: N" and "Longest run: N days".
6. **`tools/play.mjs`:** one more step that opens the Daily Special from the map with a prepared save, cooks it and
   checks the receipt shows the envelope.

**Checks:** as Task B, with screenshots of the map card (not cooked, gold, with a streak), the daily briefing and the
daily receipt at both sizes.

## Task D: review and release (controller)

Independent review of the whole diff, fixes, `bun test`, `tools/fit.mjs`, `tools/sync.mjs`, `tools/play.mjs` (both
browsers), cache `warung-rush-2-v12`, push, fast-forward `main`, confirm on the live site.
