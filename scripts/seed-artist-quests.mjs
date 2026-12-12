// Artist challenges (sing along with Lil Uzi Vert, lights up for Trippie Redd …) and, for every
// prepared challenge, its place on the festival map and its cover photo. Safe to run again.
//   node --env-file=.env.local scripts/seed-artist-quests.mjs
//
// Cover and map place live in the quest's `target` JSON (target.cover, target.zone_id): the
// schema has no column for them, and the app reads them from the database, never from AI.

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.SUPABASE_SECRET_KEY;
if (!URL_ || !KEY) throw new Error("Run with --env-file=.env.local");

const headers = {
  apikey: KEY,
  authorization: `Bearer ${KEY}`,
  "accept-profile": "quests",
  "content-profile": "quests",
  "content-type": "application/json",
};

async function rest(path, init = {}) {
  const r = await fetch(`${URL_}/rest/v1/${path}`, { ...init, headers: { ...headers, ...(init.headers ?? {}) } });
  const text = await r.text();
  if (!r.ok) throw new Error(`${path}: HTTP ${r.status} ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}

const FESTIVAL = "00000000-0000-4000-a000-000000000001";
const hours = (h) => new Date(Date.now() + h * 3600_000).toISOString();

// Where each prepared challenge happens on the map (venue-zones.json ids) and its photo.
const PLACES = {
  lidl: { zone_id: "food", cover: "/media/freepik/quests/lidl.jpg" },
  apus: { zone_id: "nord", cover: "/media/freepik/quests/apus.jpg" },
  piramida: { zone_id: "beach", cover: "/media/freepik/quests/piramida.jpg" },
  toast: { zone_id: "coca-cola", cover: "/media/freepik/quests/toast.jpg" },
  val: { zone_id: "nord", cover: "/media/freepik/quests/val.jpg" },
  takis: { zone_id: "food", cover: "/media/freepik/quests/takis.jpg" },
  bt: { zone_id: "intrare", cover: "/media/freepik/quests/bt.jpg" },
  emag: { cover: "/media/freepik/quests/emag.jpg" },
  kissfm: { cover: "/media/freepik/quests/kissfm.jpg" },
  "5togo": { zone_id: "camping", cover: "/media/freepik/quests/5togo.jpg" },
};
// Made in the dashboard (no code): matched by title.
const BY_TITLE = {
  "Piramida Gășcii": { zone_id: "coca-cola", cover: "/media/freepik/quests/piramida-gascii.jpg" },
};

const ARTIST_QUESTS = [
  {
    id: "00000000-0000-4000-b000-0000000000a1",
    code: "uzi",
    title: "Cântă cu Lil Uzi Vert",
    description:
      "Când Lil Uzi Vert începe refrenul, întoarce camera spre gașcă și cântați tare, toți. 10 secunde, cu luminile scenei în spate.",
    brief: "Momentele de karaoke cu publicul, pentru aftermovie",
    must_show: "Gașca cântând împreună, scena luminată în spate",
    verify_rules: { theme: "oameni care cântă împreună la un concert, scena în fundal", brand: null, avoid: ["doar scena, fără oameni", "situații periculoase"] },
    target: { zone: "Main Stage", zone_id: "main", artist: "Lil Uzi Vert", set: "Joi, 01:00", why: "Pentru cei care au Lil Uzi Vert la preferați", min_age: 16, cover: "/media/bp/lineup/lil-uzi-vert.webp" },
    points: 150,
    reward: "Acces în fața scenei la setul de vineri",
    clips_wanted: 40,
    emoji: "🎤",
    crew_min: 2,
    deadline: hours(30),
  },
  {
    id: "00000000-0000-4000-b000-0000000000a2",
    code: "trippie",
    title: "Lanternele pentru Trippie Redd",
    description: "Când Trippie Redd cântă piesa lentă, aprindeți toți lanterna telefonului. Filmează marea de lumini, cu gașca în cadru.",
    brief: "Imaginea cu mii de lumini, pentru promo-ul serii",
    must_show: "Lanternele aprinse ridicate, cu gașca în prim-plan",
    verify_rules: { theme: "lanterne de telefon aprinse în mulțime, noaptea", brand: null, avoid: ["doar întuneric", "situații periculoase"] },
    target: { zone: "Main Stage", zone_id: "main", artist: "Trippie Redd", set: "Joi, 23:30", why: "Pentru cei care au Trippie Redd la preferați", min_age: 16, cover: "/media/bp/lineup/trippie-redd.webp" },
    points: 100,
    reward: "Tricoul oficial al turneului",
    clips_wanted: 30,
    emoji: "🔦",
    crew_min: 2,
    deadline: hours(28),
  },
  {
    id: "00000000-0000-4000-b000-0000000000a3",
    code: "swae",
    title: "Refrenul de la apus cu Swae Lee",
    description: "Swae Lee urcă pe scenă fix la apus. Filmează-te cântând refrenul, cu soarele și scena în spate.",
    brief: "Golden hour cu artistul, pentru social",
    must_show: "Tu sau gașca cântând, apusul și scena în cadru",
    verify_rules: { theme: "fani cântând la apus, scena în fundal", brand: null, avoid: ["contre-jour fără fețe", "situații periculoase"] },
    target: { zone: "Main Stage", zone_id: "main", artist: "Swae Lee", set: "Joi, 20:30", why: "Pentru cei care au Swae Lee la preferați", min_age: 16, cover: "/media/bp/lineup/swae-lee.webp" },
    points: 80,
    reward: "Poster semnat de Swae Lee",
    clips_wanted: 30,
    emoji: "🌇",
    crew_min: 1,
    deadline: hours(26),
  },
  {
    id: "00000000-0000-4000-b000-0000000000a4",
    code: "yeat",
    title: "Mâinile sus la Yeat",
    description: "Pe primul drop de la Yeat, toată gașca sare cu mâinile sus. Filmează din mijlocul mulțimii, să se vadă cum sare toată lumea.",
    brief: "Energia din mulțime, pentru teaser-ul de vineri",
    must_show: "Gașca sărind cu mâinile sus, mulțimea în jur",
    verify_rules: { theme: "oameni care sar cu mâinile sus la concert", brand: null, avoid: ["mosh periculos", "doar scena"] },
    target: { zone: "Main Stage", zone_id: "main", artist: "Yeat", set: "Vineri, 23:30", why: "Pentru cei care au Yeat la preferați", min_age: 16, cover: "/media/bp/lineup/yeat.webp" },
    points: 120,
    reward: "Upgrade VIP pentru o seară",
    clips_wanted: 40,
    emoji: "🙌",
    crew_min: 3,
    deadline: hours(52),
  },
];

const quests = await rest("quests?select=id,code,title,target,sort");
const lastSort = Math.max(0, ...quests.map((q) => q.sort ?? 0));

let placed = 0;
for (const q of quests) {
  const add = (q.code && PLACES[q.code]) || BY_TITLE[q.title];
  if (!add) continue;
  await rest(`quests?id=eq.${q.id}`, { method: "PATCH", body: JSON.stringify({ target: { ...(q.target ?? {}), ...add } }) });
  placed++;
}

const rows = ARTIST_QUESTS.map((q, i) => ({ ...q, brand_id: FESTIVAL, status: "live", sort: lastSort + 1 + i }));
await rest("quests?on_conflict=id", { method: "POST", headers: { prefer: "resolution=merge-duplicates" }, body: JSON.stringify(rows) });

console.log(`Map place and cover set on ${placed} challenges; ${rows.length} artist challenges live.`);
