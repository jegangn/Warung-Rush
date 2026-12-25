// Windows are in seconds. perfectWindow starts when the food is done; okWindow follows it.
export const APPLIANCES = {
  wok:     { id: 'wok',     name: 'Wok',          art: 'appliance_wok',     perfectWindow: 2.5, okWindow: 2.5, cueWindow: 1.8, gas: true,  pullVerb: 'Angkat' },
  fryer:   { id: 'fryer',   name: 'Kuali Goreng', art: 'appliance_fryer',   perfectWindow: 3,   okWindow: 3,   cueWindow: 1.8, gas: true,  pullVerb: 'Angkat' },
  grill:   { id: 'grill',   name: 'Pemanggang',   art: 'appliance_grill',   perfectWindow: 3,   okWindow: 3,   cueWindow: 2,   gas: false, pullVerb: 'Angkat' },
  griddle: { id: 'griddle', name: 'Kuali Leper',  art: 'appliance_griddle', perfectWindow: 2.5, okWindow: 2.5, cueWindow: 1.8, gas: true,  pullVerb: 'Angkat' },
  pot:     { id: 'pot',     name: 'Periuk',       art: 'appliance_pot',     perfectWindow: 4,   okWindow: 4,   cueWindow: 2,   gas: true,  pullVerb: 'Angkat' },
  steamer: { id: 'steamer', name: 'Pengukus',     art: 'appliance_steamer', perfectWindow: 5,   okWindow: 5,   cueWindow: 2,   gas: true,  pullVerb: 'Angkat' },
};
