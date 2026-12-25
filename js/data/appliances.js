// Windows are in seconds. perfectWindow starts when the food is done; okWindow follows it.
export const APPLIANCES = {
  wok:     { id: 'wok',     name: 'Wok',     art: 'appliance_wok',     perfectWindow: 2.5, okWindow: 2.5, cueWindow: 1.8, gas: true,  pullVerb: 'Take off' },
  fryer:   { id: 'fryer',   name: 'Fryer',   art: 'appliance_fryer',   perfectWindow: 3,   okWindow: 3,   cueWindow: 1.8, gas: true,  pullVerb: 'Take off' },
  grill:   { id: 'grill',   name: 'Grill',   art: 'appliance_grill',   perfectWindow: 3,   okWindow: 3,   cueWindow: 2,   gas: false, pullVerb: 'Take off' },
  griddle: { id: 'griddle', name: 'Griddle', art: 'appliance_griddle', perfectWindow: 2.5, okWindow: 2.5, cueWindow: 1.8, gas: true,  pullVerb: 'Take off' },
  pot:     { id: 'pot',     name: 'Pot',     art: 'appliance_pot',     perfectWindow: 4,   okWindow: 4,   cueWindow: 2,   gas: true,  pullVerb: 'Take off' },
  steamer: { id: 'steamer', name: 'Steamer', art: 'appliance_steamer', perfectWindow: 5,   okWindow: 5,   cueWindow: 2,   gas: true,  pullVerb: 'Take off' },
};
