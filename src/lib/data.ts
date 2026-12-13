import "server-only";
import { db, publicUrl } from "./db";
import { photoMap } from "./photos";
import { clipViews } from "./reach";
import type { Prize } from "./prizes";
import type { Brand, Crew, Participant, Precheck, PromoVariant, Quest, Reward, Submission, Verdict } from "./types";
import { project, stops, tzParts, type TrailPoint, type Zone } from "./venue";

export type Clip = {
  id: string;
  url: string;
  poster: string | null;
  questId: string;
  questTitle: string;
  questEmoji: string;
  // The quest's own photo (target.cover), when it has one.
  questCover?: string | null;
  questCode: string | null;
  questPoints: number;
  crewMin: number;
  participantId: string;
  crewId: string | null;
  participantName: string;
  participantColor: string;
  participantCode: string;
  participantPhoto?: string | null;
  crew: { name: string; emoji: string; color: string } | null;
  people: string[];
  status: Submission["status"];
  score: number | null;
  summary: string | null;
  checks: Verdict["checks"] | null;
  duration: number | null;
  reason: string | null;
  points: number;
  isSeed: boolean;
  createdAt: string;
  frames: string[];
  fires: number;
  views: number; // people who watched it in the feed (see clipViews)
  wonBy: string | null; // the sponsor who picked it for the grand prize (target.best.picked)
  fired: boolean;
  inFeed: boolean;
  onProfile: boolean;
  filmedOffline: boolean;
  precheck: Precheck | null;
};

export async function getBrands(): Promise<Brand[]> {
  const { data } = await db.from("brands").select("*").order("is_festival", { ascending: false });
  return (data as Brand[]) ?? [];
}

export async function getBrand(slug: string): Promise<Brand | null> {
  const { data } = await db.from("brands").select("*").eq("slug", slug).maybeSingle();
  return (data as Brand) ?? null;
}

export type QuestCard = Quest & { brand: Brand; approved: number; submitted: number; fires: number; people: number };

// Dares never run out: a deadline that has passed moves on to the same hour of the next day still ahead,
// so every dare stays live with a fresh daily countdown. Nothing is written to the database.
const DAY = 86_400_000;
function rolling(iso: string | null) {
  if (!iso) return iso;
  const t = new Date(iso).getTime();
  const now = Date.now();
  return t > now ? iso : new Date(t + (Math.floor((now - t) / DAY) + 1) * DAY).toISOString();
}

export async function getQuests(opts: { brandId?: string; liveOnly?: boolean } = {}): Promise<QuestCard[]> {
  let q = db.from("quests").select("*, brand:brands(*)").order("sort").order("created_at");
  if (opts.brandId) q = q.eq("brand_id", opts.brandId);
  if (opts.liveOnly) q = q.eq("status", "live");
  const [{ data: quests }, { data: subs }] = await Promise.all([
    q,
    db.from("submissions").select("quest_id, status, participant_id, people, fires:reactions(count)").eq("fires.emoji", FIRE).is("deleted_at", null),
  ]);
  return ((quests as (Quest & { brand: Brand })[]) ?? []).map((quest) => ({
    ...quest,
    deadline: rolling(quest.deadline),
    ...totalsOf((subs ?? []).filter((s) => s.quest_id === quest.id)),
  }));
}

type SubCount = { status: string; participant_id: string; people: string[] | null; fires: { count: number }[] };
// "Did it" means a clip that was not turned down: a rejected clip earns nothing and shows nowhere.
// The quest card and the quest page both count this way, so their numbers match.
function totalsOf(subs: SubCount[]) {
  const counted = subs.filter((s) => s.status !== "rejected");
  return {
    approved: subs.filter((s) => s.status === "approved").length,
    submitted: subs.length,
    fires: counted.reduce((a, s) => a + countOf(s.fires), 0),
    people: new Set(counted.flatMap((s) => (s.people?.length ? s.people : [s.participant_id]))).size,
  };
}

export async function getQuestTotals(questId: string) {
  const { data } = await db
    .from("submissions")
    .select("status, participant_id, people, fires:reactions(count)")
    .eq("fires.emoji", FIRE)
    .eq("quest_id", questId)
    .is("deleted_at", null);
  const { fires, people } = totalsOf((data as SubCount[]) ?? []);
  return { fires, people };
}

export async function getQuest(id: string): Promise<(Quest & { brand: Brand }) | null> {
  const { data } = await db.from("quests").select("*, brand:brands(*)").eq("id", id).maybeSingle();
  const quest = data as (Quest & { brand: Brand }) | null;
  return quest ? { ...quest, deadline: rolling(quest.deadline) } : null;
}

// The reactions table holds 🔥 (likes) and 👀 (one row per person who watched a clip).
export const FIRE = "🔥";
export const VIEW = "👀";
const countOf = (v: unknown) => (Array.isArray(v) && v[0] && typeof v[0].count === "number" ? v[0].count : 0);

type SubRow = Submission & {
  quest: Pick<Quest, "id" | "title" | "brand_id" | "emoji" | "code" | "points" | "crew_min" | "target"> & { brand: Pick<Brand, "name" | "is_festival"> | null };
  participant: Pick<Participant, "id" | "name" | "avatar_color" | "code">;
  crew: Pick<Crew, "name" | "emoji" | "color"> | null;
  fires: { count: number }[];
  views: { count: number }[];
};

function toClip(s: SubRow, mine: Set<string>): Clip {
  return {
    id: s.id,
    url: publicUrl(s.video_path) ?? "",
    poster: publicUrl(s.frame_paths[1] ?? s.frame_paths[0]),
    questId: s.quest_id,
    questTitle: s.quest?.title ?? "",
    questEmoji: s.quest?.emoji ?? "🎬",
    questCover: s.quest?.target?.cover ?? null,
    questCode: s.quest?.code ?? null,
    questPoints: s.quest?.points ?? 0,
    crewMin: s.quest?.crew_min ?? 1,
    participantId: s.participant_id,
    participantName: s.participant?.name ?? "",
    participantColor: s.participant?.avatar_color ?? "#00ff00",
    participantCode: s.participant?.code ?? "",
    crew: s.crew ?? null,
    crewId: s.crew_id ?? null,
    people: s.people?.length ? s.people : [s.participant_id],
    status: s.status,
    score: s.ai_score,
    summary: s.ai_verdict?.summary ?? null,
    checks: s.ai_verdict?.checks ?? null,
    duration: s.duration_s,
    reason: s.reject_reason,
    points: s.points,
    isSeed: s.is_seed,
    createdAt: s.created_at,
    frames: s.frame_paths.map((p) => publicUrl(p)!).filter(Boolean),
    fires: countOf(s.fires),
    wonBy: s.quest?.target?.best?.picked?.includes(s.id) ? (s.quest.brand && !s.quest.brand.is_festival ? s.quest.brand.name : "Beach, Please!") : null,
    views: clipViews({ id: s.id, createdAt: s.created_at, fires: countOf(s.fires), status: s.status, inFeed: s.in_feed }, countOf(s.views)),
    fired: mine.has(s.id),
    inFeed: s.in_feed,
    onProfile: s.on_profile,
    filmedOffline: s.filmed_offline,
    precheck: s.precheck,
  };
}

type ClipOpts = {
  brandId?: string;
  status?: Submission["status"];
  participantId?: string;
  ids?: string[];
  questId?: string;
  crewId?: string;
  limit?: number;
  feed?: boolean; // what the festival feed may show
  profile?: boolean; // what the owner chose to show on their profile
  meId?: string; // to mark the clips I gave a 🔥
};

export async function getClips(opts: ClipOpts = {}): Promise<Clip[]> {
  let q = db
    .from("submissions")
    .select(
      "*, quest:quests!inner(id, title, brand_id, emoji, code, points, crew_min, target, brand:brands(name, is_festival)), participant:participants!submissions_participant_id_fkey(id, name, avatar_color, code), crew:crews(name, emoji, color), fires:reactions(count), views:reactions(count)",
    )
    .eq("fires.emoji", FIRE)
    .eq("views.emoji", VIEW)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });
  if (opts.brandId) q = q.eq("quest.brand_id", opts.brandId);
  if (opts.status) q = q.eq("status", opts.status);
  if (opts.participantId) q = q.or(`participant_id.eq.${opts.participantId},people.cs.{${opts.participantId}}`);
  if (opts.ids) q = q.in("id", opts.ids);
  if (opts.questId) q = q.eq("quest_id", opts.questId);
  if (opts.crewId) q = q.eq("crew_id", opts.crewId);
  if (opts.feed) q = q.eq("in_feed", true).neq("status", "rejected");
  if (opts.profile) q = q.eq("on_profile", true).neq("status", "rejected");
  if (opts.limit) q = q.limit(opts.limit);
  const { data, error } = await q;
  if (error) throw error;
  let rows = (data as SubRow[]) ?? [];
  // The feed shows a clip before the evening check only if the instant AI look passed.
  if (opts.feed) rows = rows.filter((s) => s.status === "approved" || s.precheck?.ok);
  const mine = new Set<string>();
  if (opts.meId && rows.length) {
    const { data: r } = await db
      .from("reactions")
      .select("submission_id")
      .eq("participant_id", opts.meId)
      .eq("emoji", FIRE)
      .in(
        "submission_id",
        rows.map((s) => s.id),
      );
    (r ?? []).forEach((x) => mine.add(x.submission_id));
  }
  const photos = rows.length ? await photoMap() : new Map<string, string>();
  return rows.map((s) => ({ ...toClip(s, mine), participantPhoto: photos.get(s.participant_id) ?? null }));
}

// The first clips of "Top azi", in this order, whatever their 🔥 count: the feed the pitch opens on.
// Seed clips, so "Resetează demo-ul" keeps them; a reseed of the clips gives them new ids.
export const FEED_PINS = [
  "6de1219d-c571-427c-80d8-72999472adfb", // Mihai · Mâinile sus la Yeat: confetti, lumini de scenă, mâinile sus
  "223de093-4e1a-48be-bf4e-7ecafeea0f69", // Alexia · Cursa în spate: gașca se cară în spate pe plajă
  "c55832c5-1880-4624-a234-46d81518a832", // Ilinca · Golden hour cu Orange
];

export function sortTop(clips: Clip[], pins: string[] = []) {
  const pin = (c: Clip) => (pins.includes(c.id) ? pins.indexOf(c.id) : pins.length);
  return clips.sort((a, b) => pin(a) - pin(b) || b.fires - a.fires || (b.score ?? 0) - (a.score ?? 0));
}

export async function getFeed(opts: { sort?: "top" | "new"; questId?: string; meId?: string; limit?: number } = {}) {
  const clips = await getClips({ feed: true, questId: opts.questId, meId: opts.meId, limit: 80 });
  if (opts.sort !== "new") {
    const pins = opts.questId ? [] : FEED_PINS;
    // The 80 newest clips may leave out an older pinned one: fetch it on its own.
    const missing = pins.filter((id) => !clips.some((c) => c.id === id));
    if (missing.length) clips.push(...(await getClips({ feed: true, ids: missing, meId: opts.meId })));
    sortTop(clips, pins);
  }
  return clips.slice(0, opts.limit ?? 40);
}

// Points: everyone tagged in a clip gets its points (crew quests credit the whole crew).
async function pointsByPerson() {
  const { data: subs } = await db.from("submissions").select("participant_id, quest_id, people, points, status").is("deleted_at", null);
  const pts = new Map<string, { points: number; clips: number; pending: number }>();
  // Points count once per person per challenge: another clip of the same challenge can still get
  // fires or win the best-clip prize, but it does not pay the points again. Approved clips go first,
  // so the points that count are confirmed ones when there are any.
  const counted = (subs ?? []).filter((s) => s.status !== "rejected").sort((a, b) => Number(b.status === "approved") - Number(a.status === "approved"));
  const paid = new Set<string>();
  for (const s of counted) {
    for (const pid of s.people?.length ? s.people : [s.participant_id]) {
      const row = pts.get(pid) ?? { points: 0, clips: 0, pending: 0 };
      row.clips += 1;
      if (!paid.has(`${pid}:${s.quest_id}`)) {
        paid.add(`${pid}:${s.quest_id}`);
        row.points += s.points;
        if (s.status === "pending") row.pending += s.points;
      }
      pts.set(pid, row);
    }
  }
  return pts;
}

export type LeaderRow = { id: string; name: string; color: string; points: number; clips: number; code?: string; crew?: string | null; photo?: string | null };

export async function getLeaderboard(limit = 10): Promise<LeaderRow[]> {
  const [{ data: people }, pts, photos] = await Promise.all([
    db.from("participants").select("id, name, avatar_color, code, crew:crews!participants_crew_id_fkey(emoji)"),
    pointsByPerson(),
    photoMap(),
  ]);
  return (people ?? [])
    .map((p) => ({
      id: p.id,
      name: p.name,
      color: p.avatar_color,
      code: p.code,
      crew: (p.crew as unknown as { emoji: string } | null)?.emoji ?? null,
      photo: photos.get(p.id) ?? null,
      points: pts.get(p.id)?.points ?? 0,
      clips: pts.get(p.id)?.clips ?? 0,
    }))
    .filter((r) => r.clips > 0)
    .sort((a, b) => b.points - a.points)
    .slice(0, limit);
}

export type Member = { id: string; name: string; color: string; code: string; photo?: string | null };
export type CrewRow = Crew & { members: Member[]; points: number; rank: number; photo?: string | null };

export async function getCrews(): Promise<CrewRow[]> {
  const [{ data: crews }, { data: people }, pts, photos] = await Promise.all([
    db.from("crews").select("*"),
    db.from("participants").select("id, name, avatar_color, code, crew_id").not("crew_id", "is", null).order("created_at"),
    pointsByPerson(),
    photoMap(),
  ]);
  return ((crews as Crew[]) ?? [])
    .map((c) => {
      const members = (people ?? []).filter((p) => p.crew_id === c.id).map((p) => ({ id: p.id, name: p.name, color: p.avatar_color, code: p.code, photo: photos.get(p.id) ?? null }));
      return { ...c, members, photo: photos.get(c.id) ?? null, points: members.reduce((a, m) => a + (pts.get(m.id)?.points ?? 0), 0), rank: 0 };
    })
    .filter((c) => c.members.length > 0)
    .sort((a, b) => b.points - a.points)
    .map((c, i) => ({ ...c, rank: i + 1 }));
}

export async function getMyCrew(crewId: string | null) {
  if (!crewId) return null;
  return (await getCrews()).find((c) => c.id === crewId) ?? null;
}

export type Person = { id: string; name: string; color: string; code: string; crew_id: string | null; how?: string; photo?: string | null };

export async function getFriends(pid: string): Promise<Person[]> {
  const { data } = await db.from("friendships").select("a, b, how, created_at").or(`a.eq.${pid},b.eq.${pid}`).order("created_at", { ascending: false });
  const ids = (data ?? []).map((f) => (f.a === pid ? f.b : f.a));
  if (!ids.length) return [];
  const [{ data: people }, photos] = await Promise.all([db.from("participants").select("id, name, avatar_color, code, crew_id").in("id", ids), photoMap()]);
  return ids.flatMap((id) => {
    const p = people?.find((x) => x.id === id);
    if (!p) return [];
    const how = data?.find((f) => f.a === id || f.b === id)?.how;
    return [{ id: p.id, name: p.name, color: p.avatar_color, code: p.code, crew_id: p.crew_id, how, photo: photos.get(p.id) ?? null }];
  });
}

export async function getParticipantByCode(code: string): Promise<Participant | null> {
  const { data } = await db.from("participants").select("*").eq("code", code.toUpperCase()).maybeSingle();
  return (data as Participant) ?? null;
}

export async function getCrewByCode(code: string): Promise<Crew | null> {
  const { data } = await db.from("crews").select("*").eq("code", code.toUpperCase()).maybeSingle();
  return (data as Crew) ?? null;
}

export async function getParticipantStats(pid: string) {
  const [clips, pts, { data: received }] = await Promise.all([
    getClips({ participantId: pid, meId: pid }),
    pointsByPerson(),
    db.from("submissions").select("fires:reactions(count)").eq("fires.emoji", FIRE).eq("participant_id", pid).is("deleted_at", null),
  ]);
  const mine = pts.get(pid) ?? { points: 0, clips: 0, pending: 0 };
  return {
    clips,
    confirmed: mine.points - mine.pending,
    provisional: mine.pending,
    fires: (received ?? []).reduce((a, s) => a + countOf(s.fires), 0),
    // Views on the clips they sent themselves (a friend's clip they're in counts for the friend).
    views: clips.filter((c) => c.participantId === pid).reduce((a, c) => a + c.views, 0),
  };
}

export async function getTrail(pid: string): Promise<TrailPoint[]> {
  const { data } = await db.from("trail_points").select("lat, lng, at").eq("participant_id", pid).order("at").limit(3000);
  return (data as TrailPoint[]) ?? [];
}

export async function getRewards(): Promise<Reward[]> {
  const { data } = await db.from("rewards").select("*").order("cost_points");
  return (data as Reward[]) ?? [];
}

// likes = 🔥 on the promo's clips in the feed, views = people who watched them there, rate = 🔥 per 100 views.
export type VariantStats = PromoVariant & { views: number; likes: number; rate: number; score: number };

export async function getVariants(brandId?: string): Promise<VariantStats[]> {
  let q = db.from("promo_variants").select("*").order("label");
  if (brandId) q = q.eq("brand_id", brandId);
  const { data: variants } = await q;
  const list = (variants as PromoVariant[]) ?? [];
  // No separate vote: a promo is as good as its clips do in the app feed.
  const ids = [...new Set(list.flatMap((v) => v.clip_ids))];
  const clips = ids.length ? await getClips({ ids }) : [];
  const byId = new Map(clips.map((c) => [c.id, c]));
  return list.map((v) => {
    const mine = v.clip_ids.map((id) => byId.get(id)).filter((c): c is Clip => Boolean(c));
    const likes = mine.reduce((a, c) => a + c.fires, 0);
    const views = mine.reduce((a, c) => a + c.views, 0);
    const rate = views ? Math.round((likes / views) * 1000) / 10 : 0;
    // 🔥 decide; views only break ties.
    return { ...v, views, likes, rate, score: likes * 100_000 + views };
  });
}

export async function getTotals(brandId?: string) {
  const clips = await getClips({ brandId });
  const participants = new Set(clips.flatMap((c) => c.people));
  return {
    participants: participants.size,
    submitted: clips.length,
    approved: clips.filter((c) => c.status === "approved").length,
    pending: clips.filter((c) => c.status === "pending").length,
    rejected: clips.filter((c) => c.status === "rejected").length,
    fires: clips.reduce((a, c) => a + c.fires, 0),
    offline: clips.filter((c) => c.filmedOffline).length,
  };
}

export async function getSocialTotals() {
  const [{ count: crews }, { count: friendships }, { count: taps }, { count: reactions }, { data: walkers }] = await Promise.all([
    db.from("crews").select("*", { count: "exact", head: true }),
    db.from("friendships").select("*", { count: "exact", head: true }),
    db.from("friendships").select("*", { count: "exact", head: true }).neq("how", "crew"),
    db.from("reactions").select("*", { count: "exact", head: true }).eq("emoji", FIRE),
    db.from("participants").select("id").eq("tracking", true),
  ]);
  const { count: deleted } = await db.from("submissions").select("*", { count: "exact", head: true }).not("deleted_at", "is", null);
  const { count: hidden } = await db.from("submissions").select("*", { count: "exact", head: true }).eq("in_feed", false).is("deleted_at", null);
  return { crews: crews ?? 0, friendships: friendships ?? 0, met: taps ?? 0, reactions: reactions ?? 0, mapped: walkers?.length ?? 0, deleted: deleted ?? 0, hidden: hidden ?? 0 };
}

export type ZoneCrowd = { zone: Zone; visitors: number; minutes: number; peak: string | null };

// Where people actually spent the night, from everyone's map trail (only people who turned it on).
export async function getCrowd(): Promise<{ zones: ZoneCrowd[]; people: number }> {
  const { data } = await db.from("trail_points").select("participant_id, lat, lng, at").order("at").limit(20000);
  const byPerson = new Map<string, TrailPoint[]>();
  for (const r of (data ?? []) as (TrailPoint & { participant_id: string })[]) {
    const list = byPerson.get(r.participant_id) ?? [];
    list.push(r);
    byPerson.set(r.participant_id, list);
  }
  const acc = new Map<string, { zone: Zone; visitors: Set<string>; minutes: number; hours: Map<number, number> }>();
  for (const [pid, pts] of byPerson) {
    for (const s of stops(project(pts))) {
      const a = acc.get(s.zone.id) ?? { zone: s.zone, visitors: new Set(), minutes: 0, hours: new Map() };
      a.visitors.add(pid);
      a.minutes += s.minutes;
      const h = tzParts(new Date(s.from)).h;
      a.hours.set(h, (a.hours.get(h) ?? 0) + 1);
      acc.set(s.zone.id, a);
    }
  }
  const zones = [...acc.values()]
    .map((a) => {
      const top = [...a.hours.entries()].sort((x, y) => y[1] - x[1])[0];
      return { zone: a.zone, visitors: a.visitors.size, minutes: Math.round(a.minutes), peak: top ? `${String(top[0]).padStart(2, "0")}:00` : null };
    })
    .sort((x, y) => y.minutes - x.minutes);
  return { zones, people: byPerson.size };
}

// Clips for each promo variant. If its clips were removed (e.g. seed clips re-made),
// fill in with the brand's best approved clips so the edit never plays empty.
export async function variantClips(variants: PromoVariant[]) {
  const ids = [...new Set(variants.flatMap((v) => v.clip_ids))];
  const brand = variants[0]?.brand_id;
  const [clips, best] = await Promise.all([ids.length ? getClips({ ids }) : [], getClips({ status: "approved", brandId: brand, limit: 40 })]);
  const byId = new Map(clips.map((c) => [c.id, c]));
  return new Map(
    variants.map((v, i) => {
      let list = v.clip_ids.map((id) => byId.get(id)).filter((c): c is Clip => Boolean(c));
      if (list.length < 3) {
        const pool = [...best].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
        const start = (i * 2) % Math.max(1, pool.length);
        list = [...pool.slice(start), ...pool.slice(0, start)].slice(0, 5);
      }
      return [v.id, list.map((c) => ({ id: c.id, url: c.url, poster: c.poster, by: c.participantName, photo: c.participantPhoto ?? null }))];
    }),
  );
}

// The prize ladder with each prize's sponsor (name, slug, colour).
export async function getPrizeCatalog(): Promise<Prize[]> {
  const { data } = await db.from("rewards").select("*, brand:brands(name, slug, color, is_festival)").order("cost_points");
  return (data as Prize[]) ?? [];
}

// How many people earned each of a sponsor's prizes: quest rewards (approved clips, everyone in them)
// and ladder prizes (confirmed points past the threshold).
export async function getPrizeUptake(brandId: string) {
  const [{ data: rewards }, { data: quests }, { data: subs }, pts] = await Promise.all([
    db.from("rewards").select("title, emoji, cost_points, stock").eq("brand_id", brandId).order("cost_points"),
    db.from("quests").select("id, title, emoji, reward").eq("brand_id", brandId),
    db.from("submissions").select("quest_id, people, participant_id").eq("status", "approved").is("deleted_at", null),
    pointsByPerson(),
  ]);
  const confirmed = [...pts.values()].map((r) => r.points - r.pending);
  const rows = [
    ...(quests ?? []).filter((q) => q.reward).map((q) => ({
      emoji: q.emoji as string,
      title: q.reward as string,
      how: `pentru „${q.title}”`,
      people: (subs ?? []).filter((s) => s.quest_id === q.id).reduce((a, s) => a + (s.people?.length || 1), 0),
      stock: null as number | null,
    })),
    ...(rewards ?? []).map((r) => ({
      emoji: r.emoji as string,
      title: r.title as string,
      how: `la ${r.cost_points} puncte`,
      people: confirmed.filter((p) => p >= r.cost_points).length,
      stock: r.stock as number | null,
    })),
  ];
  return rows;
}

