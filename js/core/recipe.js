// Turns a dish plus special requests into the stages the player must do.
const modsOf = (dish, modIds) => dish.mods.filter(m => modIds.includes(m.id));

export function resolveStages(dish, modIds) {
  const stages = structuredClone(dish.stages);
  for (const { kind, stage, item, with: other } of modsOf(dish, modIds)) {
    const s = stages[stage];
    if (kind === 'add') s.items.push(item);
    else s.items = s.items.flatMap(i => i !== item ? [i] : { remove: [], swap: [other], double: [i, i] }[kind]);
  }
  return stages;
}

export const modPrice = (dish, modIds) => modsOf(dish, modIds).reduce((sum, m) => sum + (m.price ?? 0), 0);

/** Every ingredient a mod can bring onto the plate. */
export const modItems = mod => mod.kind === 'remove' ? [] : [mod.with ?? mod.item];

/** Appliances the standard recipe needs. Special requests are left out: the service never asks for one the kitchen cannot cook. */
export function appliancesOf(dish, BATCHES) {
  const out = new Set();
  for (const s of dish.stages) {
    if (s.appliance) out.add(s.appliance);
    for (const i of s.items ?? []) {
      const at = BATCHES[i]?.cookAt;
      if (at && at !== 'well') out.add(at);
    }
  }
  return out;
}

/** Batches the dish can need, special requests included. */
export function batchesOf(dish, INGREDIENTS) {
  const all = [...dish.stages.flatMap(s => s.items ?? []), ...dish.mods.flatMap(modItems)];
  return new Set(all.filter(i => INGREDIENTS[i]?.source === 'batch'));
}
