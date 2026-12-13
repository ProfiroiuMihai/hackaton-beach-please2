// Demo social data on top of the seed people and seed clips:
// crews, friendships, profile details, 🔥 reactions and a night trail for each seed person.
//   pnpm seed:social        (safe to re-run; run it again after `pnpm seed:clips --reset`)
import { createClient } from "@supabase/supabase-js";
import { lineup } from "../src/lib/festival";
import { demoNight, hashSeed } from "../src/lib/venue";

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
  db: { schema: "quests" },
  auth: { persistSession: false },
});

const CREWS = [
  { name: "Cortul 7", emoji: "🏕️", color: "#00ff00", members: ["Andrei", "Ioana", "Mara", "Vlad", "Bianca", "Radu"] },
  { name: "Nisip în Pantofi", emoji: "🩴", color: "#e24cf8", members: ["Ilinca", "Tudor", "Alexia", "Matei"] },
  { name: "Sarmale pe Plajă", emoji: "🌯", color: "#ffc94d", members: ["Carla", "Luca", "Irina"] },
  { name: "Duo Dinamita", emoji: "🧨", color: "#ff453a", members: ["Daria", "Sebi"] },
];
// The jury's crew: the 4 QR codes on the pitch's demo slide open /app/quests/crew/join/GASCA.
// A seed crew, so "Resetează demo-ul" keeps it; re-runs keep it too, with whoever already joined.
const JURY_CREW = { name: "Gașca", emoji: "🔥", color: "#00ff00", code: "GASCA" };
const CROSS = [
  ["Paul", "Sara"],
  ["Mihnea", "Andrei"],
  ["Sara", "Ioana"],
  ["Daria", "Matei"],
  ["Luca", "Vlad"],
  ["Mihnea", "Carla"],
];
const STATUS = ["single", "taken", "complicated", null, "single", null] as const;
const ARTISTS = ["Lil Uzi Vert", "Yeat", "Swae Lee", "Trippie Redd", "Nova Wave", "Luna Rosa", "DJ Saltwater", "Echo Dunes"];

let s = 20261211;
const rnd = () => ((s = (s * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
const pick = <T,>(arr: readonly T[], n: number) => [...arr].sort(() => rnd() - 0.5).slice(0, n);
const code = () => Array.from({ length: 5 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[Math.floor(rnd() * 31)]).join("");

async function main() {
  const { data: people, error } = await db.from("participants").select("id, name").eq("is_seed", true);
  if (error || !people?.length) throw error ?? new Error("Run supabase/seed.sql first");
  const byName = new Map(people.map((p) => [p.name, p.id]));
  const ids = people.map((p) => p.id);

  // Crews
  await db.from("crews").delete().eq("is_seed", true).neq("code", JURY_CREW.code);
  const { error: je } = await db.from("crews").upsert({ ...JURY_CREW, is_seed: true }, { onConflict: "code", ignoreDuplicates: true });
  if (je) throw je;
  const crewOf = new Map<string, string>();
  for (const c of CREWS) {
    const members = c.members.map((n) => byName.get(n)).filter(Boolean) as string[];
    const { data: crew, error: e } = await db
      .from("crews")
      .insert({ name: c.name, emoji: c.emoji, color: c.color, code: code(), created_by: members[0], is_seed: true })
      .select("id")
      .single();
    if (e) throw e;
    await db.from("participants").update({ crew_id: crew.id }).in("id", members);
    members.forEach((m) => crewOf.set(m, crew.id));
  }

  // Friendships
  await db.from("friendships").delete().in("a", ids).in("b", ids);
  const pairs = new Map<string, { a: string; b: string; how: string }>();
  const add = (x: string, y: string, how: string) => {
    const [a, b] = x < y ? [x, y] : [y, x];
    pairs.set(`${a}${b}`, { a, b, how });
  };
  for (const c of CREWS) {
    const m = c.members.map((n) => byName.get(n)!).filter(Boolean);
    m.forEach((x, i) => m.slice(i + 1).forEach((y) => add(x, y, "crew")));
  }
  for (const [x, y] of CROSS) if (byName.get(x) && byName.get(y)) add(byName.get(x)!, byName.get(y)!, "tap");
  await db.from("friendships").insert([...pairs.values()]);

  // Profiles
  for (const p of people) {
    await db
      .from("participants")
      .update({
        status: STATUS[Math.floor(rnd() * STATUS.length)],
        fav_artists: pick(ARTISTS, 2 + Math.floor(rnd() * 2)),
        going: pick(
          lineup.map((l) => l.artist),
          3,
        ),
        terms_at: new Date().toISOString(),
        tracking: true,
      })
      .eq("id", p.id);
  }

  // Seed clips: crew credit, profile visibility, 🔥
  const { data: clips } = await db
    .from("submissions")
    .select("id, participant_id, ai_score, quest:quests(crew_min)")
    .eq("is_seed", true);
  for (const c of clips ?? []) {
    const crewId = crewOf.get(c.participant_id) ?? null;
    const crewMin = (c.quest as unknown as { crew_min: number } | null)?.crew_min ?? 1;
    const people = crewId && crewMin > 1 ? [...crewOf.entries()].filter(([, v]) => v === crewId).map(([k]) => k) : [c.participant_id];
    await db
      .from("submissions")
      .update({ crew_id: crewId, people, on_profile: rnd() < 0.7, in_feed: true, deleted_at: null })
      .eq("id", c.id);
  }
  const clipIds = (clips ?? []).map((c) => c.id);
  if (clipIds.length) await db.from("reactions").delete().in("submission_id", clipIds).in("participant_id", ids);
  const reactions = (clips ?? []).flatMap((c) => {
    const k = Math.max(2, Math.min(ids.length, Math.round(((c.ai_score ?? 70) - 55) / 3 + rnd() * 5)));
    return pick(
      ids.filter((i) => i !== c.participant_id),
      k,
    ).map((pid) => ({ submission_id: c.id, participant_id: pid, emoji: "🔥" }));
  });
  if (reactions.length) await db.from("reactions").insert(reactions);

  // Night trails
  await db.from("trail_points").delete().in("participant_id", ids);
  const trail = people.flatMap((p) =>
    demoNight(hashSeed(p.id)).map((pt) => ({ participant_id: p.id, lat: pt.lat, lng: pt.lng, at: pt.at })),
  );
  for (let i = 0; i < trail.length; i += 500) await db.from("trail_points").insert(trail.slice(i, i + 500));

  console.log({ crews: CREWS.length, friendships: pairs.size, clips: clipIds.length, reactions: reactions.length, trailPoints: trail.length });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
