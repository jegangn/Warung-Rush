# Warung Rush — realistic redesign (design)

Date: 25/12/2026. Owner approved everything in advance ("auto approve everything"), so every choice below is the designer's call.

## Intent

The current game is an emoji tap-in-order game in one 6,600-line HTML file. The player (the owner's wife) finds it too simple. She likes realistic games and fast order-management cooking games.

Rebuild it from zero as a complete, deep, realistic-looking Malaysian cooking game. Nothing of the old code is kept. The old dish list and customer names are reused as content.

## Goals

- **Looks real.** No emoji in gameplay. Food, cookware and the kitchen are painted in code (Canvas 2D) as a top-down "flat-lay" photo: one light from the top-left, soft shadows, gloss, steam, flame, oil bubbles. Food changes as it cooks (raw → golden → burnt).
- **Cooks like real food.** Each dish follows its real method: build in the wok, toss, plate, garnish; stretch and flip roti; pull teh tarik; turn satay; fry until golden.
- **Deep juggling.** Several orders at once, cooking that needs attention at the right moment, batch food that runs out and goes stale, chores, special requests.
- **A complete game.** Campaign of 5 venues × 8 days = 40 days, medals, money, shop, recipe book with practice mode, endless mode, chill mode, tutorial, sound, saves, offline play.
- **Runs where the old one ran.** iPad landscape touch first. Also mouse, keyboard and phone landscape. GitHub Pages, no build step.

## Non-goals

- No photos, no downloaded art, no paid image generation. All art is code.
- No online features, accounts or leaderboards.
- No portrait layout (rotate prompt instead).
- No migration of old saves.

## Anti-goals

- A reskin of the old game with nicer pictures.
- A copy of any existing commercial game. It shares a genre (order tickets, batch food, medals), nothing else: own name, own setting, own art, own levels, own mechanics mix.
- Cartoon look: outlines, flat colours, emoji, bouncy UI.
- Brand names (no Milo, Maggi, Ramly).

## Constraints

- Static files only. Native ES modules (`<script type="module">`), no bundler, no runtime dependencies.
- `ctx.filter` is banned (Safari support unverified). Blur comes from `shadowBlur` and gradients only.
- Works offline as a PWA. Service worker is network-first for HTML/JS/CSS so a new version never mixes with old cached files.
- 60 fps on iPad: all static art is pre-rendered once to offscreen canvases; only effects are drawn per frame.
- Fonts from Google Fonts only (cached by the service worker).
- Text: English with Malay kitchen words (tickets read like a real mamak docket: "MEE GORENG — PEDAS, TAK NAK TAUGEH").

## Approaches considered

1. **Code-painted top-down kitchen (chosen).** Canvas 2D painters built on a shared paint toolkit. Cohesive look, food can animate through doneness, zero licence risk, tiny download, works offline. Cost: a lot of art code; not photographic.
2. **Photos of real food.** Instantly photoreal, but food cannot be layered, built up or shown cooking, sources look inconsistent, every image needs licence checks, and it needs downloads.
3. **3D (WebGL) kitchen.** Real lighting, but procedural 3D food looks like plastic without modelled assets; highest risk on iPad.

## The game

### Fantasy and structure

You take over **Warung Tok Wan**, your grandfather's roadside stall, and cook your way across Malaysia:

| # | Venue | Mood | New equipment | New dishes (examples) |
|---|-------|------|---------------|-----------------------|
| 1 | Warung Tok Wan, kampung | Morning, wood and zinc | Wok, fryer, drinks | Teh tarik, kopi O, teh O ais limau, nasi lemak, mee goreng, nasi goreng kampung, pisang goreng, cucur udang |
| 2 | Pasar Malam | Night market, lamps | Charcoal grill, griddle | Satay, apam balik, burger jalanan, keropok lekor, ayam goreng berempah, air bandung, jagung bakar |
| 3 | Kopitiam, Ipoh | Marble tables, morning | Charcoal toaster, noodle pot, steamer | Roti bakar + telur separuh masak, kopi ais, cham, char kuey teow, mi kari, nasi ayam, pau, cendol |
| 4 | Mamak 24 Jam, KL | Steel and neon, night | Second griddle | Roti canai, roti telur, murtabak, tosai, teh ais, nasi kandar, roti tisu |
| 5 | Restoran Tepi Laut, Penang | Seaside dinner | Everything | Ikan bakar, asam laksa, sambal udang petai, kangkung belacan, ais kacang, nasi rendang, sotong goreng tepung |

About 36 dishes. Dishes from earlier venues stay usable wherever the venue has the equipment.

Each venue has 8 days. Each day has a title and a twist (rain → hot drinks sell; kenduri → big multi-plate orders; food critic → one VIP ticket that must be perfect; health inspector → chores cannot be left waiting; gas shortage; festival finale on day 8). Days are 3 to 5 minutes.

Medal points (bronze 1, silver 2, gold 3) unlock the next venue. Finishing a venue's day 8 unlocks its endless mode ("Buka Sampai Lewat": play until 3 orders are lost, high score).

### One day

1. **Briefing.** Day title, twist, crowd forecast, required dishes. Pick the rest of the menu from unlocked dishes (limited slots, at least one drink). Harder dishes pay more.
2. **Persiapan (prep).** Clock stopped. Choose which batch foods start ready in the holding wells. Tap "BUKA KEDAI".
3. **Service.** Tickets arrive, with lunch-rush waves. Cook, serve, keep up with chores.
4. **Closing.** No new tickets; finish what is on the rail.
5. **Receipt.** Counts by grade, earnings, tips, best streak, medal. Then shop or next day.

### The kitchen screen

Fixed 1600×900 stage scaled to fit the screen.

```
┌──────────────────────────────────────────────────────────────────────┐
│ TICKET RAIL  [#12 Mee Goreng PEDAS ▓▓▓░] [#13 Teh Tarik ▓▓░░] ...  🕐 12:40  RM 86.50 │
├──────────────────────────────────────────────────────────────────────┤
│ COOK LINE   ( wok + flame )   ( wok )   ( fryer )   ( grill )                      │
│              toss cue ring     empty     golden…     turn!                         │
├───────────────┬──────────────────────────────┬───────────────────────┤
│ HOLDING WELLS │ WORK BOARD                   │ INGREDIENT TRAYS       │
│ nasi 6 ▓▓▓░   │  the plate / wok / glass of  │ [mee][taugeh][telur]   │
│ sambal 3 ▓░░  │  the selected ticket, drawn  │ [kicap][cili][limau]   │
│ ayam  0 COOK  │  large, plus the next step   │ [bawang goreng] ...    │
│ sink gas bin  │                      🔔 SERVE │                        │
└───────────────┴──────────────────────────────┴───────────────────────┘
```

- **Ticket rail.** Paper dockets on a steel rail: number, table, customer, dish, special requests, quantity, patience strip. Tap to select. A docket curls and browns as patience runs out.
- **Cook line.** 2 to 6 appliance bays set by the venue and upgrades. Each bay shows the real pan with the food in it. A ring shows doneness. When a technique is due (toss, flip, turn, stir) a cue pulses; tap the bay. Tap again in the done window to take the food off. Bays can be tapped at any time without selecting the ticket.
- **Work board.** The selected ticket's vessel drawn large with everything added so far, and the current step.
- **Ingredient trays.** Steel trays for the current dish's possible ingredients, always in the same position for that dish (muscle memory), each with a hotkey letter on desktop.
- **Holding wells.** Batch food (rice, sambal, curry, kuah kacang, broth, fried chicken): portions left and freshness. Tap an empty or stale well to cook a new batch.
- **Chores.** Sink (dirty plates), gas cylinder, bin. Hold to do the chore.

### How a dish is made

A recipe is a list of stages. Five stage kinds cover every dish:

| Stage | What the player does | Examples |
|-------|----------------------|----------|
| **add** | Tap ingredient trays to add to the pan or the vessel. Wrong ingredient = mistake. | Mee, taugeh, egg into the wok; sambal, timun onto the leaf |
| **cook** | Food cooks in a bay. Do technique cues in their windows, take it off in the done window. Too early = raw, late = overcooked, later = burnt (binned, start again). | Toss mee goreng twice; flip roti; turn satay; lift fryer basket |
| **fill** | Hold to pour; release on the line. | Hot water for teh, syrup for bandung, shaved ice |
| **taps** | Tap N times; the food visibly changes each tap. | Stretch roti dough, chop chicken, fluff roti, stir |
| **timing** | A marker swings; tap in the zone, N times. | Pull teh tarik for foam, fold apam balik |

Special requests change a recipe: add (tambah telur, pedas), remove (tak nak timun), swap (ayam → daging), double (sambal lebih).

Batch food is cooked ahead into a holding well: fixed portions, a freshness timer, then it goes stale and must be binned. An empty well mid-rush is the classic crisis.

### Grading and money

- Each stage scores perfect / ok / bad. Order grade: **Sempurna** (no mistakes, everything perfect), **Sedap** (small slips), **Boleh Lah** (several slips), **Gagal** (wrong dish contents, raw or burnt served, or ticket expired).
- Pay = dish price × grade (100% / 80% / 50% / 0). Tip grows with patience left and the current Sempurna streak.
- Day rating = weighted share of orders (Sempurna 1, Sedap 0.7, Boleh Lah 0.3, Gagal/expired 0). Bronze ≥ 50%, silver ≥ 72%, gold ≥ 90%.
- **Santai mode** (setting, any time): patience never runs out. All medals can be earned; the save marks which mode earned them.

### Chores and events

- **Plates.** Finite clean plates; served orders come back dirty. No clean plate = cannot plate.
- **Gas.** Burns down while bays are lit. Empty = flames out until the cylinder is swapped.
- **Bin.** Fills with binned food; full = cannot bin until emptied.
- **Rain, rush hour, VIP critic, kenduri orders, inspector**: set by the day.

### Shop (RM)

- **Kitchen:** extra bay, extra holding well, heat lamp (freshness), bigger pots (portions), high-pressure burner (faster cooking, same windows), more plates, bigger gas cylinder.
- **Front of house:** fans and TV (patience), tip jar.
- **Staff:** Adik the helper (washes plates; later swaps gas and empties the bin).
- **Dishes:** one or two premium dishes per venue.
- **Look:** counter surface (steel / marble / wood) and plate sets.

### Other screens

- **Title**, **map of Malaysia** (venue pins, medals per day), **briefing/menu**, **receipt**, **shop**, **settings** (sound, music, Santai, reset save, left-handed layout).
- **Buku Resipi.** Every unlocked dish drawn finished, with its stages and special requests, and a **Latihan** button: cook that one dish with no clock.
- **Tutorial.** Venue 1 day 1 is coached step by step. The first time any technique appears, a small card explains it.

### Sound

Web Audio only, generated in code: sizzle that follows what is cooking, bubbling oil, chopping, pouring, bell, docket printer, burner whoosh, rain, crowd murmur, a soft looped tune with a toggle.

## Architecture (summary; contracts are in the plan)

- `js/core/` pure game logic with no DOM, deterministic and seedable, unit-tested with `bun test`. A headless bot plays every day to prove medals are reachable.
- `js/data/` dishes, ingredients, batches, venues, days, upgrades. Data tests check every reference.
- `js/art/` paint toolkit, painters by art id, sprite cache, effects. `gallery.html` shows every painter for visual review.
- `js/ui/` screens (DOM) and the kitchen screen (canvas scene + DOM overlays).
- `js/audio/` sound engine.
- `tools/shot.mjs` headless screenshots for self-checking.

## Left to the builders

- Exact recipes, prices and timings within the rules above (bot-tuned).
- Exact painter code, within the art bible set by the exemplar painters.
- Wording of story lines and twists.

## Verification

- `bun test` green: core, data integrity, bot balance.
- Gallery and every screen screenshotted and looked at, in Chromium and WebKit.
- A full day played by hand in the browser with touch events; a campaign-length scripted run with no console errors.
