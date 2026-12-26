# Food art ids

The ids come from `js/data`; `tests/data.test.js` fails if the lists below stop matching it.

Paint food without a container: the same painting is used in a steel tray, in the pan and on the plate. Liquids are a round pool, because in drinks they are drawn inside the glass.

## Dishes

| id | Name | Venue | Price (RM) | Vessel | Stages |
|---|---|---|---|---|---|
| teh_tarik | Teh Tarik | 1 | 2.50 | vessel_glass_mug | add to vessel: teh_pekat, susu_pekat; fill air_panas; tarik timing ×2 |
| kopi_o | Kopi O | 1 | 2.00 | vessel_cup_saucer | add to vessel: kopi_pekat, gula; fill air_panas; kacau ×3 |
| teh_o_ais_limau | Teh O Ais Limau | 1 | 3.00 | vessel_tall_glass | add to vessel: teh_pekat, gula; fill air_panas; kacau ×3; add to vessel: ais, limau |
| nasi_lemak | Nasi Lemak | 1 | 5.00 | vessel_leaf_plate | add to vessel: nasi, sambal, telur_rebus, timun, kacang_bilis |
| mee_goreng | Mee Goreng Mamak | 1 | 7.00 | vessel_plate | add to wok: bawang_putih, tauhu, mee_kuning, sos_mee, telur, taugeh; wok 8 s, toss, toss → mee_goreng; add to vessel: limau, bawang_goreng |
| nasi_goreng_kampung | Nasi Goreng Kampung | 1 | 7.50 | vessel_plate | add to wok: bawang_merah, cili_padi, ikan_bilis, telur, nasi, kangkung; wok 8 s, toss, toss → nasi_goreng; add to vessel: timun, bawang_goreng |
| pisang_goreng | Pisang Goreng | 1 | 4.00 | vessel_basket | add to fryer: pisang, tepung_goreng; fryer 7 s, turn → pisang_goreng; add to vessel: sambal_kicap |
| cucur_udang | Cucur Udang | 1 | 6.50 (unlock 150) | vessel_plate | add to fryer: tepung_goreng, udang, kucai, taugeh; fryer 8 s, flip → cucur_udang; potong ×3; add to vessel: sos_cili, timun |
| lontong | Lontong | 1 | 6.50 (unlock 150) | vessel_bowl | add to vessel: nasi_impit, kuah_lodeh; add to vessel: telur_rebus, sambal, bawang_goreng |
| bubur_kacang | Bubur Kacang Hijau | 1 | 4.50 (unlock 150) | vessel_bowl | add to vessel: kacang_hijau, gula_melaka, santan; kacau ×4 → bubur_kacang |
| satay | Satay | 2 | 9.00 | vessel_leaf_plate | add to grill: satay_ayam; grill 9 s, turn, baste → satay_masak; add to vessel: kuah_kacang, nasi_impit, timun, bawang_merah |
| apam_balik | Apam Balik | 2 | 5.00 | vessel_paper | add to griddle: adunan_apam, mentega, gula, kacang_tumbuk, jagung; griddle 6.5 s → apam_terbuka; lipat ×2 → apam_balik |
| burger_jalanan | Burger Jalanan | 2 | 7.50 (unlock 200) | vessel_paper | add to griddle: mentega, daging_burger, telur; griddle 7.5 s, flip → burger_telur; add to vessel: roti_burger, kobis, sos_cili, mayonis |
| keropok_lekor | Keropok Lekor | 2 | 4.50 | vessel_paper | add to fryer: keropok_lekor; fryer 6.5 s, turn → keropok_goreng; potong ×3; add to vessel: sos_cili |
| ayam_berempah | Ayam Goreng Berempah | 2 | 8.00 | vessel_basket | add to vessel: ayam_mentah, rempah, tepung_goreng; kacau ×4; fryer 9 s, turn, turn → ayam_goreng; add to vessel: daun_kari, sos_cili |
| air_bandung | Air Bandung | 2 | 3.00 | vessel_tall_glass | add to vessel: sirap, susu_cair; fill air_sejuk; kacau ×3; add to vessel: ais |
| jagung_bakar | Jagung Bakar | 2 | 5.00 | vessel_paper | add to grill: jagung_tongkol; grill 8.5 s, turn, baste → jagung_bakar; add to vessel: mentega, susu_pekat |
| ayam_percik | Ayam Percik | 2 | 11.00 (unlock 300) | vessel_leaf_plate | add to grill: ayam_mentah; grill 12 s, turn, baste, baste → ayam_percik; add to vessel: kuah_percik, timun, bawang_merah |
| laksam | Laksam | 2 | 8.00 (unlock 250) | vessel_bowl | add to vessel: laksam_gulung; potong ×4 → laksam_potong; add to vessel: kuah_laksam, kacang_panjang, taugeh, timun, daun_kesum, sambal |
| roti_bakar | Roti Bakar & Telur Separuh Masak | 3 | 6.50 | vessel_plate | add to grill: roti_putih; grill 5.5 s, flip → roti_bakar; add to vessel: mentega, kaya; add to pot: telur; pot 5 s → telur_separuh; add to vessel: kicap, lada_putih |
| roti_kukus | Roti Kukus | 3 | 5.00 (unlock 200) | vessel_plate | add to steamer: roti_putih; steamer 6 s → roti_kukus; add to vessel: mentega, kaya; potong ×2 |
| kopi_ais | Kopi Ais | 3 | 3.50 | vessel_tall_glass | add to vessel: kopi_pekat, susu_pekat; fill air_panas; kacau ×3; add to vessel: ais |
| cham | Kopi Cham | 3 | 3.50 | vessel_cup_saucer | add to vessel: kopi_pekat, teh_pekat, susu_pekat; fill air_panas; tarik timing ×2 |
| char_kuey_teow | Char Kuey Teow | 3 | 10.00 | vessel_oval_plate | add to wok: bawang_putih, udang, kuey_teow, kicap, telur, taugeh, kerang, kucai; wok 8.5 s, toss, toss → char_kuey_teow |
| mi_kari | Mi Kari | 3 | 9.00 | vessel_bowl | add to pot: mee_kuning, taugeh; pot 6 s, stir → mi_celur; add to vessel: kuah_kari, tauhu, telur_rebus, daun_pudina |
| nasi_ayam | Nasi Ayam | 3 | 9.00 | vessel_plate | add to vessel: ayam_kukus; potong ×4 → ayam_potong; add to vessel: nasi_minyak, timun, kicap, sos_cili |
| pau | Pau Ayam | 3 | 4.50 | vessel_basket | add to vessel: doh_pau, inti_ayam; lipat ×4 → pau_mentah; steamer 7 s → pau_kukus |
| cendol | Cendol | 3 | 6.00 (unlock 250) | vessel_dessert_bowl | fill ais_kisar; add to vessel: cendol_hijau, kacang_merah, santan, gula_melaka |
| tau_fu_fah | Tau Fu Fah | 3 | 4.50 (unlock 200) | vessel_bowl | add to vessel: tauhu_lembut; kacau ×4 → tau_fu_fah; add to vessel: gula_melaka |
| hor_fun | Kai Si Hor Fun | 3 | 10.50 (unlock 300) | vessel_bowl | add to vessel: ayam_kukus; potong ×4 → ayam_suwir; add to pot: kuey_teow, udang; pot 5.5 s, stir → hor_fun_rebus; add to vessel: sup_ayam, kucai, bawang_goreng |
| roti_canai | Roti Canai | 4 | 3.50 | vessel_steel_tray | tebar ×4 → roti_doh; griddle 6 s, flip → roti_canai; tepuk ×2; add to vessel: kuah_dal |
| roti_telur | Roti Telur | 4 | 5.00 | vessel_steel_tray | tebar ×4 → roti_doh; add to vessel: telur, bawang_merah; lipat ×2; griddle 7 s, flip → roti_telur; add to vessel: kuah_dal, kuah_kari |
| murtabak | Murtabak Daging | 4 | 10.00 | vessel_steel_tray | tebar ×4 → roti_doh; add to vessel: daging_cincang, telur, bawang_merah; lipat ×4; griddle 8.5 s, flip, flip → murtabak; potong ×3; add to vessel: kuah_kari, acar_bawang |
| tosai | Tosai | 4 | 4.00 | vessel_steel_tray | add to griddle: adunan_tosai; griddle 6.5 s, baste → tosai; lipat ×2; add to vessel: kuah_dal, chutney_kelapa |
| teh_ais | Teh Ais | 4 | 3.50 | vessel_tall_glass | add to vessel: teh_pekat, susu_pekat; fill air_panas; tarik timing ×2; add to vessel: ais |
| nasi_kandar | Nasi Kandar | 4 | 11.00 | vessel_plate | add to vessel: nasi, ayam_goreng; potong ×3; add to vessel: bendi, kobis, telur_rebus; add to vessel: kuah_kari, kuah_dal |
| roti_tisu | Roti Tisu | 4 | 7.00 (unlock 250) | vessel_steel_tray | tebar ×6 → roti_doh; griddle 5.5 s, flip → roti_tisu; lipat timing ×2; add to vessel: gula, susu_pekat |
| mee_rebus | Mee Rebus | 4 | 7.50 (unlock 200) | vessel_bowl | add to vessel: mee_kuning, kuah_rebus; kacau ×3 → mee_rebus; add to vessel: telur_rebus, tauhu, cili_hijau, bawang_goreng, limau |
| pasembur | Pasembur | 4 | 9.00 (unlock 250) | vessel_plate | add to fryer: tepung_goreng, udang, kucai; fryer 7.5 s, flip → cucur_udang; potong ×4 → cucur_potong; add to vessel: sengkuang_timun, tauhu, telur_rebus, kuah_kacang; kacau ×3 → kuah_siram |
| ikan_bakar | Ikan Bakar | 5 | 16.00 | vessel_oval_plate | add to grill: daun_pisang, ikan, sambal; grill 10 s, flip, baste → ikan_bakar; add to vessel: limau, bawang_merah, sambal_kicap |
| asam_laksa | Asam Laksa | 5 | 10.00 | vessel_bowl | add to pot: mee_laksa; pot 6 s, stir → laksa_rebus; add to vessel: kuah_laksa, timun, nanas, bawang_merah, bunga_kantan, daun_pudina, petis |
| sambal_udang_petai | Sambal Udang Petai | 5 | 18.00 (unlock 350) | vessel_oval_plate | add to wok: bawang_merah, cili_giling, belacan, udang, petai; wok 8.5 s, stir, toss → sambal_udang_petai; add to vessel: nasi, timun |
| kangkung_belacan | Kangkung Belacan | 5 | 9.00 | vessel_plate | add to vessel: belacan, cili_padi, bawang_putih; tumbuk ×5 → rempah_tumbuk; add to vessel: kangkung; wok 6 s, toss → kangkung_belacan |
| ais_kacang | Ais Kacang | 5 | 7.50 (unlock 250) | vessel_dessert_bowl | add to vessel: kacang_merah, jagung, cincau, cendol_hijau; kisar ×5 → gunung_ais; add to vessel: sirap, gula_melaka, susu_cair, kacang_tumbuk |
| nasi_rendang | Nasi Rendang | 5 | 13.00 | vessel_leaf_plate | add to fryer: papadom; fryer 5 s, turn → papadom_goreng; add to vessel: nasi, rendang, sambal, timun |
| sotong_goreng_tepung | Sotong Goreng Tepung | 5 | 13.00 | vessel_basket | add to vessel: sotong, telur, tepung_goreng; kacau ×4; fryer 6.5 s, stir → sotong_goreng; add to vessel: limau, daun_kari, sos_cili |
| air_kelapa | Air Kelapa | 5 | 5.00 (unlock 150) | vessel_tall_glass | fill air_kelapa; add to vessel: ais, isi_kelapa |
| mee_udang | Mee Udang | 5 | 17.00 (unlock 350) | vessel_bowl | add to pot: mee_kuning, taugeh; pot 5.5 s, stir → mi_celur; add to wok: udang_besar; wok 6 s, toss → udang_masak; add to vessel: kuah_udang, telur_rebus, kucai, limau |

## Tray ingredients

Raw, top-down, as they look in a steel tray.

- `acar_bawang`: Pickled onion: thin shallot rings dyed bright pink, wet and glossy, a few green chilli slices.
- `adunan_apam`: Apam batter: a smooth pale-yellow pool with small air bubbles on the surface.
- `adunan_tosai`: Tosai batter: an off-white, slightly grainy fermented pool with tiny pinholes.
- `air_kelapa`: Coconut water: a clear pool with a faint milky green tint. Pour source only, never in a tray.
- `air_panas`: Hot water: a clear pool with a light blue-grey tint, bright highlights and a hint of steam. Pour source only, never in a tray.
- `air_sejuk`: Cold water: a clear, cooler blue pool with crisp highlights. Pour source only, never in a tray.
- `ais`: Ice: a heap of clear tube ice and cubes with white cores, sharp glints and wet edges.
- `ais_kisar`: Shaved ice: a loose white mound of fine snowy flakes with blue shadows. Poured into cendol, never in a tray.
- `asam_boi`: Dried sour plums: three wrinkled red-brown balls dusted with white salt.
- `ayam_burger`: Raw chicken patty: a pale pink-beige round with a coarse, matt surface.
- `ayam_mentah`: Raw chicken pieces: a pink thigh and drumstick with pale yellowish skin, moist sheen.
- `bawang_goreng`: Fried shallots: a loose pile of thin, curled, crisp golden-brown shreds.
- `bawang_merah`: Sliced red shallots: thin purple rings with white layers, some separated.
- `bawang_putih`: Chopped garlic: a small heap of ivory bits, with one or two whole peeled cloves.
- `belacan`: Fermented shrimp paste: a dense, matt purple-brown block with one crumbly cut edge.
- `bendi`: Okra: short green pods with ridges, a few cut across to show the star shape and white seeds.
- `bunga_kantan`: Torch ginger bud: finely sliced pink petals fading to white, around half a pointed bud.
- `cendol_hijau`: Cendol: short, plump, glossy pandan-green jelly worms in a tangled pile.
- `chutney_kelapa`: Coconut chutney: a thick, grainy white scoop with mustard seeds and one curry leaf.
- `cili_giling`: Ground chilli: a wet, bright red paste with visible seeds. Lighter and rawer than sambal, no oil ring.
- `cili_hijau`: Green chilli: large green chillies sliced on the slant, pale inside with white seeds.
- `cili_padi`: Bird chillies: small, thin, shiny red and green pods, some cut into rings.
- `cincau`: Grass jelly: shiny black-brown cubes with sharp edges and pale reflections.
- `coklat`: Chocolate: a loose pile of dark brown chocolate rice. No brand look.
- `daging_burger`: Raw beef patty: a deep red-brown round with coarse mince texture and white fat flecks.
- `daging_cincang`: Spiced minced beef: crumbly brown mince with onion bits and yellow curry oil.
- `daun_kari`: Curry leaves: two sprigs of small, pointed, dark green leaflets on a thin stem.
- `daun_kesum`: Laksa leaves: three sprigs of narrow, pointed green leaves with a dark mark across the middle, on reddish stems.
- `daun_pisang`: Banana leaf: a folded rectangle, deep green with parallel veins and a waxy sheen.
- `daun_pudina`: Mint: a small bunch of crinkled, toothed, bright green leaves.
- `doh_pau`: Pau dough: smooth, matt white dough balls with a light dusting of flour.
- `gula`: Sugar: a mound of fine white crystals with tiny sparkles.
- `gula_melaka`: Palm sugar syrup: a thick, glossy pool of very dark caramel, amber at the thin edge.
- `halia`: Ginger: thin yellow slices with fibrous edges, beside a piece of tan root.
- `ikan`: Raw ikan kembung: one whole silver fish with a blue-green back, scored side and clear eye.
- `ikan_bilis`: Raw dried anchovies: small silver-grey fish in a loose pile. No peanuts.
- `inti_ayam`: Chicken filling: pale, diced chicken in light brown sauce with spring onion bits.
- `isi_kelapa`: Young coconut: soft, see-through white strips of flesh, scraped with a spoon, curled at the edges.
- `jagung`: Sweetcorn: a pile of plump, shiny yellow kernels.
- `jagung_tongkol`: Raw corn cob: one whole pale-yellow cob with neat rows and a little green husk at the end.
- `kacang_bilis`: Fried peanuts and anchovies. (Already in exemplars.js.)
- `kacang_merah`: Sweet red beans: glossy, dark maroon kidney beans in a little syrup.
- `kacang_panjang`: Long beans: raw green pods sliced short, a few thin rounds showing the pale inside.
- `kacang_tumbuk`: Crushed roasted peanuts: uneven tan crumbs with some brown skin.
- `kangkung`: Raw water spinach: long, pointed green leaves with pale hollow stems, cut in lengths.
- `kaya`: Coconut jam: a thick, glossy golden-green spread with a knife swirl.
- `keju`: Grated cheese: a fluffy pile of short, pale-orange shreds.
- `kerang`: Shelled cockles: plump orange-red blobs with dark edges, wet and shiny.
- `keropok_lekor`: Raw keropok lekor: thick grey-beige fish sausages, matt, lightly floured.
- `kicap`: Dark soy sauce: a near-black glossy pool, red-brown at the thin edge.
- `kobis`: Cabbage: shredded pale-green and white ribbons.
- `kopi_pekat`: Coffee concentrate: a round, near-black pool with thin brown froth at the edge.
- `kucai`: Chinese chives: flat, dark green strips cut in 3 cm lengths.
- `kuey_teow`: Raw flat rice noodles: wide, slippery white ribbons, folded over each other.
- `lada_putih`: White pepper: a small heap of fine, beige-grey powder.
- `laksam_gulung`: Laksam rolls: four thick, smooth white rolls of rice-noodle sheet, the wound layers visible at one end.
- `limau`: Calamansi: small round limes, two halves cut side up with orange flesh, one whole green.
- `mayonis`: Mayonnaise: a glossy cream-white squiggle.
- `mee_kuning`: Raw yellow noodles: thick, round, oily yellow strands in loose coils.
- `mee_laksa`: Raw laksa noodles: thick, round, translucent white strands in a neat coil.
- `mentega`: Butter: two pale-yellow pats, soft at the corners, with a slight melt sheen.
- `nanas`: Pineapple: small, juicy yellow sticks with visible fibres.
- `nasi_impit`: Compressed rice: white cubes with faint grain texture and soft edges.
- `papadom`: Raw papadom: thin, matt, pale-yellow discs with dark specks, stacked off-centre.
- `petai`: Petai beans: flat, bright green, almond-shaped beans, some split in half.
- `petis`: Prawn paste: a thick, sticky, black-brown spoonful with a strong shine.
- `pisang`: Ripe banana: peeled pieces cut lengthwise, cream-yellow with a darker core.
- `rempah`: Fried chicken spice rub: coarse turmeric-yellow paste with serai threads and red chilli flecks.
- `roti_burger`: Burger bun: both halves open side by side, toasted cream cut faces up, brown crust rim. The filling is drawn on the left half.
- `roti_putih`: White bread: two thick square slices with a thin brown crust and a fine crumb.
- `sambal_kicap`: Soy chilli dip: a dark brown pool full of pounded red and green cili padi and garlic.
- `santan`: Coconut milk: a smooth, opaque, warm-white pool.
- `satay_ayam`: Raw chicken satay: four bamboo sticks of small turmeric-yellow cubes, moist.
- `satay_daging`: Raw beef satay: four bamboo sticks of small dark red-brown cubes with a yellow marinade.
- `sengkuang_timun`: Shredded jicama and cucumber: a tall heap of crisp white and pale green matchsticks, some with dark green skin.
- `sirap`: Rose syrup: a clear, deep red-pink glossy pool.
- `sirap_halia`: Ginger syrup: a clear, light amber pool with slivers of ginger.
- `sos_cili`: Chilli sauce: a smooth, bright orange-red glossy pool.
- `sos_mee`: Mee goreng sauce: a thick, dark red-brown pool with chilli seeds and an oily edge.
- `sotong`: Raw squid: white rings with a purple-flecked skin edge and a few tentacles, wet.
- `susu_cair`: Evaporated milk: a thin, pale-cream pool, much runnier than susu pekat.
- `susu_pekat`: Condensed milk: a thick, ivory-yellow pool with a slow ribbon swirl and strong gloss.
- `taugeh`: Bean sprouts: crisp white stems with small yellow heads, tangled.
- `tauhu`: Fried tofu: golden-brown cubes with some cut faces showing a white, spongy inside.
- `teh_pekat`: Tea concentrate: a round, deep red-brown pool, translucent orange at the edge.
- `telur`: Raw egg: cracked, a domed orange yolk in a clear, glossy white.
- `telur_mata`: Fried egg: a white disc with lacy brown edges and a runny orange yolk.
- `telur_rebus`: Half a hard-boiled egg, cut side up. (Already in exemplars.js.)
- `tepung_goreng`: Frying flour: a soft, pale-cream powder mound with a few lumps and a spoon mark.
- `timun`: Cucumber slices. (Already in exemplars.js.)
- `udang`: Raw prawns: curled, translucent grey-blue bodies, peeled, tails on.
- `udang_besar`: Raw big prawns: whole, in the shell, with heads, legs and long feelers, grey-blue and banded.

## Batch foods

Cooked ahead. Each one is shown in a well (reacts to `o.amount`) and as one portion on the plate.

- `ayam_goreng`: Spiced fried chicken pieces piled in a tray. Reacts to doneness as well, because it is cooked in the fryer. (Already in exemplars.js.)
- `ayam_kukus`: Steamed chicken: whole pale-ivory pieces with smooth, shiny skin and a little clear juice. Also shown on the plate under ayam_potong.
- `kacang_hijau`: Mung bean porridge: thick and olive green, whole and burst beans with pale yellow insides.
- `kuah_dal`: Dal: a thick, yellow, soupy pool with split lentils, carrot bits, mustard seeds and a curry leaf.
- `kuah_kacang`: Peanut sauce: a coarse, orange-brown pool with crushed nuts and red oil at the edge.
- `kuah_kari`: Curry: a rich, orange-brown pool with red oil spots and a curry leaf. Also fills the whole bowl in mi kari.
- `kuah_laksa`: Asam laksa broth: a cloudy, red-brown pool with flaked fish. Matt, almost no oil. Also fills the whole bowl; cooked in the pot.
- `kuah_laksam`: Laksam gravy: a creamy white pool with pounded fish, black pepper and shallot. Fills the whole bowl.
- `kuah_lodeh`: Lodeh gravy: a pale yellow coconut pool with cabbage, long beans, carrot and tofu. The vegetables lie in a ring, because the rice cakes cover the middle.
- `kuah_percik`: Percik sauce: a thick, orange coconut pool with ground chilli and red oil. Lies under the chicken on the plate.
- `kuah_rebus`: Mee rebus gravy: a thick, glossy, orange-brown sweet potato pool with ground peanut and dried prawn.
- `kuah_udang`: Prawn gravy: a deep red-orange pool with red oil and chilli. Fills the whole bowl.
- `nasi`: Rice: a mound of single white grains. (Already in exemplars.js.)
- `nasi_minyak`: Chicken rice: a mound of glossy, pale-gold grains with a pandan leaf tip and a little fried garlic.
- `rendang`: Beef rendang: dark brown chunks in thick, dry, oily coconut paste with daun limau purut strips.
- `sambal`: Sambal tumis: thick, dark red chilli paste with oil at the edge. (Already in exemplars.js.)
- `sup_ayam`: Chicken and prawn broth: a clear golden pool, darker at the edge, with red prawn oil dots. Fills the whole bowl.
- `tauhu_lembut`: Silken tofu: one smooth, shiny ivory surface with shallow scoop marks.

## Cooked results

Described at perfect doneness (`d` = 1), top-down. Results of taps stages (roti_doh, pau_mentah, ayam_potong, rempah_tumbuk, gunung_ais, apam_balik, bubur_kacang, laksam_potong, tau_fu_fah, ayam_suwir, mee_rebus, cucur_potong, kuah_siram) do not cook further under this id.

- `apam_balik`: Folded apam: a golden-brown half-moon with a crisp, lacy edge; peanuts and corn spill from the open side.
- `apam_terbuka`: Open apam in the pan: a round, honeycombed golden pancake covered in crushed peanut, sugar, corn and melting butter.
- `ayam_goreng`: Spiced fried chicken, deep golden-brown with crisp rempah crumbs. (Already in exemplars.js.)
- `ayam_percik`: Grilled chicken leg in split bamboo, glazed orange-red, with char bars and black edges.
- `ayam_potong`: Chopped steamed chicken: neat slices side by side, ivory skin on top, white meat at the cuts. Must cover ayam_kukus.
- `ayam_suwir`: Shredded steamed chicken: a loose heap of ivory meat fibres. Must cover ayam_kukus.
- `bubur_kacang`: Mung bean porridge browned by palm sugar, with coconut milk swirled through it. Must cover kacang_hijau, gula_melaka and santan.
- `burger_telur`: Burger patty wrapped in a thin omelette: a square golden egg parcel, browned in spots, dark patty at the edge.
- `char_kuey_teow`: Flat, dark-glazed noodle ribbons with charred edges, prawns, egg bits, taugeh, cockles and kucai.
- `cucur_potong`: Prawn fritter cut in thick slices: golden crust, pale soft inside with chives and prawn. Replaces cucur_udang.
- `cucur_udang`: A round, craggy, deep golden fritter with one orange prawn on top, green kucai and crisp lace at the edge.
- `gunung_ais`: A tall mound of fine shaved ice seen from above: white with blue shadows, bright peak off-centre. Hides the toppings below.
- `hor_fun_rebus`: Blanched flat rice noodles: silky, folded white ribbons with halved orange prawns.
- `ikan_bakar`: Whole grilled fish on a charred banana leaf, covered in dark red sambal with black char lines and oily shine.
- `jagung_bakar`: Grilled corn cob: deep yellow kernels with brown and black charred patches and a buttery shine.
- `kangkung_belacan`: Wilted dark green leaves and stems with red chilli bits, in a thin, glossy brown sauce.
- `keropok_goreng`: Fried keropok lekor: wrinkled, golden-brown sausages cut on the slant, grey-beige inside.
- `kuah_siram`: Peanut sauce poured over a plate: orange-red, draped over the food, with gaps at the edge. Must cover kuah_kacang.
- `laksa_rebus`: Cooked laksa noodles: a loose nest of thick, shiny, opaque white strands.
- `laksam_potong`: Laksam rolls cut into short lengths, some on their side, some showing the wound cut face. Must cover laksam_gulung.
- `mee_goreng`: Mee goreng as it sits in the wok or on the plate. (Already in exemplars.js.)
- `mee_rebus`: Yellow noodles coated in thick, shiny orange-brown gravy, strands showing through. Must cover mee_kuning and kuah_rebus.
- `mi_celur`: Blanched yellow noodles: a soft, wet, shiny nest with taugeh between the strands.
- `murtabak`: A thick, square, folded parcel with crisp brown blisters; egg and meat show through the thin dough.
- `nasi_goreng`: Fried rice: separate, light-brown grains with egg, ikan bilis, red chilli and dark green kangkung.
- `papadom_goreng`: Fried papadom: large, bubbled, crisp, pale-gold discs with wavy edges.
- `pau_kukus`: Steamed pau: a puffy, bright white bun with a pleated swirl in the centre and a soft sheen.
- `pau_mentah`: Raw pau: the same pleated bun, smaller, matt and slightly cream. No dome shine.
- `pisang_goreng`: Banana fritters: three long pieces in craggy, crisp, golden batter.
- `rempah_tumbuk`: Pounded belacan and chilli: a coarse, damp, red-brown paste with seeds and garlic bits, in a loose smear.
- `roti_bakar`: Charcoal toast: two square slices, golden-brown with darker grill marks and crisp edges.
- `roti_canai`: A golden disc with spiral flaky layers, brown blisters and a ragged edge.
- `roti_doh`: Stretched roti dough: a very thin, oily, cream sheet with ruffled edges, almost see-through.
- `roti_kukus`: Steamed bread: thick, square, very soft white slices with a slightly damp surface.
- `roti_telur`: A square, folded roti with golden-brown spots; yellow egg and onion show through and at the edges.
- `roti_tisu`: Paper-thin crisp roti. Seen from above it reads as a wide, golden, translucent cone with fine folds towards one tip.
- `sambal_udang_petai`: Curled orange-pink prawns and bright green petai in thick, dark red, oily sambal.
- `satay_masak`: Grilled satay: four sticks with caramelised yellow-brown cubes, charred corners and oily shine.
- `sotong_goreng`: Fried squid: a pile of light golden, crisp, battered rings with a few curled tentacles.
- `tau_fu_fah`: Thin, silky sheets of tofu pudding, scooped and overlapping. Must cover tauhu_lembut.
- `telur_separuh`: Two soft-boiled eggs cracked in a small saucer: runny orange yolks in cloudy, half-set white.
- `tosai`: A large, thin, round pancake with a brown spiral, crisp lacy edge and paler centre.
- `udang_masak`: Whole big prawns cooked in the shell: glossy red-orange bodies with pale bands, heads, legs and feelers.
