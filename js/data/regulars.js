// The people behind the names in CUSTOMERS, in the same order.
// [name, favourite dish, who they are (80 characters), what they say as a regular (60 characters)]
const ROWS = [
  ['Makcik Ros', 'nasi_lemak', 'Sold kuih for thirty years. Judges every sambal, starting with yours.', 'More sambal. No, more than that.'],
  ['Uncle Lim', 'roti_bakar', 'Retired watch repairer. Says he is not hungry, then finishes the plate.', 'I only came to sit. Well, since you are asking.'],
  ['Pak Samad', 'pisang_goreng', 'Retired postman. Knows every gate, every dog and the best chair for tea.', 'Same chair, same time. Sit down when you can.'],
  ['Aunty Chong', 'pau', 'Runs the hair salon. If it happened in this town, she heard it first.', 'Eat first, gossip after. Actually, both.'],
  ['Priya', 'kangkung_belacan', 'Law student with a very heavy bag. Practises her arguments on the menu.', 'No objections. Same again, please.'],
  ['Raju', 'nasi_kandar', 'Lorry driver. Plans every route around where he can stop to eat.', 'I drove past four other places to get here.'],
  ['Mei Ling', 'kopi_ais', "Bank teller. Counts other people's money all day, and her own coffees.", 'This is number two today. Do not tell anyone.'],
  ['Hafiz', 'mee_goreng', 'Motorcycle mechanic. Scrubs his hands twice and still leaves a print.', 'Your burner sounds healthy. I know engines.'],
  ['Siti', 'keropok_lekor', 'Nurse, just off the night shift. Has stopped asking which meal this is.', 'Twelve hours on my feet. This is the good part.'],
  ['Amir', 'ayam_berempah', 'Delivery rider. Eats fast, parks badly and always says thank you.', 'For once, the order I pick up is mine.'],
  ['Ah Kow', 'cham', 'Owns the hardware shop. Has the right screw for everything, somewhere.', 'Anything loose in the kitchen? I have a box for that.'],
  ['Tok Wan', 'teh_tarik', 'Your grandfather. He handed over the stall and kept all his opinions.', 'Not bad. Even my knees agree.'],
  ['Kak Long', 'nasi_rendang', 'Eldest of seven. Nobody has ever left her table hungry.', 'And you, have you eaten? You look thin.'],
  ['Abang Din', 'satay', 'Drives the school van. After thirty children, your queue is quiet.', 'Ten for here. Ten for the road.'],
  ['Cikgu Aminah', 'mi_kari', 'Taught maths to half the town. They still sit up straight when she walks in.', 'Full marks. Do not let it go to your head.'],
  ['Uncle Muthu', 'teh_ais', 'Forty years on the railway. Still arrives five minutes early.', 'The trains were late. You never are.'],
  ['Aunty Devi', 'asam_laksa', 'Grows jasmine and chillies. The chillies have won two prizes.', 'I tried to make this at home. Twice.'],
  ['Wei Jie', 'char_kuey_teow', 'Computer science student. Sleeps at dawn and eats when he remembers.', 'I ran the numbers. It is always worth the queue.'],
  ['Farah', 'nasi_goreng_kampung', 'Librarian. Speaks softly, laughs loudly, never folds a page.', 'I would renew this plate if I could.'],
  ['Pak Mat', 'kopi_o', 'Looks after the surau garden. Up before the birds, and proud of it.', 'Coffee first. Then good morning.'],
  ['Kavitha', 'tosai', 'Pharmacist. Can read any handwriting, even yours.', 'Once a day, with food. This is the food.'],
  ['Ah Seng', 'ikan_bakar', 'Weekend fisherman. The one that got away grows every month.', 'Better than mine. Mine is still in the sea.'],
  ['Nurul', 'apam_balik', 'Form Five student. Does her homework at your table, or says she does.', 'One more exam, then I try the whole menu.'],
  ['Encik Razak', 'nasi_ayam', 'Works at the district office. Lunch is one hour, not a minute less.', 'Approved. No form needed.'],
  ['Puan Salmah', 'jagung_bakar', 'Seamstress. Knows your size from across the road, and will say so.', 'Bring me that apron. I will fix the pocket.'],
  ['Suresh', 'roti_telur', 'Coaches the under-twelves at football. Has no voice left by Sunday.', 'We won one nil. I am still shaking.'],
  ['Xin Yi', 'sotong_goreng_tepung', 'Plays badminton for the state juniors. Eats like a doubles pair.', 'Coach said eat well. Coach did not say how much.'],
  ['Jelani', 'murtabak', 'Night guard. Your breakfast crowd is his dinner crowd.', 'Quiet night. Now it is a good one.'],
  ['Anak Tok Ketua', 'air_bandung', "The village head's son. Pays in coins and counts them twice.", 'When I am village head, you get a medal.'],
  ['Gurdeep', 'roti_canai', 'Runs the sports shop. Talks hockey until the food arrives.', 'Wait. No talking now. Food.'],
];

export const REGULARS = Object.fromEntries(ROWS.map(([name, fav, about, says]) => [name, { fav, about, says }]));

// The line under "Daily Special", by weekday (0 = Sunday).
export const DAILY_BLURBS = [
  'Sunday. Tok Wan wrote the menu slowly, over two cups of tea.',
  'Monday. Everyone is back at work, and everyone needs feeding.',
  'Tuesday will be quiet, says Tok Wan. He has been wrong before.',
  'Middle of the week. Tok Wan chose the dishes and will not discuss it.',
  'Thursday. Tok Wan went to the market early. This is what looked good.',
  'Friday. Long lunches, big appetites and a menu to match.',
  'Saturday. Nobody is cooking at home, and Tok Wan knows it.',
];
