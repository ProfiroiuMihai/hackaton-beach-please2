import "server-only";
import { db } from "./db";
import type { Precheck, Verdict } from "./types";
import { demoNight, hashSeed } from "./venue";

// A ready-made account for showing the crew flow: Alex, in a crew of five, with dares done alone and
// with the crew, confirmed points and one clip still waiting for the evening check.
// /app/demo calls ensureDemoAccount() and then logs the visitor in as Alex, so the account is put
// back exactly as below on every visit: after "Resetează demo-ul", after `pnpm seed:social`
// reshuffled seed data, after a visitor deleted or hid a clip.
// Every row is is_seed, so the dashboard's reset keeps it. Clips reuse seed videos already in Storage.

const id = (n: string) => `00000000-0000-4000-d000-${n.padStart(12, "0")}`;

export const DEMO_ID = id("1");
const CREW_ID = id("c1");

const PEOPLE = [
  { id: DEMO_ID, name: "Alex", age: 21, avatar_color: "#00d4ff", code: "DEMO1", status: "single", fav_artists: ["Yeat", "Swae Lee", "Lil Uzi Vert"] },
  { id: id("2"), name: "Sofia", age: 20, avatar_color: "#e24cf8", code: "DEMO2", status: "taken", fav_artists: ["Swae Lee", "Trippie Redd"] },
  { id: id("3"), name: "Dan", age: 23, avatar_color: "#ffc94d", code: "DEMO3", status: null, fav_artists: ["Yeat", "Trippie Redd"] },
  { id: id("4"), name: "Eva", age: 19, avatar_color: "#ff7a00", code: "DEMO4", status: "single", fav_artists: ["Lil Uzi Vert", "Yeat"] },
  { id: id("5"), name: "Tibi", age: 22, avatar_color: "#3ddc84", code: "DEMO5", status: "complicated", fav_artists: ["Lil Uzi Vert", "Swae Lee"] },
] as const;
const [ALEX, SOFIA, DAN, EVA] = PEOPLE.map((p) => p.id);
const EVERYONE = PEOPLE.map((p) => p.id);

const CREW = { id: CREW_ID, name: "Gașca de pe Dig", emoji: "🌊", color: "#00d4ff", code: "DEMO", is_seed: true };

// Seed videos in Storage (seed/<id>.mp4 + three frames), one per dare.
const VIDEO: Record<string, { file: string; duration: number }> = {
  swae: { file: "8d9b22d7-cc9e-4e38-9101-bef4f1073d2f", duration: 7 },
  toast: { file: "8967a1b1-ed78-48a6-b82a-68ed8351cf25", duration: 6.07 },
  apus: { file: "c55832c5-1880-4624-a234-46d81518a832", duration: 7.03 },
  piramida: { file: "a9a9f180-b77a-44dd-98de-f822862f5e2d", duration: 6.17 },
  yeat: { file: "6de1219d-c571-427c-80d8-72999472adfb", duration: 7 },
};

type DemoClip = {
  id: string;
  quest: keyof typeof VIDEO;
  by: string;
  people: string[];
  hoursAgo: number;
  fires: number;
} & ({ status: "approved"; score: number; summary: string; brand: string; theme: string } | { status: "pending"; precheck: Precheck });

const CLIPS: DemoClip[] = [
  // Alone
  { id: id("e1"), quest: "swae", by: ALEX, people: [ALEX], hoursAgo: 5, fires: 7, status: "approved", score: 88, summary: "Refrenul cântat la apus, cu scena în spate", brand: "Se vede scena Beach, Please!", theme: "Refrenul cântat la apus, cu publicul" },
  // With the crew
  { id: id("e2"), quest: "toast", by: ALEX, people: [ALEX, SOFIA], hoursAgo: 4, fires: 9, status: "approved", score: 89, summary: "Cheers în slow-mo, doza cu logo-ul spre cameră", brand: "Coca-Cola cu logo-ul spre cameră", theme: "Toast cu prietenii, filmat cu încetinitorul" },
  { id: id("e3"), quest: "apus", by: ALEX, people: EVERYONE, hoursAgo: 3, fires: 12, status: "approved", score: 86, summary: "Toată gașca la apus, brățările Orange la vedere", brand: "Brățara Orange vizibilă", theme: "Apusul și gașca de cinci în cadru" },
  { id: id("e4"), quest: "piramida", by: DAN, people: EVERYONE, hoursAgo: 2, fires: 10, status: "approved", score: 89, summary: "Două perechi în cursă până la apă, filmat din lateral", brand: "Plaja festivalului în cadru", theme: "Cursa în spate, toată gașca" },
  {
    id: id("e5"),
    quest: "yeat",
    by: ALEX,
    people: [ALEX, DAN, EVA],
    hoursAgo: 0.5,
    fires: 3,
    status: "pending",
    precheck: {
      ok: true,
      checks: [
        { label: "Gașca în cadru", ok: true },
        { label: "Scena Main Stage", ok: true },
        { label: "Mâinile sus pe drop", ok: true },
      ],
      tip: "Arată bine. Verificarea completă vine diseară.",
    },
  },
];

const ago = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();

export async function ensureDemoAccount() {
  const { data: quests, error: qErr } = await db.from("quests").select("id, code, points").in("code", Object.keys(VIDEO));
  if (qErr) throw qErr;
  const questBy = new Map((quests ?? []).map((q) => [q.code as string, q as { id: string; points: number }]));

  // People first (the crew points at its creator), then the crew, then the people join it.
  const { error: pErr } = await db.from("participants").upsert(
    PEOPLE.map((p, i) => ({
      ...p,
      is_seed: true,
      created_at: ago(10 - i * 0.1), // the crew lists members by join time: Alex first

      going: ["Swae Lee", "Yeat", "Lil Uzi Vert"],
      terms_at: ago(8),
      tracking: true,
    })),
  );
  if (pErr) throw pErr;
  const { error: cErr } = await db.from("crews").upsert({ ...CREW, created_by: ALEX });
  if (cErr) throw cErr;
  await db.from("participants").update({ crew_id: CREW_ID }).in("id", EVERYONE);

  // Clips: the same five every time, visible again even if a visitor hid or deleted one.
  const clips = CLIPS.filter((c) => questBy.has(c.quest));
  const { error: sErr } = await db.from("submissions").upsert(
    clips.map((c) => {
      const q = questBy.get(c.quest)!;
      const v = VIDEO[c.quest];
      const verdict: Verdict | null =
        c.status === "approved"
          ? {
              accepted: true,
              score: c.score,
              summary: c.summary,
              reason: null,
              checks: {
                brand: { ok: true, note: c.brand },
                theme: { ok: true, note: c.theme },
                safety: { ok: true, note: "Nimic periculos sau nepotrivit" },
                quality: { ok: true, note: "Cadru stabil, se vede bine" },
              },
            }
          : null;
      return {
        id: c.id,
        quest_id: q.id,
        participant_id: c.by,
        video_path: `seed/${v.file}.mp4`,
        frame_paths: [0, 1, 2].map((i) => `seed/${v.file}-f${i}.jpg`),
        duration_s: v.duration,
        status: c.status,
        ai_verdict: verdict,
        ai_score: verdict?.score ?? null,
        reject_reason: null,
        points: q.points,
        is_seed: true,
        created_at: ago(c.hoursAgo),
        reviewed_at: c.status === "approved" ? ago(c.hoursAgo - 0.5) : null,
        crew_id: CREW_ID,
        people: c.people,
        filmed_offline: false,
        precheck: c.status === "pending" ? c.precheck : null,
        in_feed: true,
        on_profile: true,
        deleted_at: null,
      };
    }),
  );
  if (sErr) throw sErr;

  // Friends: the whole crew, plus two people Alex met at the festival. 🔥 from seed people.
  const { data: fans } = await db.from("participants").select("id").eq("is_seed", true).not("id", "in", `(${EVERYONE.join(",")})`).order("created_at").limit(12);
  const others = (fans ?? []).map((f) => f.id as string);
  const pair = (x: string, y: string, how: string) => (x < y ? { a: x, b: y, how } : { a: y, b: x, how });
  const friendships = [
    ...EVERYONE.flatMap((x, i) => EVERYONE.slice(i + 1).map((y) => pair(x, y, "crew"))),
    ...others.slice(0, 2).map((o, i) => pair(ALEX, o, i === 0 ? "tap" : "qr")),
  ];
  await db.from("friendships").upsert(friendships, { onConflict: "a,b" });
  const reactions = clips.flatMap((c, i) =>
    Array.from({ length: Math.min(c.fires, others.length) }, (_, k) => ({ submission_id: c.id, participant_id: others[(i * 3 + k) % others.length], emoji: "🔥" })),
  );
  if (reactions.length) await db.from("reactions").upsert(reactions, { onConflict: "submission_id,participant_id,emoji", ignoreDuplicates: true });

  // Night map: a believable walk for whoever has none yet.
  await Promise.all(
    EVERYONE.map(async (pid) => {
      const { count } = await db.from("trail_points").select("*", { count: "exact", head: true }).eq("participant_id", pid);
      if (count) return;
      const trail = demoNight(hashSeed(pid)).map((pt) => ({ participant_id: pid, lat: pt.lat, lng: pt.lng, at: pt.at }));
      if (trail.length) await db.from("trail_points").insert(trail);
    }),
  );
}
