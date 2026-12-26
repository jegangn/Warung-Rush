# Ten New Dishes: Implementation Plan

**Goal:** Widen the menu from 38 to 48 dishes. Two new shop dishes per venue, each filling a category the venue lacks,
so money has something to buy after the upgrades and the Daily Special has more to draw from.

**Architecture:** No new rules. Each dish is data (`js/data/dishes.js`, `ingredients.js`, `batches.js`) plus painters
(`js/art/painters/`), exactly as README "Add a dish" describes. All ten are shop purchases (`premium`), so no campaign
day, medal or regular changes.

## Global constraints

- All wording in English; dish names stay in Malay as on a real menu. Short natural sentences. No em dashes. No brand names.
- A dish may only use appliances its venue has (base bays or the extra bays): 1 wok, fryer. 2 grill, griddle, fryer, wok.
  3 grill, pot, wok, steamer. 4 griddle, wok, fryer. 5 grill, wok, pot, fryer, griddle, steamer.
- The ten `premium` prices add up to at most RM 2,400 (the balance test wants a skilled campaign to earn 70 to 90% of the shop).
- Art: painted in code, seen from above, light from the top left, `o.rnd()` never `Math.random`, no `ctx.filter`.
  It must sit beside the existing food without looking like another hand: read `js/art/painters/exemplars.js` first.
- New painters go in new files (`js/art/painters/more_a.js` for Task A, `more_b.js` for Task B), added to `painters/index.js`.
- Reuse existing ingredients and batches wherever the real dish uses them (the list is in `docs/art-ids.md`).
- Agents never run git and never delete files (`mv` temp files to the scratchpad `trash/`).
- After adding a module: `node tools/precache.mjs`. Do not change the `CACHE` line in `sw.js`.

## The dishes

| id | Name | Venue | Category | What it is | Shape of the recipe |
|---|---|---|---|---|---|
| lontong | Lontong | 1 | soup | Rice cakes in coconut vegetable gravy with egg and sambal | bowl; new well batch `kuah_lodeh`; existing `nasi_impit`, `telur_rebus`, `sambal` |
| bubur_kacang | Bubur Kacang Hijau | 1 | dessert, hot | Warm mung bean porridge with coconut milk | bowl; new well batch; existing `santan`; a stir |
| ayam_percik | Ayam Percik | 2 | grill | Grilled chicken basted again and again with spiced coconut sauce | grill with turn and two bastes; sauce on top |
| laksam | Laksam | 2 | noodle | Rolled rice noodles, cut, in white fish gravy with raw herbs | cut by taps; new well batch `kuah_laksam`; ulam, sambal |
| tau_fu_fah | Tau Fu Fah | 3 | dessert, hot | Silken tofu pudding scooped in thin layers, with syrup | new batch held warm; scooped by taps; palm sugar or ginger syrup |
| hor_fun | Kai Si Hor Fun | 3 | soup | Ipoh flat noodles in clear chicken and prawn broth | pot blanch of `kuey_teow`; new well batch `sup_ayam`; existing `ayam_kukus`, prawns, chives |
| mee_rebus | Mee Rebus | 4 | soup | Yellow noodles under thick sweet potato gravy | bowl; new well batch `kuah_rebus`; egg, lime, fried shallots, green chilli |
| pasembur | Pasembur | 4 | snack | Fritters, cucumber, jicama and egg under peanut sauce | fryer fritters, cut by taps; existing `kuah_kacang` batch |
| air_kelapa | Air Kelapa | 5 | drink | Fresh coconut water with strips of young coconut | tall glass; fill; flesh and ice |
| mee_udang | Mee Udang | 5 | noodle | Noodles in prawn gravy with big prawns | pot blanch; new batch `kuah_udang`; big prawns, egg, lime |

Price, difficulty (1 to 5), patience, mods (2 to 4 per dish, at least one that changes what is on the plate) and decoys
follow dishes of similar effort at the same venue. The recipe shapes above are a guide: the data tests decide what is valid.

## Task A (one agent): lontong, bubur_kacang, ayam_percik, laksam, tau_fu_fah

Data, painters in `more_a.js`, `docs/art-ids.md`, tests. Check every new painter in the gallery beside an existing
relative (`node tools/shot.mjs "gallery.html?ids=..."`), every dish plated (`?compose=1`), and each dish once in the
kitchen through practice mode.

## Task B (one agent, after A): hor_fun, mee_rebus, pasembur, air_kelapa, mee_udang

Same, in `more_b.js`.

## Task C (controller): review and release

Look at every new dish in the gallery, the recipe book and the shop at 852x393 and 1024x768; `bun test`,
`tools/fit.mjs`, `tools/play.mjs` in both browsers; one practice run of each new dish by the bot; cache v13; live check.

## Review focus

1. A menu with several new batch dishes at a venue with 3 wells is still playable.
2. Every special request of a new dish can be cooked and lands inside the vessel.
3. The shop DISHES tab and the recipe book index still scroll and fit with 48 dishes.
4. Memory: the sprite cache stays under its limit on a day with seven dishes, new ones included.
5. The balance table keeps its limits.
