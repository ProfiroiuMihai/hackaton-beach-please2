// Profile photos for the demo people and photos for the demo gangs, so the leaderboard, gang pages
// and feed show real faces instead of initials. Safe to run again (it overwrites the same files).
//   node --env-file=.env.local scripts/seed-demo-photos.mjs
//
// The photos are Freepik stock (public/media/freepik/people and crews, ids in fetch-freepik.mjs).
// They go to the fixed Storage paths the app reads (avatars/<person id>.jpg, crew-photos/<gang id>.jpg).
// Only demo people (is_seed) get one; real accounts keep whatever their owner uploaded.

import { existsSync, readFileSync } from "node:fs";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.SUPABASE_SECRET_KEY;
if (!URL_ || !KEY) throw new Error("Run with --env-file=.env.local");
const BUCKET = "quest-clips";

const auth = { apikey: KEY, authorization: `Bearer ${KEY}` };

async function rows(path) {
  const r = await fetch(`${URL_}/rest/v1/${path}`, { headers: { ...auth, "accept-profile": "quests" } });
  if (!r.ok) throw new Error(`${path}: HTTP ${r.status} ${(await r.text()).slice(0, 300)}`);
  return r.json();
}

async function upload(path, file) {
  const r = await fetch(`${URL_}/storage/v1/object/${BUCKET}/${path}`, {
    method: "POST",
    headers: { ...auth, "content-type": "image/jpeg", "x-upsert": "true", "cache-control": "3600" },
    body: readFileSync(file),
  });
  if (!r.ok) throw new Error(`${path}: HTTP ${r.status} ${(await r.text()).slice(0, 300)}`);
}

// "Sarmale pe Plajă" → "sarmale-pe-plaja"
const slug = (s) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const people = await rows("participants?select=id,name&is_seed=eq.true");
const crews = await rows("crews?select=id,name");

let done = 0;
for (const p of people) {
  const file = `public/media/freepik/people/${slug(p.name)}.jpg`;
  if (!existsSync(file)) {
    console.log(`– ${p.name}: no photo prepared`);
    continue;
  }
  await upload(`avatars/${p.id}.jpg`, file);
  done++;
  console.log(`✓ ${p.name}`);
}
for (const c of crews) {
  const file = `public/media/freepik/crews/${slug(c.name)}.jpg`;
  if (!existsSync(file)) continue;
  await upload(`crew-photos/${c.id}.jpg`, file);
  done++;
  console.log(`✓ gang ${c.name}`);
}
console.log(`Done: ${done} photos.`);
