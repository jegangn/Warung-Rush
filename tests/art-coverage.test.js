// Every art id the data refers to must have a painter, or the game shows a placeholder disc.
import { test, expect } from 'bun:test';
import '../js/art/painters/index.js';
import { has } from '../js/art/registry.js';
import { APPLIANCES, INGREDIENTS, DISHES, UPGRADES, COSMETICS, VENUES } from '../js/data/index.js';

function artIds() {
  const ids = new Set(['tray_steel', 'board_wood', 'rail_steel', 'tile_wall', 'well_bain', 'prop_sink', 'prop_gas', 'prop_bin', 'prop_bell', 'prop_plates']);
  for (const a of Object.values(APPLIANCES)) ids.add(a.art);
  for (const i of Object.values(INGREDIENTS)) ids.add(i.art);
  for (const v of VENUES) ids.add(v.counter);
  for (const u of UPGRADES) ids.add(u.art);
  for (const c of COSMETICS) if (c.kind === 'counter') ids.add(c.art);
  for (const d of Object.values(DISHES)) {
    ids.add(d.vessel);
    for (const key of Object.keys(d.plating)) ids.add(key);
    for (const s of d.stages) if (s.result) ids.add(s.result);
  }
  return [...ids];
}

test('every art id used by the data has a painter', () => {
  const missing = artIds().filter((id) => !has(id));
  expect(missing).toEqual([]);
});
