// Effects are applied by core/progress.js kitchenConfig. One desc and one cost per level.
export const UPGRADES = [
  { id: 'bay', group: 'kitchen', name: 'Extra Burner Bay', desc: ['One more cooking bay at every venue.', 'A second extra bay at every venue.'], costs: [400, 900], art: 'appliance_griddle' },
  { id: 'well', group: 'kitchen', name: 'Holding Well', desc: ['One more well for batch food.', 'Two more wells for batch food.', 'Three more wells for batch food.'], costs: [150, 300, 500], art: 'well_bain' },
  { id: 'heatlamp', group: 'kitchen', name: 'Heat Lamp', desc: ['Batch food stays fresh 25% longer.', 'Batch food stays fresh 50% longer.', 'Batch food stays fresh 75% longer.'], costs: [150, 250, 400], art: 'tray_steel' },
  { id: 'bigpot', group: 'kitchen', name: 'Bigger Pots', desc: ['+2 portions in every batch.', '+4 portions in every batch.', '+6 portions in every batch.'], costs: [150, 250, 400], art: 'appliance_pot' },
  { id: 'burner', group: 'kitchen', name: 'High-Pressure Burner', desc: ['Food cooks 10% faster.', 'Food cooks 18% faster.', 'Food cooks 25% faster.'], costs: [200, 350, 550], art: 'appliance_wok' },
  { id: 'plates', group: 'kitchen', name: 'More Plates', desc: ['+4 clean plates.', '+8 clean plates.'], costs: [150, 300], art: 'prop_plates' },
  { id: 'gas', group: 'kitchen', name: 'Bigger Gas Cylinder', desc: ['Gas lasts 50% longer.', 'Gas lasts twice as long.'], costs: [150, 250], art: 'prop_gas' },
  { id: 'fans', group: 'front', name: 'Fans and TV', desc: ['Customers wait 10% longer.', 'Customers wait 20% longer.', 'Customers wait 30% longer.'], costs: [150, 250, 350], art: 'tile_wall' },
  { id: 'tipjar', group: 'front', name: 'Tip Jar', desc: ['Tips are 20% bigger.', 'Tips are 40% bigger.', 'Tips are 60% bigger.'], costs: [150, 250, 350], art: 'prop_bell' },
  { id: 'helper', group: 'staff', name: 'Adik the Helper', desc: ['Adik washes a plate every few seconds.', 'Adik also swaps the gas and empties the bin.'], costs: [500, 3000], art: 'prop_sink' },
];

// Cost 0 = owned from the start (matches defaultSave in app/save.js).
export const COSMETICS = [
  { id: 'counter_steel', kind: 'counter', name: 'Steel Counter', cost: 0, art: 'counter_steel' },
  { id: 'counter_wood', kind: 'counter', name: 'Kampung Wood Counter', cost: 100, art: 'counter_wood' },
  { id: 'counter_marble', kind: 'counter', name: 'Kopitiam Marble Counter', cost: 150, art: 'counter_marble' },
  { id: 'plates_classic', kind: 'plates', name: 'Classic White Plates', cost: 0, art: 'vessel_plate' },
  { id: 'plates_floral', kind: 'plates', name: 'Floral Plates', cost: 100, art: 'vessel_plate' },
  { id: 'plates_enamel', kind: 'plates', name: 'Enamel Plates', cost: 150, art: 'vessel_plate' },
];
