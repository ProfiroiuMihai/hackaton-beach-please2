"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { agentReply, crewNames, crewPick, draftMission, nightStory, planPromos, precheckClip, questTips } from "@/lib/ai";
import { agentById, type ChatTurn } from "@/lib/agents";
import { autoCheck } from "@/lib/auto-check";
import { BUCKET, db, publicUrl } from "@/lib/db";
import { getClips, getCrews, getFriends, getParticipantByCode, getPrizeCatalog, getQuest, getQuests, getTrail } from "@/lib/data";
import { darePrize, dareZone, lineup, pickCover } from "@/lib/festival";
import { forgetPhotos, photoMap, photoUploadTarget, type PhotoKind } from "@/lib/photos";
import { keyOf, saved } from "@/lib/saved";
import { clearParticipantCookie, getParticipant, setParticipantCookie, setRoleCookie, type Role } from "@/lib/session";
import type { MissionDraft, Precheck, Quest, RelStatus } from "@/lib/types";
import { concertsSeen, demoNight, distanceKm, hashSeed, project, stops, type TrailPoint } from "@/lib/venue";

const COLORS = ["#00ff00", "#e24cf8", "#ffc94d", "#00d4ff", "#ff7a00", "#ff453a", "#7c5cff", "#3ddc84"];
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const newCode = (n = 5) => Array.from({ length: n }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join("");

async function me() {
  const p = await getParticipant();
  if (!p) throw new Error("Intră în aplicație mai întâi");
  return p;
}

// ---------- Phone app: account ----------

export async function joinAction(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim().slice(0, 24);
  const age = Number(formData.get("age") ?? 0);
  const terms = formData.get("terms") === "on";
  const next = String(formData.get("next") ?? "/app/quests");
  if (!name || !age || !terms) redirect(`/app/join?next=${encodeURIComponent(next)}&err=${!terms && name && age ? "terms" : "1"}`);
  const { data, error } = await db
    .from("participants")
    .insert({
      name,
      age: Math.max(12, Math.min(99, age)),
      avatar_color: COLORS[Math.floor(Math.random() * COLORS.length)],
      code: newCode(),
      terms_at: new Date().toISOString(),
    })
    .select("id")
    .single();
  if (error) throw error;
  await setParticipantCookie(data.id);
  // First stop after joining: bring your crew (skippable), then wherever they were going.
  const safeNext = next.startsWith("/") ? next : "/app/quests";
  // Came from a friend's or crew's code: go straight there.
  if (safeNext.startsWith("/app/friend/") || safeNext.startsWith("/app/quests/crew")) redirect(safeNext);
  redirect(`/app/quests/crew?welcome=1&next=${encodeURIComponent(safeNext)}`);
}

export async function logoutAction() {
  await clearParticipantCookie();
  redirect("/app");
}

export async function updateProfileAction(input: { status?: RelStatus | null; fav_artists?: string[]; going?: string[] }) {
  const p = await me();
  const patch: Record<string, unknown> = {};
  if (input.status !== undefined) patch.status = input.status;
  if (input.fav_artists) patch.fav_artists = input.fav_artists.slice(0, 12);
  if (input.going) patch.going = input.going.slice(0, 20);
  await db.from("participants").update(patch).eq("id", p.id);
  revalidatePath("/app", "layout");
}

// ---------- Phone app: clips ----------

export type UploadTarget = { path: string; token: string };

// Signed upload URLs so the phone uploads straight to Storage (no size limit on our server).
export async function createUploadTargets(ext: string): Promise<{ video: UploadTarget; frames: UploadTarget[] }> {
  await me();
  const safeExt = ["mp4", "webm", "mov"].includes(ext) ? ext : "mp4";
  const id = randomUUID();
  const paths = [`live/${id}.${safeExt}`, `live/${id}-f0.jpg`, `live/${id}-f1.jpg`, `live/${id}-f2.jpg`];
  const signed = await Promise.all(
    paths.map(async (path) => {
      const { data, error } = await db.storage.from(BUCKET).createSignedUploadUrl(path);
      if (error) throw error;
      return { path, token: data.token };
    }),
  );
  return { video: signed[0], frames: signed.slice(1) };
}

export async function precheckAction(questId: string, frames: string[], people: number): Promise<Precheck> {
  await me();
  const quest = await getQuest(questId);
  if (!quest) throw new Error("Dare-ul nu mai există");
  return precheckClip(quest, frames, people);
}

export async function submitClip(input: {
  questId: string;
  videoPath: string;
  framePaths: string[];
  duration: number;
  people?: string[];
  others?: number;
  offline?: boolean;
  precheck?: Precheck | null;
}) {
  const p = await me();
  const quest = await getQuest(input.questId);
  if (!quest) throw new Error("Dare-ul nu mai există");
  // Only people from my own crew can be tagged; I am always in.
  let people = [p.id];
  if (p.crew_id && input.people?.length) {
    const { data: crew } = await db.from("participants").select("id").eq("crew_id", p.crew_id);
    const allowed = new Set((crew ?? []).map((c) => c.id));
    people = [p.id, ...input.people.filter((id) => id !== p.id && allowed.has(id))];
  }
  const { data, error } = await db
    .from("submissions")
    .insert({
      quest_id: quest.id,
      participant_id: p.id,
      video_path: input.videoPath,
      frame_paths: input.framePaths,
      duration_s: Math.round(input.duration * 100) / 100,
      status: "pending",
      points: quest.points, // provisional, shown right away
      crew_id: p.crew_id,
      people,
      filmed_offline: Boolean(input.offline),
      precheck: input.precheck ?? null,
    })
    .select("id")
    .single();
  if (error) throw error;
  const id = data.id as string;
  after(async () => {
    // Filmed without signal: the quick AI check runs now, once the clip is up, so it can reach the feed.
    if (!input.precheck && input.framePaths.length) {
      try {
        const frames = await Promise.all(
          input.framePaths.map(async (fp) => {
            const buf = Buffer.from(await (await fetch(publicUrl(fp)!)).arrayBuffer());
            return `data:image/jpeg;base64,${buf.toString("base64")}`;
          }),
        );
        const check = await precheckClip(quest, frames, people.length + Math.max(0, input.others ?? 0));
        await db.from("submissions").update({ precheck: check }).eq("id", id);
      } catch {}
    }
    // Then the full check, on its own: brand in frame, theme, quality, safety, score.
    if (input.framePaths.length) await autoCheck(id);
  });
  revalidatePath("/app", "layout");
  return { id: data.id as string, points: quest.points, people: people.length };
}

async function ownClip(submissionId: string) {
  const p = await me();
  const { data } = await db.from("submissions").select("id, participant_id").eq("id", submissionId).maybeSingle();
  if (!data || data.participant_id !== p.id) throw new Error("Doar autorul poate schimba clipul");
  return p;
}

export async function setClipVisibilityAction(submissionId: string, patch: { in_feed?: boolean; on_profile?: boolean }) {
  await ownClip(submissionId);
  const clean: Record<string, boolean> = {};
  if (typeof patch.in_feed === "boolean") clean.in_feed = patch.in_feed;
  if (typeof patch.on_profile === "boolean") clean.on_profile = patch.on_profile;
  await db.from("submissions").update(clean).eq("id", submissionId);
  revalidatePath("/app", "layout");
}

// Deleting takes the clip out of the feed, the profile and any partner use.
export async function deleteClipAction(submissionId: string) {
  await ownClip(submissionId);
  await db.from("submissions").update({ deleted_at: new Date().toISOString(), in_feed: false, on_profile: false }).eq("id", submissionId);
  revalidatePath("/", "layout");
}

export async function reactAction(submissionId: string, on: boolean) {
  const p = await me();
  if (on) await db.from("reactions").upsert({ submission_id: submissionId, participant_id: p.id, emoji: "🔥" });
  else await db.from("reactions").delete().match({ submission_id: submissionId, participant_id: p.id, emoji: "🔥" });
  const { count } = await db.from("reactions").select("*", { count: "exact", head: true }).eq("submission_id", submissionId).eq("emoji", "🔥");
  return count ?? 0;
}

// Someone watched a clip in the feed: one 👀 per person per clip, never for your own.
export async function viewAction(submissionId: string) {
  const p = await me();
  const { data: clip } = await db.from("submissions").select("participant_id").eq("id", submissionId).maybeSingle();
  if (!clip || clip.participant_id === p.id) return;
  await db.from("reactions").upsert({ submission_id: submissionId, participant_id: p.id, emoji: "👀" }, { ignoreDuplicates: true });
}

export async function voteAction(variantId: string, liked: boolean, watchMs: number) {
  const p = await getParticipant();
  await db.from("votes").insert({
    variant_id: variantId,
    participant_id: p?.id ?? null,
    liked,
    watch_ms: Math.max(0, Math.min(120_000, Math.round(watchMs))),
  });
}

export async function questTipsAction(questId: string): Promise<string[]> {
  const quest = await getQuest(questId);
  if (!quest) return [];
  if (quest.tips?.length) return quest.tips;
  const tips = await questTips(quest);
  await db.from("quests").update({ tips }).eq("id", questId);
  return tips;
}

// ---------- Phone app: crew and friends ----------

async function befriend(a: string, b: string, how: "tap" | "qr" | "crew") {
  if (a === b) return;
  const [x, y] = a < b ? [a, b] : [b, a];
  await db.from("friendships").upsert({ a: x, b: y, how }, { onConflict: "a,b", ignoreDuplicates: true });
}

const CREW_EMOJI = ["🔥", "🌊", "🌅", "🦈", "🍉", "⚡"];

// Bringing two phones together makes a crew; nobody has to name it first. Neither is in a crew:
// a new one for both, named after whoever tapped. One is in a crew: the other joins it.
// Both are in different crews: nothing moves (the app offers to switch).
async function crewUp(meId: string, meName: string, otherId: string) {
  const { data: rows } = await db.from("participants").select("id, crew_id").in("id", [meId, otherId]);
  const mine = rows?.find((r) => r.id === meId)?.crew_id ?? null;
  const theirs = rows?.find((r) => r.id === otherId)?.crew_id ?? null;
  if (mine && theirs) return;
  let crewId = mine ?? theirs;
  if (!crewId) {
    const { data, error } = await db
      .from("crews")
      .insert({
        name: `Gașca lui ${meName}`.slice(0, 28),
        emoji: CREW_EMOJI[Math.floor(Math.random() * CREW_EMOJI.length)],
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        code: newCode(6),
        created_by: meId,
      })
      .select("id")
      .single();
    if (error) throw error;
    crewId = data.id as string;
  }
  await db.from("participants").update({ crew_id: crewId }).in("id", [meId, otherId]).is("crew_id", null);
}

// Any member can name the crew (or rename it) once it exists.
export async function renameCrewAction(name: string, emoji?: string) {
  const p = await me();
  const clean = name.trim().slice(0, 28);
  if (!p.crew_id) throw new Error("Nu ești încă într-o gașcă");
  if (!clean) throw new Error("Scrie un nume");
  await db.from("crews").update(emoji ? { name: clean, emoji } : { name: clean }).eq("id", p.crew_id);
  revalidatePath("/app", "layout");
}

// Upload slot for my own photo or my crew's photo.
export async function photoTargetAction(kind: PhotoKind) {
  const p = await me();
  if (kind === "crew" && !p.crew_id) throw new Error("Nu ești încă într-o gașcă");
  return photoUploadTarget(kind, kind === "crew" ? p.crew_id! : p.id);
}

export async function photoSavedAction() {
  forgetPhotos();
  revalidatePath("/app", "layout");
}

export async function crewNamesAction(): Promise<string[]> {
  const p = await me();
  const friends = await getFriends(p.id);
  return crewNames([p.name, ...friends.slice(0, 6).map((f) => f.name)]);
}

export async function createCrewAction(name: string, emoji: string) {
  const p = await me();
  const clean = name.trim().slice(0, 28);
  if (!clean) throw new Error("Dă-i un nume gaștii");
  const { data, error } = await db
    .from("crews")
    .insert({ name: clean, emoji: emoji || "🔥", color: COLORS[Math.floor(Math.random() * COLORS.length)], code: newCode(6), created_by: p.id })
    .select("id")
    .single();
  if (error) throw error;
  await db.from("participants").update({ crew_id: data.id }).eq("id", p.id);
  revalidatePath("/app", "layout");
  return data.id as string;
}

export async function joinCrewAction(code: string) {
  const p = await me();
  const { data: crew } = await db.from("crews").select("id").eq("code", code.trim().toUpperCase()).maybeSingle();
  if (!crew) throw new Error("N-am găsit gașca. Verifică codul.");
  await db.from("participants").update({ crew_id: crew.id }).eq("id", p.id);
  const { data: members } = await db.from("participants").select("id").eq("crew_id", crew.id);
  await Promise.all((members ?? []).map((m) => befriend(p.id, m.id, "crew")));
  revalidatePath("/app", "layout");
  return crew.id as string;
}

export async function leaveCrewAction() {
  const p = await me();
  await db.from("participants").update({ crew_id: null }).eq("id", p.id);
  revalidatePath("/app", "layout");
}

// Add a friend into my crew, or me into theirs.
export async function mergeCrewAction(friendId: string) {
  const p = await me();
  const { data: f } = await db.from("participants").select("id, crew_id").eq("id", friendId).single();
  if (p.crew_id && !f?.crew_id) await db.from("participants").update({ crew_id: p.crew_id }).eq("id", friendId);
  else if (!p.crew_id && f?.crew_id) await db.from("participants").update({ crew_id: f.crew_id }).eq("id", p.id);
  revalidatePath("/app", "layout");
}

export type FriendCard = { id: string; name: string; color: string; code: string; crewId: string | null; crewName: string | null; sameCrew?: boolean; photo?: string | null };

async function friendCard(id: string, meId?: string): Promise<FriendCard> {
  const { data } = await db.from("participants").select("id, name, avatar_color, code, crew_id, crew:crews!participants_crew_id_fkey(name, emoji)").eq("id", id).single();
  const crew = data?.crew as unknown as { name: string; emoji: string } | null;
  const { data: mine } = meId ? await db.from("participants").select("crew_id").eq("id", meId).single() : { data: null };
  const photo = (await photoMap()).get(id) ?? null;
  return {
    id,
    name: data?.name ?? "",
    color: data?.avatar_color ?? "#00ff00",
    code: data?.code ?? "",
    crewId: data?.crew_id ?? null,
    crewName: crew?.name ?? null,
    sameCrew: Boolean(data?.crew_id && mine?.crew_id === data.crew_id),
    photo,
  };
}

// Tap phones: both people press within a few seconds of each other; the server pairs the presses.
export async function tapAction(): Promise<{ tapId: string; friend: FriendCard | null }> {
  const p = await me();
  const since = new Date(Date.now() - 6000).toISOString();
  const { data: open } = await db
    .from("taps")
    .select("id, participant_id")
    .is("matched_with", null)
    .neq("participant_id", p.id)
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (open) {
    const { data: claimed } = await db
      .from("taps")
      .update({ matched_with: p.id, matched_at: new Date().toISOString() })
      .eq("id", open.id)
      .is("matched_with", null)
      .select("id")
      .maybeSingle();
    if (claimed) {
      const { data: mine } = await db
        .from("taps")
        .insert({ participant_id: p.id, matched_with: open.participant_id, matched_at: new Date().toISOString() })
        .select("id")
        .single();
      await befriend(p.id, open.participant_id, "tap");
      await crewUp(p.id, p.name, open.participant_id);
      revalidatePath("/app", "layout");
      return { tapId: mine!.id, friend: await friendCard(open.participant_id, p.id) };
    }
  }
  const { data: mine } = await db.from("taps").insert({ participant_id: p.id }).select("id").single();
  return { tapId: mine!.id, friend: null };
}

export async function tapStatusAction(tapId: string): Promise<FriendCard | null> {
  const { data } = await db.from("taps").select("participant_id, matched_with").eq("id", tapId).maybeSingle();
  if (!data?.matched_with) return null;
  revalidatePath("/app", "layout");
  return friendCard(data.matched_with, data.participant_id);
}

// Demo with one phone on stage: a seed person "taps back". Labelled as a demo in the UI.
export async function demoTapAction(): Promise<FriendCard> {
  const p = await me();
  const friends = new Set((await getFriends(p.id)).map((f) => f.id));
  const { data: seeds } = await db.from("participants").select("id, crew_id").eq("is_seed", true);
  const fresh = (seeds ?? []).filter((s) => !friends.has(s.id) && s.id !== p.id);
  // Prefer someone without a crew, so the demo can show "add them to your crew".
  const solo = fresh.filter((s) => !s.crew_id);
  const pool = solo.length ? solo : fresh.length ? fresh : (seeds ?? []);
  const pick = pool[Math.floor(Math.random() * pool.length)];
  await befriend(p.id, pick.id, "tap");
  await crewUp(p.id, p.name, pick.id);
  revalidatePath("/app", "layout");
  return friendCard(pick.id, p.id);
}

export async function befriendByCodeAction(code: string) {
  const p = await me();
  const other = await getParticipantByCode(code);
  if (!other) throw new Error("N-am găsit persoana");
  await befriend(p.id, other.id, "qr");
  await crewUp(p.id, p.name, other.id);
  revalidatePath("/app", "layout");
  return friendCard(other.id, p.id);
}

export async function crewPickAction(): Promise<{
  quest_id: string;
  line: string;
  title: string;
  emoji: string;
  code: string | null;
  target: Quest["target"];
} | null> {
  const p = await me();
  const [quests, crews] = await Promise.all([getQuests({ liveOnly: true }), getCrews()]);
  const crew = crews.find((c) => c.id === p.crew_id);
  const size = crew?.members.length ?? 1;
  const done = new Set((await getClips({ participantId: p.id })).map((c) => c.questId));
  const now = new Date();
  const time = now.toLocaleTimeString("ro-RO", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Bucharest" });
  const input = {
    size,
    nextSets: lineup.slice(1, 4).map((l) => `${l.artist} ${l.time} ${l.stage}`),
    quests: quests.map((q) => ({ id: q.id, title: q.title, crew_min: q.crew_min, points: q.points, done: done.has(q.id), zone: q.target?.zone })),
  };
  // Asked once per crew size, done-list and half hour; every other visit reads the saved pick.
  const slot = Math.floor(now.getTime() / 1800_000);
  const pick = await saved(`crew-pick-${keyOf({ ...input, slot })}`, () => crewPick({ ...input, time }));
  const q = quests.find((x) => x.id === pick.quest_id);
  return q ? { ...pick, title: q.title, emoji: q.emoji, code: q.code, target: q.target } : null;
}

// ---------- Phone app: night map ----------

export async function setTrackingAction(on: boolean) {
  const p = await me();
  await db.from("participants").update({ tracking: on }).eq("id", p.id);
  revalidatePath("/app", "layout");
}

export async function addTrailAction(points: TrailPoint[]) {
  const p = await me();
  const rows = points
    .filter((x) => Number.isFinite(x.lat) && Number.isFinite(x.lng))
    .slice(0, 500)
    .map((x) => ({ participant_id: p.id, lat: x.lat, lng: x.lng, at: x.at }));
  if (rows.length) await db.from("trail_points").insert(rows);
  return rows.length;
}

// Fills last night with a believable walk, for a demo phone that was not at the festival.
export async function demoNightAction() {
  const p = await me();
  await db.from("trail_points").delete().eq("participant_id", p.id);
  const rows = demoNight(hashSeed(p.id + Date.now())).map((x) => ({ participant_id: p.id, lat: x.lat, lng: x.lng, at: x.at }));
  await db.from("trail_points").insert(rows);
  await db.from("participants").update({ tracking: true }).eq("id", p.id);
  revalidatePath("/app", "layout");
}

export async function nightStoryAction() {
  const p = await me();
  const trail = await getTrail(p.id);
  const st = stops(project(trail));
  const clips = await getClips({ participantId: p.id });
  const input = {
    name: p.name,
    km: Math.round(distanceKm(trail) * 10) / 10,
    places: [...new Set(st.map((s) => s.zone.name))],
    concerts: concertsSeen(st).map((c) => c.artist),
    clips: clips.length,
  };
  // Written once per night (same walk, same clips); a new walk or clip writes a new one.
  return saved(`night-${p.id}-${keyOf(input)}`, () => nightStory(input));
}

// ---------- Dashboard ----------

export async function setRoleAction(role: Role) {
  await setRoleCookie(role);
  revalidatePath("/dashboard", "layout");
}

export async function draftMissionAction(brief: string, brandId: string) {
  const { data: brand } = await db.from("brands").select("name").eq("id", brandId).single();
  const draft = await draftMission(brief, brand?.name ?? "Brand");
  const { data: people } = await db.from("participants").select("age");
  const all = people?.length ?? 0;
  const eligible = (people ?? []).filter((p) => (p.age ?? 0) >= (draft.target.min_age ?? 0)).length;
  return { draft, reach: { eligible, all } };
}

export async function publishMissionAction(draft: MissionDraft, brandId: string, brief: string) {
  const { data: last } = await db.from("quests").select("sort").order("sort", { ascending: false }).limit(1).maybeSingle();
  const { data, error } = await db
    .from("quests")
    .insert({
      brand_id: brandId,
      title: draft.title,
      description: draft.description,
      brief,
      must_show: draft.must_show,
      verify_rules: draft.verify_rules,
      // The cover photo is picked once here and saved with the quest.
      target: { ...draft.target, cover: draft.target.cover ?? pickCover(`${draft.title} ${draft.description} ${draft.must_show}`) },
      points: draft.points,
      reward: draft.reward,
      clips_wanted: draft.clips_wanted,
      deadline: new Date(Date.now() + draft.deadline_hours * 3600_000).toISOString(),
      emoji: draft.emoji,
      crew_min: Math.max(1, draft.crew_min ?? 1),
      status: "live",
      sort: (last?.sort ?? 0) + 1,
    })
    .select("id")
    .single();
  if (error) throw error;
  revalidatePath("/", "layout");
  return data.id as string;
}

// The sponsor picks (or un-picks) a clip for the challenge's grand prize. Up to `winners` picks;
// the picks live in the quest's target.best.picked.
export async function pickBestAction(submissionId: string, on: boolean): Promise<{ picked: string[]; error?: string }> {
  const { data: sub } = await db.from("submissions").select("quest_id, status").eq("id", submissionId).single();
  if (!sub) return { picked: [], error: "Clipul nu mai există." };
  const { data: quest } = await db.from("quests").select("target").eq("id", sub.quest_id).single();
  const best = quest?.target?.best as { prize: string; winners: number; picked?: string[] } | undefined;
  if (!best) return { picked: [], error: "Dare-ul nu are un premiu pentru cel mai bun clip." };
  const now = (best.picked ?? []).filter((id) => id !== submissionId);
  if (on) {
    if (sub.status !== "approved") return { picked: best.picked ?? [], error: "Alege doar clipuri acceptate." };
    if (now.length >= best.winners) return { picked: best.picked ?? [], error: `Ai ales deja ${best.winners === 1 ? "câștigătorul" : `${best.winners} câștigători`}. Scoate unul întâi.` };
    now.push(submissionId);
  }
  await db.from("quests").update({ target: { ...quest!.target, best: { ...best, picked: now } } }).eq("id", sub.quest_id);
  revalidatePath("/", "layout");
  return { picked: now };
}

export async function overrideAction(submissionId: string, approve: boolean) {
  const { data: sub } = await db.from("submissions").select("quest_id").eq("id", submissionId).single();
  const { data: quest } = await db.from("quests").select("points").eq("id", sub!.quest_id).single();
  await db
    .from("submissions")
    .update({
      status: approve ? "approved" : "rejected",
      points: approve ? quest!.points : 0,
      reject_reason: approve ? null : "Respins de organizator",
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", submissionId);
  revalidatePath("/dashboard", "layout");
}

export async function generatePromosAction(brandId: string) {
  const { data: brand } = await db.from("brands").select("name").eq("id", brandId).single();
  // Brand clips first; festival clips fill the gaps so a cut always has enough footage.
  // The feed decides what's good: most 🔥 first, the AI's own score breaks ties.
  const own = await getClips({ brandId, status: "approved" });
  const extra = own.length >= 8 ? [] : await getClips({ status: "approved", limit: 20 });
  const pool = [...own, ...extra.filter((c) => !own.some((o) => o.id === c.id))]
    .sort((a, b) => b.fires - a.fires || (b.score ?? 0) - (a.score ?? 0))
    .slice(0, 24);
  const plan = await planPromos(
    brand?.name ?? "Brand",
    pool.map((c) => ({ id: c.id, quest: c.questTitle, summary: c.summary ?? "", score: c.score ?? 0 })),
  );
  await db.from("promo_variants").delete().eq("brand_id", brandId);
  const rows = plan.variants.map((v) => ({
    brand_id: brandId,
    label: v.label,
    hook: v.hook,
    caption: v.caption,
    style: v.style,
    clip_ids: v.clip_ids.length >= 3 ? v.clip_ids : pool.slice(0, 5).map((c) => c.id),
  }));
  const { error } = await db.from("promo_variants").insert(rows);
  if (error) throw error;
  revalidatePath("/", "layout");
}

// Wipes everything the demo audience created; keeps the prepared seed data.
export async function resetDemoAction() {
  const { data: live } = await db.from("submissions").select("video_path, frame_paths").eq("is_seed", false);
  const paths = (live ?? []).flatMap((s) => [s.video_path, ...(s.frame_paths as string[])]).filter(Boolean) as string[];
  for (let i = 0; i < paths.length; i += 100) await db.storage.from(BUCKET).remove(paths.slice(i, i + 100));
  await db.from("votes").delete().not("id", "is", null);
  await db.from("promo_variants").delete().not("id", "is", null);
  await db.from("submissions").delete().eq("is_seed", false);
  await db.from("taps").delete().not("id", "is", null);
  // Audience members leave; their friendships, reactions and trails go with them (cascade).
  await db.from("participants").delete().eq("is_seed", false);
  await db.from("crews").delete().eq("is_seed", false);
  await db.from("quests").delete().is("code", null);
  revalidatePath("/", "layout");
}

// ---------- Chat with the in-app agents ----------

const PLACES = `Intrarea e în vest, lângă parcare. Main Stage e în nord, cu zona VIP chiar lângă. Standul Coca-Cola e în centru, între scene. Food Court e în sud-vest, aproape de intrare. Beach Stage e pe plajă, în est, cu marea în spate. Plaja de Nord e în nord-est, pe nisip. Campingul e cel mai la sud. Epava e în mare, în nord-est. Roata e lângă intrare.`;
const ZONE_NAMES: Record<string, string> = {
  intrare: "Intrare",
  main: "Main Stage",
  beach: "Beach Stage",
  "coca-cola": "Standul Coca-Cola",
  food: "Food Court",
  nord: "Plaja de Nord",
  vip: "VIP",
  camping: "Camping",
};

// What every agent knows: live dares with their prizes and places, tonight's line-up, the map, the points prizes.
async function festivalFacts() {
  const [quests, catalog] = await Promise.all([getQuests({ liveOnly: true }), getPrizeCatalog()]);
  const dares = quests.map((q) => {
    const prize = darePrize(q);
    const zone = dareZone(q.target);
    const crew = q.crew_min > 1 ? `minim ${q.crew_min} oameni` : "singur sau cu cine vrei";
    return `- ${q.emoji} ${q.title}: premiu ${prize ? `${prize.title} (${prize.tag})` : "puncte"}; ${zone ? ZONE_NAMES[zone] ?? zone : "oriunde pe festival"}; +${q.points} pct; ${crew}.${q.must_show ? ` În clip trebuie să se vadă: ${q.must_show}.` : ""}`;
  });
  const show = lineup.map((s) => `- ${s.time} ${s.stage}: ${s.artist}`);
  const ladder = catalog.map((r) => `- ${r.cost_points} pct: ${r.emoji ?? ""} ${r.title}${r.brand?.name ? ` (${r.brand.name})` : ""}`.replace("  ", " "));
  return [
    `DARES LIVE ACUM (fiecare dare are premiul lui; un clip de 15 secunde, verificat automat):\n${dares.join("\n")}`,
    `PROGRAMUL DE DISEARĂ:\n${show.join("\n")}`,
    `HARTA:\n${PLACES}`,
    `PREMII PE PUNCTE (bonus, pe lângă premiul fiecărui dare):\n${ladder.join("\n")}`,
  ].join("\n\n");
}

export async function agentChatAction(agentId: string, history: ChatTurn[]) {
  const agent = agentById(agentId);
  if (!agent) throw new Error("Agentul nu există");
  const turns = history
    .slice(-12)
    .map((m) => ({ role: m.role === "assistant" ? ("assistant" as const) : ("user" as const), text: String(m.text ?? "").slice(0, 600).trim() }))
    .filter((m) => m.text);
  while (turns.length && turns[0].role !== "user") turns.shift();
  if (!turns.length || turns[turns.length - 1].role !== "user") throw new Error("Scrie un mesaj");
  return agentReply(agent.persona, await festivalFacts(), turns);
}
