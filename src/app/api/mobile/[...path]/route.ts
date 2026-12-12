import * as A from "@/app/actions";
import { BUCKET, db } from "@/lib/db";
import {
  getBrand,
  getBrands,
  getClips,
  getQuestTotals,
  getCrewByCode,
  getCrews,
  getFeed,
  getFriends,
  getLeaderboard,
  getMyCrew,
  getParticipantByCode,
  getParticipantStats,
  getQuest,
  getQuests,
  getRewards,
  getTrail,
  getVariants,
  variantClips,
} from "@/lib/data";
import { photoMap } from "@/lib/photos";
import { getParticipant, SPONSOR_SLUG } from "@/lib/session";
import type { Participant } from "@/lib/types";

// JSON API for the phone app in mobile/ (React Native). Each GET returns what the matching
// /app page loads on the server; each POST /action/<name> runs the same server action the web
// app uses. Who is calling comes from the x-fq-participant header (see src/proxy.ts).

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Ctx = { params: Promise<{ path: string[] }> };

const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "cache-control": "no-store" } });
const notFound = () => json({ error: "Nu există" }, 404);

// What anyone may see of someone else (no age, no tracking flag, no terms date).
const publicPerson = (p: Participant, photo: string | null = null) => ({
  photo,
  id: p.id,
  name: p.name,
  avatar_color: p.avatar_color,
  code: p.code,
  crew_id: p.crew_id,
  status: p.status,
  fav_artists: p.fav_artists,
  going: p.going,
});

export async function GET(req: Request, { params }: Ctx) {
  const [route, arg] = (await params).path;
  const sp = new URL(req.url).searchParams;
  const me = await getParticipant();

  switch (route) {
    case "me":
      return json({ me });

    case "home": {
      const [quests, variants] = await Promise.all([getQuests({ liveOnly: true }), getVariants()]);
      return json({ quests, variants: variants.length });
    }

    case "quests": {
      const [quests, rewards, variants, board, crews, stats, trending] = await Promise.all([
        getQuests({ liveOnly: true }),
        getRewards(),
        getVariants(),
        getLeaderboard(8),
        getCrews(),
        me ? getParticipantStats(me.id) : Promise.resolve(null),
        getFeed({ sort: "top", limit: 8 }),
      ]);
      const crew = me?.crew_id ? crews.find((c) => c.id === me.crew_id) : undefined;
      // A rejected clip doesn't count as done: you can try again.
      const done = new Set((stats?.clips ?? []).filter((c) => c.status !== "rejected").map((c) => c.questId));
      if (crew) (await getClips({ crewId: crew.id })).filter((c) => c.status !== "rejected").forEach((c) => done.add(c.questId));
      return json({
        me,
        quests,
        rewards,
        variants: variants.length,
        board,
        crews,
        stats: stats ? { confirmed: stats.confirmed, provisional: stats.provisional } : null,
        done: [...done],
        trending,
      });
    }

    case "quest": {
      const quest = arg ? await getQuest(arg) : null;
      if (!quest) return notFound();
      const [clips, crew, friends, totals] = await Promise.all([
        getClips({ questId: quest.id, feed: true, limit: 30 }),
        me ? getMyCrew(me.crew_id) : null,
        me ? getFriends(me.id) : [],
        getQuestTotals(quest.id),
      ]);
      return json({ me, quest, clips, crew, friends, totals });
    }

    case "feed": {
      const sort = sp.get("sort") === "new" ? "new" : "top";
      const questId = sp.get("quest") ?? undefined;
      const clipId = sp.get("clip") ?? undefined;
      const [clips, quest] = await Promise.all([getFeed({ sort, questId, meId: me?.id, limit: 40 }), questId ? getQuest(questId) : null]);
      // Opened from a thumbnail: start at that clip, even if it isn't in the public feed yet.
      const start = clipId ? clips.findIndex((c) => c.id === clipId) : -1;
      let items = start > 0 ? [...clips.slice(start), ...clips.slice(0, start)] : clips;
      if (clipId && start < 0) {
        const [extra] = await getClips({ ids: [clipId], meId: me?.id });
        // Hidden-from-feed clips open only for the people in them and their crew.
        const mine = me && (extra?.participantId === me.id || extra?.people.includes(me.id) || (me.crew_id && extra?.crewId === me.crew_id));
        if (extra && extra.status !== "rejected" && (extra.inFeed || mine)) items = [extra, ...clips];
      }
      return json({ me, items, quest: quest ? { id: quest.id, title: quest.title, emoji: quest.emoji } : null });
    }

    case "crew": {
      if (!me) return json({ me: null });
      // myPhoto: your face on the "you are friends now" screen.
      if (arg === "connect") return json({ me, crew: await getMyCrew(me.crew_id), myPhoto: (await photoMap()).get(me.id) ?? null });
      if (arg === "join") {
        const code = (await params).path[2] ?? "";
        const found = await getCrewByCode(code);
        if (!found) return notFound();
        const crew = (await getCrews()).find((c) => c.id === found.id) ?? null;
        return json({ me, found, crew, already: me.crew_id === found.id });
      }
      const [crews, friends] = await Promise.all([getCrews(), getFriends(me.id)]);
      const crew = crews.find((c) => c.id === me.crew_id) ?? null;
      const clips = crew ? (await getClips({ crewId: crew.id, limit: 24 })).filter((c) => c.status !== "rejected").slice(0, 12) : [];
      return json({ me, crews, friends, crew, clips });
    }

    case "friend": {
      if (!me) return json({ me: null });
      const other = arg ? await getParticipantByCode(arg) : null;
      if (!other) return notFound();
      const [friends, crew, theirCrew] = await Promise.all([getFriends(me.id), getMyCrew(me.crew_id), getMyCrew(other.crew_id)]);
      const photos = await photoMap();
      return json({ me, myPhoto: photos.get(me.id) ?? null, other: publicPerson(other, photos.get(other.id) ?? null), self: other.id === me.id, already: friends.some((f) => f.id === other.id), crew, theirCrew });
    }

    case "u": {
      const p = arg ? await getParticipantByCode(arg) : null;
      if (!p) return notFound();
      const [crew, stats, clips, friends, photos] = await Promise.all([
        getMyCrew(p.crew_id),
        getParticipantStats(p.id),
        getClips({ participantId: p.id, profile: true, meId: me?.id }),
        getFriends(p.id),
        photoMap(),
      ]);
      const isMe = me?.id === p.id;
      const isFriend = isMe || friends.some((f) => f.id === me?.id);
      // The night's path is for friends only, as on the web profile.
      const trail = isFriend ? await getTrail(p.id) : [];
      return json({
        me,
        p: publicPerson(p, photos.get(p.id) ?? null),
        quests: questsDone(clips),
        crew,
        stats: { confirmed: stats.confirmed, provisional: stats.provisional, fires: stats.fires, clips: stats.clips.length, views: stats.views },
        clips,
        friends: friends.length,
        isMe,
        isFriend,
        trail,
      });
    }

    // A crew's page: who is in it, their clips and the challenges they did.
    case "g": {
      const found = arg ? await getCrewByCode(arg) : null;
      if (!found) return notFound();
      const crew = (await getCrews()).find((c) => c.id === found.id) ?? null;
      if (!crew) return notFound();
      const clips = (await getClips({ crewId: crew.id, meId: me?.id, limit: 60 })).filter((c) => c.status !== "rejected" && c.inFeed);
      return json({ me, crew, clips: clips.slice(0, 30), quests: questsDone(clips), mine: me?.crew_id === crew.id });
    }

    case "profile": {
      if (!me) return json({ me: null });
      const [stats, rewards, crew, friends, trail, photos] = await Promise.all([
        getParticipantStats(me.id),
        getRewards(),
        getMyCrew(me.crew_id),
        getFriends(me.id),
        getTrail(me.id),
        photoMap(),
      ]);
      return json({ me, photo: photos.get(me.id) ?? null, stats, rewards, crew, friends, trail });
    }

    case "film": {
      if (!me) return json({ me: null });
      const [mine, approved, sponsor, trail] = await Promise.all([
        getClips({ participantId: me.id }),
        getClips({ status: "approved", limit: 40 }),
        getBrand(SPONSOR_SLUG),
        getTrail(me.id),
      ]);
      return json({ me, mine, approved, sponsor, trail });
    }

    case "vote": {
      const [variants, brands] = await Promise.all([getVariants(), getBrands()]);
      const clipsOf = await variantClips(variants);
      const items = variants.map((v) => {
        const brand = brands.find((b) => b.id === v.brand_id);
        return { id: v.id, label: v.label, hook: v.hook, caption: v.caption, brandName: brand?.name, brandColor: brand?.color, clips: clipsOf.get(v.id) ?? [] };
      });
      return json({ items });
    }

    // Who is waiting behind an invite link, for the join screen.
    case "invite": {
      const next = sp.get("next") ?? "";
      const friendCode = next.match(/^\/friend\/([A-Z0-9]+)/i)?.[1];
      const crewCode = next.match(/^\/quests\/crew\/join\/([A-Z0-9]+)/i)?.[1];
      const [friend, crew] = await Promise.all([friendCode ? getParticipantByCode(friendCode) : null, crewCode ? getCrewByCode(crewCode) : null]);
      return json({ invite: friend ? `${friend.name} te așteaptă` : crew ? `${crew.emoji} ${crew.name} te așteaptă` : null });
    }
  }
  return notFound();
}

// The challenges someone (or a crew) has clips for, newest first, one row each.
function questsDone(clips: Awaited<ReturnType<typeof getClips>>) {
  const seen = new Map<string, { id: string; title: string; code: string | null; emoji: string; points: number; clips: number }>();
  for (const c of clips) {
    const row = seen.get(c.questId) ?? { id: c.questId, title: c.questTitle, code: c.questCode, emoji: c.questEmoji, points: 0, clips: 0 };
    row.clips += 1;
    row.points = Math.max(row.points, c.points);
    seen.set(c.questId, row);
  }
  return [...seen.values()];
}

const COLORS = ["#00ff00", "#e24cf8", "#ffc94d", "#00d4ff", "#ff7a00", "#ff453a", "#7c5cff", "#3ddc84"];
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const newCode = (n = 5) => Array.from({ length: n }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join("");

// Body fields arrive as JSON from the phone; each action checks its own input as on the web.
type Body = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" ? v : "");

const actions: Record<string, (b: Body) => Promise<unknown>> = {
  // Same as the web joinAction, but answers with the new id instead of setting a cookie.
  join: async (b) => {
    const name = str(b.name).trim().slice(0, 24);
    const age = Number(b.age ?? 0);
    if (!name || !age) throw new Error("Completează numele și vârsta.");
    if (b.terms !== true) throw new Error("Bifează acordul ca să poți filma pentru misiuni.");
    const { data, error } = await db
      .from("participants")
      .insert({
        name,
        age: Math.max(12, Math.min(99, age)),
        avatar_color: COLORS[Math.floor(Math.random() * COLORS.length)],
        code: newCode(),
        terms_at: new Date().toISOString(),
      })
      .select("*")
      .single();
    if (error) throw error;
    return { me: data as Participant };
  },

  // Signed one-time upload URLs: the phone PUTs the files straight to Storage.
  uploadTargets: async (b) => {
    const t = await A.createUploadTargets(str(b.ext));
    const base = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/upload/sign/${BUCKET}`;
    const url = (x: { path: string; token: string }) => ({ path: x.path, url: `${base}/${x.path}?token=${encodeURIComponent(x.token)}` });
    return { video: url(t.video), frames: t.frames.map(url), apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "" };
  },
  precheck: (b) => A.precheckAction(str(b.questId), (b.frames as string[]) ?? [], Number(b.people ?? 1)),
  submit: (b) => A.submitClip(b as Parameters<typeof A.submitClip>[0]),
  visibility: (b) => A.setClipVisibilityAction(str(b.id), (b.patch as { in_feed?: boolean; on_profile?: boolean }) ?? {}),
  deleteClip: (b) => A.deleteClipAction(str(b.id)),
  react: (b) => A.reactAction(str(b.id), b.on === true),
  view: (b) => A.viewAction(str(b.id)),
  vote: (b) => A.voteAction(str(b.variantId), b.liked === true, Number(b.watchMs ?? 0)),
  tips: (b) => A.questTipsAction(str(b.questId)),
  updateProfile: (b) => A.updateProfileAction(b as Parameters<typeof A.updateProfileAction>[0]),
  crewNames: () => A.crewNamesAction(),
  renameCrew: (b) => A.renameCrewAction(str(b.name)),
  photoTarget: async (b) => {
    const t = await A.photoTargetAction(b.kind === "crew" ? "crew" : "person");
    return { url: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/upload/sign/${BUCKET}/${t.path}?token=${encodeURIComponent(t.token)}`, apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "" };
  },
  photoSaved: () => A.photoSavedAction(),
  createCrew: (b) => A.createCrewAction(str(b.name), str(b.emoji)),
  joinCrew: (b) => A.joinCrewAction(str(b.code)),
  leaveCrew: () => A.leaveCrewAction(),
  mergeCrew: (b) => A.mergeCrewAction(str(b.friendId)),
  tap: () => A.tapAction(),
  tapStatus: (b) => A.tapStatusAction(str(b.tapId)),
  demoTap: () => A.demoTapAction(),
  befriendByCode: (b) => A.befriendByCodeAction(str(b.code)),
  crewPick: () => A.crewPickAction(),
  setTracking: (b) => A.setTrackingAction(b.on === true),
  addTrail: (b) => A.addTrailAction((b.points as { lat: number; lng: number; at: string }[]) ?? []),
  demoNight: () => A.demoNightAction(),
  nightStory: () => A.nightStoryAction(),
};

export async function POST(req: Request, { params }: Ctx) {
  const [route, name] = (await params).path;
  const run = route === "action" && name ? actions[name] : undefined;
  if (!run) return notFound();
  const body = (await req.json().catch(() => ({}))) as Body;
  try {
    const result = await run(body);
    return json({ ok: true, result: result ?? null });
  } catch (e) {
    return json({ ok: false, error: e instanceof Error ? e.message : "Ceva n-a mers" }, 400);
  }
}
