// Food cooked ahead and held in a well. Times in seconds.
export const BATCHES = {
  nasi:        { id: 'nasi',        name: 'Nasi',             cookAt: 'well',    cookTime: 12, portions: 10, freshFor: 130 },
  nasi_minyak: { id: 'nasi_minyak', name: 'Nasi Minyak',      cookAt: 'well',    cookTime: 13, portions: 8,  freshFor: 120 },
  sambal:      { id: 'sambal',      name: 'Sambal Tumis',     cookAt: 'well',    cookTime: 10, portions: 8,  freshFor: 140 },
  ayam_goreng: { id: 'ayam_goreng', name: 'Ayam Goreng',      cookAt: 'fryer',   cookTime: 10, portions: 6,  freshFor: 90,
    actions: [{ kind: 'turn', at: 0.45 }] },
  kuah_kacang: { id: 'kuah_kacang', name: 'Kuah Kacang',      cookAt: 'well',    cookTime: 11, portions: 8,  freshFor: 130 },
  ayam_kukus:  { id: 'ayam_kukus',  name: 'Ayam Kukus',       cookAt: 'steamer', cookTime: 12, portions: 6,  freshFor: 100 },
  kuah_kari:   { id: 'kuah_kari',   name: 'Kuah Kari',        cookAt: 'well',    cookTime: 12, portions: 8,  freshFor: 130 },
  kuah_dal:    { id: 'kuah_dal',    name: 'Kuah Dal',         cookAt: 'well',    cookTime: 10, portions: 10, freshFor: 130 },
  kuah_laksa:  { id: 'kuah_laksa',  name: 'Kuah Asam Laksa',  cookAt: 'pot',     cookTime: 12, portions: 8,  freshFor: 120,
    actions: [{ kind: 'stir', at: 0.4 }] },
  rendang:     { id: 'rendang',     name: 'Rendang Daging',   cookAt: 'well',    cookTime: 15, portions: 6,  freshFor: 160 },
};
