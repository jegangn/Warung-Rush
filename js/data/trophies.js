// The trophy board, in the order it is shown. What earns each one is in core/trophies.js.
const ROWS = [
  ['first_plate', 'First Plate', 'Serve your first customer.', 'bronze', 'plate'],
  ['clean_sheet', 'Clean Sheet', 'Finish a day with nothing failed and nobody lost.', 'bronze', 'tick'],
  ['perfect_day', 'Perfect Day', 'Make every order of a day perfect.', 'gold', 'star'],
  ['on_a_roll', 'On a Roll', '15 perfect orders in a row.', 'bronze', 'flame'],
  ['unstoppable', 'Unstoppable', '40 perfect orders in a row.', 'gold', 'flame'],
  ['rush_tamer', 'Rush Tamer', 'Clear every rush hour on a day with two or more.', 'silver', 'clock'],
  ['crowd_pleaser', 'Crowd Pleaser', 'Send 30 customers home happy in one day.', 'silver', 'heart'],
  ['critics_choice', "Critic's Choice", 'Serve the food critic a perfect plate.', 'silver', 'notebook'],
  ['spotless', 'Spotless', "Get through the health officer's visit without a fine.", 'silver', 'clipboard'],
  ['rain_or_shine', 'Rain or Shine', 'Win a gold medal on a rainy day.', 'silver', 'umbrella'],
  ['by_heart', 'By Heart', 'Win a gold medal with recipe hints off.', 'gold', 'book'],
  ['regulars', 'Full House', 'Serve 500 customers.', 'bronze', 'crowd'],
  ['feed_the_nation', 'Feeding the Nation', 'Serve 2,500 customers.', 'gold', 'crowd'],
  ['gold_standard', 'Gold Standard', 'Win 10 gold medals.', 'silver', 'medal'],
  ['solid_gold', 'Solid Gold', 'Win gold on all 40 days.', 'gold', 'medal'],
  ['venue_1', "Tok Wan's Pride", 'Win a medal on all 8 days at Warung Tok Wan.', 'silver', 'wok'],
  ['venue_2', 'Night Market Star', 'Win a medal on all 8 days at Pasar Malam.', 'silver', 'lantern'],
  ['venue_3', 'Kopitiam Regular', 'Win a medal on all 8 days at Kopitiam Sin Heng.', 'silver', 'cup'],
  ['venue_4', 'Mamak Legend', 'Win a medal on all 8 days at Mamak 24 Jam.', 'silver', 'dough'],
  ['venue_5', 'Captain of the Coast', 'Win a medal on all 8 days at Restoran Tepi Laut.', 'silver', 'fish'],
  ['the_letter', 'A Letter from Tok Wan', 'Finish the last day.', 'gold', 'letter'],
  ['fully_kitted', 'Fully Kitted', 'Buy every upgrade in the shop.', 'gold', 'spanner'],
  ['full_menu', 'Full Menu', 'Own every dish.', 'silver', 'menu'],
  ['night_owl', 'Night Owl', 'Serve 50 good orders in one Open Late shift.', 'silver', 'moon'],
];

export const TROPHIES = ROWS.map(([id, name, how, tier, emblem]) => ({ id, name, how, tier, emblem }));
