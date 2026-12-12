-- Demo data for the hackathon. Safe to re-run: wipes the quests schema first.
-- Sponsors are real Beach, Please! partners (beach-please.ro/partners); the quests, prizes and numbers are simulated.
-- The first part is the original seed; the "Real sponsors" part at the end turns it into the current state.

truncate quests.votes, quests.promo_variants, quests.reactions, quests.taps, quests.trail_points,
         quests.friendships, quests.submissions, quests.rewards, quests.quests,
         quests.participants, quests.crews, quests.brands cascade;

insert into quests.brands (id, name, slug, color, tagline, budget_eur, is_festival) values
  ('00000000-0000-4000-a000-000000000001', 'Beach, Please!', 'festival', '#00ff00', 'Festivalul', 0, true),
  ('00000000-0000-4000-a000-000000000002', 'Breeze', 'breeze', '#00c2a8', 'Răcoritoare cu sare de mare', 1500, false);

insert into quests.quests (id, code, brand_id, title, description, brief, must_show, verify_rules, target, points, reward, clips_wanted, deadline, emoji, sort, crew_min) values
  ('00000000-0000-4000-b000-000000000001', 'apus',
   '00000000-0000-4000-a000-000000000002',
   'Apus cu gașca',
   'Prinde apusul cu toată gașca în cadru și cheița Breeze la vedere. 10 secunde, fără muzica de pe scenă.',
   '30 de clipuri cu apusul și gașca, cu cheița Breeze în cadru, până diseară la 20:00, doar 18+',
   'Cheița Breeze se vede clar în cadru',
   '{"theme":"apus pe plajă, grup de prieteni","brand":"cheița Breeze vizibilă","avoid":["scena în prim-plan","străini în prim-plan"]}',
   '{"min_age":18,"zone":"Plaja de Nord","why":"18+, fără artist favorit pe scenă până la 21:00, aproape de plajă"}',
   80, 'Un Breeze gratis la stand', 30, now() + interval '8 hours', '🌅', 2, 5),
  ('00000000-0000-4000-b000-000000000002', 'piramida',
   '00000000-0000-4000-a000-000000000001',
   'Piramida umană',
   'Faceți o piramidă umană pe nisip, cât mai sus. Filmează de la distanță ca să încapă toată.',
   'Momente spectaculoase de gașcă pe plajă pentru promo-ul de mâine dimineață',
   'Cel puțin 3 oameni în piramidă, pe nisip',
   '{"theme":"piramidă umană pe plajă","brand":null,"avoid":["minori fără acord","situații periculoase"]}',
   '{"min_age":16,"zone":"Toată plaja","why":"Grupuri de 3+ prieteni"}',
   120, 'Acces Fast Lane la intrare', 20, now() + interval '10 hours', '🤸', 3, 5),
  ('00000000-0000-4000-b000-000000000003', 'toast',
   '00000000-0000-4000-a000-000000000002',
   'Toast în slow-mo',
   'Ciocniți dozele de Breeze cu prietenii, filmat cu încetinitorul. Logo-ul să fie spre cameră.',
   'Clipuri scurte cu produsul în mână, momente de prietenie',
   'Doza sau cheița Breeze se vede',
   '{"theme":"toast cu prietenii","brand":"doza Breeze cu logo spre cameră","avoid":["alcool în cadru"]}',
   '{"min_age":18,"zone":"Lângă standul Breeze","why":"18+, la mai puțin de 200 m de stand"}',
   60, '20% reducere la Breeze', 25, now() + interval '6 hours', '🥂', 4, 2),
  ('00000000-0000-4000-b000-000000000004', 'cheita',
   '00000000-0000-4000-a000-000000000002',
   'Selfie cu cheița',
   'Găsește o cheiță Breeze (la stand sau la cineva din jur) și fă-ți un clip de 5 secunde cu ea lângă față. Încălzirea perfectă.',
   'Cât mai mulți oameni cu cheița Breeze, pentru awareness',
   'Cheița Breeze lângă fața ta',
   '{"theme":"selfie cu cheița","brand":"cheița Breeze vizibilă lângă față","avoid":["străini în prim-plan"]}',
   '{"min_age":16,"zone":"Oriunde pe festival","why":"Prima misiune pentru oricine intră în Quests"}',
   30, 'Sticker pack Breeze', 100, now() + interval '12 hours', '🔑', 1, 1),
  ('00000000-0000-4000-b000-000000000005', 'val',
   '00000000-0000-4000-a000-000000000001',
   'Valul de pe plajă',
   'Strângeți cel puțin 8 oameni și faceți valul pe nisip, unul după altul. Filmat din față, să încapă toți.',
   'Un moment mare, cu mulți oameni, pentru promo-ul de final',
   'Cel puțin 8 oameni care fac valul',
   '{"theme":"val uman pe plajă, mulți oameni","brand":null,"avoid":["situații periculoase","scena în prim-plan"]}',
   '{"min_age":16,"zone":"Plaja de Nord","why":"Gășci mari și oameni care se împrietenesc pe loc"}',
   250, 'Masă VIP pentru gașcă la Main Stage', 15, now() + interval '12 hours', '🌊', 5, 10);

insert into quests.rewards (brand_id, title, cost_points, emoji, stock) values
  ('00000000-0000-4000-a000-000000000002', 'Breeze gratis la stand', 150, '🥤', 500),
  ('00000000-0000-4000-a000-000000000001', 'Fast Lane la intrare', 300, '⚡', 200),
  ('00000000-0000-4000-a000-000000000002', 'Prosop de plajă Breeze', 500, '🏖️', 80),
  ('00000000-0000-4000-a000-000000000001', 'Upgrade VIP o seară', 1200, '👑', 10);

insert into quests.participants (name, age, avatar_color, is_seed) values
  ('Andrei', 22, '#ff2e63', true), ('Ioana', 19, '#ffb800', true), ('Mara', 24, '#00c2a8', true),
  ('Vlad', 21, '#7c5cff', true), ('Bianca', 20, '#ff7a00', true), ('Radu', 23, '#00a3ff', true),
  ('Ilinca', 18, '#ff4fd8', true), ('Tudor', 25, '#3ddc84', true), ('Alexia', 22, '#ff2e63', true),
  ('Matei', 19, '#ffb800', true), ('Daria', 21, '#00c2a8', true), ('Sebi', 26, '#7c5cff', true),
  ('Carla', 20, '#ff7a00', true), ('Luca', 24, '#00a3ff', true), ('Irina', 23, '#ff4fd8', true),
  ('Paul', 27, '#3ddc84', true), ('Sara', 19, '#ff2e63', true), ('Mihnea', 22, '#ffb800', true);

-- Friend codes, crews, friends, reactions and night trails: run `pnpm seed:social` after the clips are seeded.
update quests.participants set code = upper(substr(md5(id::text), 1, 5)) where code is null;

-- ===== Real sponsors =====
-- Real Beach, Please! sponsors (beach-please.ro/partners) replace the invented "Breeze".
-- Keeps ids and quest codes so seed clips, covers and reactions stay attached.

update quests.brands set name = 'Lidl', slug = 'lidl', color = '#FFF000', tagline = 'Partener strategic · This is Lidl Life', budget_eur = 1500
where id = '00000000-0000-4000-a000-000000000002';

insert into quests.brands (id, name, slug, color, tagline, budget_eur, is_festival) values
  ('00000000-0000-4000-a000-000000000003', 'Coca-Cola', 'coca-cola', '#F40009', 'Sponsor oficial', 500, false),
  ('00000000-0000-4000-a000-000000000004', 'Orange', 'orange', '#FF7900', 'Sponsor · stații de încărcare', 1000, false),
  ('00000000-0000-4000-a000-000000000005', 'Takis', 'takis', '#6C2BD9', 'Sponsor', 600, false),
  ('00000000-0000-4000-a000-000000000006', 'Banca Transilvania', 'bt', '#0046AD', 'Sponsor', 1000, false),
  ('00000000-0000-4000-a000-000000000007', 'eMAG', 'emag', '#005EB8', 'Sponsor', 800, false),
  ('00000000-0000-4000-a000-000000000008', 'Kiss FM', 'kiss-fm', '#E6007E', 'Partener media', 300, false),
  ('00000000-0000-4000-a000-000000000009', '5 to go', '5-to-go', '#E30613', 'Sponsor · cafeaua de dimineață', 400, false),
  ('00000000-0000-4000-a000-000000000010', 'OPPO', 'oppo', '#1BA784', 'Sponsor · tombola zilei', 1500, false),
  ('00000000-0000-4000-a000-000000000011', 'Valiza.ro', 'valiza', '#FF5A5F', 'Partener oficial de cazare', 0, false)
on conflict (id) do update set name = excluded.name, slug = excluded.slug, color = excluded.color, tagline = excluded.tagline, budget_eur = excluded.budget_eur;

-- Existing quests, same codes.
update quests.quests set brand_id = '00000000-0000-4000-a000-000000000004',
  title = 'Golden hour cu Orange',
  description = 'Prindeți apusul cu toată gașca în cadru și ceva portocaliu de la standul Orange (brățara sau steagul). 10 secunde, fără muzica de pe scenă.',
  brief = '30 de clipuri cu apusul și gașca, cu un element Orange în cadru, până diseară la 21:00',
  must_show = 'Apusul, gașca și brățara sau steagul Orange în cadru',
  verify_rules = '{"theme":"apus pe plajă, grup de prieteni","brand":"brățara sau steagul Orange vizibil","avoid":["scena în prim-plan","străini în prim-plan"]}',
  target = '{"min_age":16,"zone":"Plaja de Nord","why":"Gășci de 5+, la apus, aproape de stația de încărcare Orange"}',
  reward = 'Brățări Orange + încărcare gratis la stand pentru toată gașca', emoji = '🌅', tips = null
where code = 'apus';

update quests.quests set brand_id = '00000000-0000-4000-a000-000000000001',
  title = 'Cursa în spate',
  description = 'Două perechi, fiecare cară pe cineva în spate până la apă. Cine ajunge primul în valuri câștigă. Filmează din lateral, să se vadă toată cursa.',
  brief = 'Momente spectaculoase de gașcă pe plajă pentru promo-ul de mâine dimineață',
  must_show = 'Cel puțin două perechi care se întrec cărând pe cineva în spate',
  verify_rules = '{"theme":"cursă cu prietenii cărați în spate, pe plajă","brand":null,"avoid":["minori fără acord","situații periculoase"]}',
  target = '{"min_age":16,"zone":"Toată plaja","why":"Gășci de 5 (două perechi și cine filmează)"}',
  reward = 'Fast Lane la intrare pentru toată gașca', emoji = '🏃', tips = null
where code = 'piramida';

update quests.quests set brand_id = '00000000-0000-4000-a000-000000000003',
  title = 'Cheers cu Coca-Cola',
  description = 'Ciocniți câte o Coca-Cola cu prietenul, filmat cu încetinitorul. Logo-ul spre cameră.',
  brief = 'Clipuri scurte cu Coca-Cola în mână, momente de prietenie între concerte',
  must_show = 'Doza sau sticla Coca-Cola se vede, cu logo-ul spre cameră',
  verify_rules = '{"theme":"toast cu prietenii","brand":"Coca-Cola cu logo-ul spre cameră","avoid":["alcool în cadru","străini în prim-plan"]}',
  target = '{"min_age":16,"zone":"Barurile de lângă Main Stage","why":"Oricine are o doză în mână, în pauza dintre concerte"}',
  reward = 'O Coca-Cola rece pentru fiecare din clip', emoji = '🥤', tips = null
where code = 'toast';

update quests.quests set brand_id = '00000000-0000-4000-a000-000000000002', code = 'lidl',
  title = 'Provocarea Lidl în doi',
  description = 'Treceți în doi pe la magazinul Lidl din festival, luați ceva bun pentru seara asta și ciocniți sacoșele ca la start de cursă. 10 secunde, amândoi în cadru.',
  brief = 'Vrem 100 de clipuri cu prieteni care își fac cumpărăturile de festival la magazinul Lidl din Costinești, sacoșa Lidl la vedere',
  must_show = 'Doi prieteni și sacoșa sau bonul Lidl în cadru',
  verify_rules = '{"theme":"doi prieteni cu cumpărăturile de festival","brand":"sacoșa, bonul sau un produs Lidl vizibil","avoid":["alcool în prim-plan","străini în prim-plan"]}',
  target = '{"min_age":16,"zone":"Magazinul Lidl din festival","why":"Prima misiune, ușoară: oricine trece pe la magazin cu un prieten","prizes":200}',
  points = 50, reward = 'Șlapi Lidl pentru amândoi (cât ține stocul)', clips_wanted = 100, emoji = '🛒', crew_min = 2, tips = null
where code = 'cheita';

update quests.quests set
  description = 'Strângeți cel puțin 10 oameni și faceți valul pe nisip, unul după altul. Filmat din față, să încapă toți.',
  must_show = 'Cel puțin 10 oameni care fac valul',
  target = '{"min_age":16,"zone":"Plaja de Nord","why":"Gășci mari și oameni care se împrietenesc pe loc"}',
  tips = null
where code = 'val';

-- New sponsor quests (no seed clips yet).
insert into quests.quests (id, code, brand_id, title, description, brief, must_show, verify_rules, target, points, reward, clips_wanted, deadline, emoji, sort, crew_min, status) values
  ('00000000-0000-4000-b000-000000000006', 'takis', '00000000-0000-4000-a000-000000000005',
   'Takis Fuego Challenge',
   'Toată gașca ia câte un Takis Fuego deodată. Filmați reacțiile, fără apă 10 secunde.',
   '40 de clipuri cu reacții la Takis Fuego, în gașcă, punga la vedere',
   'Punga Takis și toată gașca mâncând în cadru',
   '{"theme":"reacții la Takis iute, în gașcă","brand":"punga Takis vizibilă","avoid":["cineva forțat să mănânce","minori sub 16"]}',
   '{"min_age":16,"zone":"Food court","why":"Gășci care stau la food court între concerte"}',
   90, 'O pungă de Takis pentru fiecare', 40, now() + interval '10 hours', '🌶️', 6, 5, 'live'),
  ('00000000-0000-4000-b000-000000000007', 'bt', '00000000-0000-4000-a000-000000000006',
   'Mașina plină',
   'Ați venit cu mașina plină? Filmați gașca lângă mașină, cu brățările de festival la vedere. Cinci oameni într-o mașină înseamnă patru mașini mai puțin pe drum.',
   'Încurajăm venitul cu mașina plină: clipuri cu gășci de 5 lângă mașină, în parcare',
   'Cel puțin 5 oameni lângă aceeași mașină, cu brățările la vedere',
   '{"theme":"gașcă lângă mașina cu care a venit","brand":"brățările de festival vizibile","avoid":["numere de înmatriculare în prim-plan","alcool în cadru"]}',
   '{"min_age":18,"zone":"Parcarea festivalului","why":"Șoferi 18+ care au venit cu prietenii"}',
   100, 'Parcare gratuită mâine + tombolă cu upgrade VIP', 30, now() + interval '12 hours', '🚗', 7, 5, 'live'),
  ('00000000-0000-4000-b000-000000000008', 'emag', '00000000-0000-4000-a000-000000000007',
   'Ce e în rucsac?',
   'Arată în 10 secunde trei lucruri din rucsac fără de care nu supraviețuiești pe plajă.',
   'Clipuri amuzante cu „esențialele de festival” din rucsac',
   'Cel puțin 3 obiecte din rucsac arătate pe rând',
   '{"theme":"obiecte din rucsacul de festival","brand":"","avoid":["acte sau carduri la vedere","străini în prim-plan"]}',
   '{"min_age":16,"zone":"Oriunde pe festival","why":"Oricine are rucsac; misiune de încălzire"}',
   40, 'Voucher eMAG de 50 lei', 60, now() + interval '12 hours', '🎒', 8, 1, 'live'),
  ('00000000-0000-4000-b000-000000000009', 'kissfm', '00000000-0000-4000-a000-000000000008',
   'Dedicația ta la Kiss FM',
   'Spune în 10 secunde cui dedici piesa ta preferată din seara asta și de ce. Cele mai tari intră mâine dimineață la radio.',
   'Dedicații scurte de la festival pentru emisiunea de dimineață',
   'Persoana vorbește spre cameră și spune o dedicație',
   '{"theme":"dedicație spusă spre cameră","brand":"","avoid":["limbaj vulgar","străini în prim-plan"]}',
   '{"min_age":16,"zone":"Oriunde pe festival","why":"Oricine are o piesă preferată în seara asta"}',
   40, 'Dedicația ta difuzată la Kiss FM', 50, now() + interval '12 hours', '📻', 9, 1, 'live'),
  ('00000000-0000-4000-b000-000000000010', '5togo', '00000000-0000-4000-a000-000000000009',
   'Dimineața de după',
   'Prima cafea după noaptea de ieri: selfie de 5 secunde cu paharul 5 to go și fața ta de după festival.',
   'Clipuri amuzante de dimineață cu paharul 5 to go',
   'Paharul 5 to go lângă fața ta',
   '{"theme":"selfie de dimineață cu cafeaua","brand":"paharul 5 to go vizibil","avoid":["străini în prim-plan"]}',
   '{"min_age":16,"zone":"Cafeneaua 5 to go din camping","why":"Dimineața, în camping"}',
   30, 'A doua cafea 5 to go gratis', 80, now() + interval '14 hours', '☕', 10, 1, 'live')
on conflict (id) do nothing;

-- Prize ladder: points are never spent, every threshold unlocks a prize.
delete from quests.rewards;
insert into quests.rewards (brand_id, title, cost_points, emoji, stock) values
  ('00000000-0000-4000-a000-000000000009', 'Cafea 5 to go gratis', 50, '☕', 400),
  ('00000000-0000-4000-a000-000000000005', 'Takis Fuego', 100, '🌶️', 600),
  ('00000000-0000-4000-a000-000000000003', 'Ochelari de soare Coca-Cola', 150, '🕶️', 800),
  ('00000000-0000-4000-a000-000000000004', 'Powerbank Orange', 250, '🔋', 150),
  ('00000000-0000-4000-a000-000000000001', 'Fast Lane la intrare', 300, '⚡', 200),
  ('00000000-0000-4000-a000-000000000002', 'Șlapi Lidl', 400, '🩴', 300),
  ('00000000-0000-4000-a000-000000000007', 'Voucher eMAG 100 lei', 600, '🛒', 100),
  ('00000000-0000-4000-a000-000000000002', 'Adidași Lidl', 800, '👟', 40),
  ('00000000-0000-4000-a000-000000000011', '-50 lei la cazarea pentru 2027', 1000, '🏨', 500),
  ('00000000-0000-4000-a000-000000000001', 'Upgrade VIP o seară', 1200, '👑', 10),
  ('00000000-0000-4000-a000-000000000001', 'Bilet Beach, Please! 2027', 2000, '🎫', 5);

-- Seed clip notes that named the old keychain.
update quests.submissions set ai_verdict = replace(ai_verdict::text, 'cheița vizibilă', 'brățara Orange vizibilă')::jsonb
where ai_verdict::text like '%cheița%';

-- The 3 promo variants (made in the app, not seeded) are built from "Cheers cu Coca-Cola" clips;
-- the dashboard's sponsor view is Coca-Cola (SPONSOR_SLUG in src/lib/session.ts).

-- Grand prizes the sponsor picks: the best clip wins, not the fastest. Everyone who does the
-- challenge still gets the points (and the everyday prize, where there is one). Picks land in target.best.picked.
update quests.quests set target = target || '{"best":{"prize":"Clipul ales rulează pe ecranul mare de la Main Stage, plus un bax de Coca-Cola pentru gașcă","winners":1}}'
where code = 'toast';
update quests.quests set reward = null, target = target || '{"best":{"prize":"Dedicația ta difuzată mâine dimineață la Kiss FM","winners":3}}'
where code = 'kissfm';
update quests.quests set reward = null, target = target || '{"best":{"prize":"Masă VIP pentru toată gașca la Main Stage","winners":1}}'
where code = 'val';
