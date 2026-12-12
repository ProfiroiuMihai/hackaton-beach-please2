// How far each challenge got in the app: seen → opened → filmed → clips → ready to post.
// The prototype holds a handful of real clips, so each challenge also carries a deterministic
// "earlier in the festival" baseline sized from what the brand asked for. Real activity in the
// database is added on top, so a clip filmed during the demo still moves the numbers.
// Pure, safe on server and client.
import { rng, type Lane } from "./triage";

export type Funnel = {
  seen: number; // saw the challenge in the app
  opened: number; // opened it and read the brief
  people: number; // filmed and sent at least one clip
  clips: number; // clips sent
  lanes: Record<Lane, number>; // what the automatic check made of those clips
};

export type ReachQuest = { id: string; code: string | null; clips_wanted: number; created_at: string };

export const emptyFunnel = (): Funnel => ({ seen: 0, opened: 0, people: 0, clips: 0, lanes: { post: 0, review: 0, archive: 0, drop: 0 } });

// A challenge prepared for the festival has run all day; one published from the brief studio
// fills up over its first hour.
const RAMP_MS = 60 * 60 * 1000;

export function baseline(q: ReachQuest, now = Date.now()): Funnel {
  const r = rng(`reach:${q.code ?? q.id}`);
  const span = (a: number, b: number) => a + (b - a) * r();
  const ramp = q.code ? 1 : Math.max(0, Math.min(1, (now - Date.parse(q.created_at)) / RAMP_MS));
  const clips = Math.round(q.clips_wanted * span(5.5, 7.5) * ramp);
  const people = Math.round(clips / span(1.08, 1.22));
  const opened = Math.round(people / span(0.68, 0.78));
  const seen = Math.round(opened / span(0.17, 0.22));
  const post = Math.round(clips * span(0.4, 0.48));
  const review = Math.round(clips * span(0.06, 0.1));
  const drop = Math.round(clips * span(0.12, 0.18));
  return { seen, opened, people, clips, lanes: { post, review, archive: Math.max(0, clips - post - review - drop), drop } };
}

// Real people from the database also saw and opened the challenge.
export function withReal(base: Funnel, real: { people: number; clips: number; lanes: Record<Lane, number> }): Funnel {
  return {
    seen: base.seen + real.people,
    opened: base.opened + real.people,
    people: base.people + real.people,
    clips: base.clips + real.clips,
    lanes: {
      post: base.lanes.post + real.lanes.post,
      review: base.lanes.review + real.lanes.review,
      archive: base.lanes.archive + real.lanes.archive,
      drop: base.lanes.drop + real.lanes.drop,
    },
  };
}

export function sumFunnels(list: Funnel[]): Funnel {
  return list.reduce(
    (a, f) => ({
      seen: a.seen + f.seen,
      opened: a.opened + f.opened,
      people: a.people + f.people,
      clips: a.clips + f.clips,
      lanes: { post: a.lanes.post + f.lanes.post, review: a.lanes.review + f.lanes.review, archive: a.lanes.archive + f.lanes.archive, drop: a.lanes.drop + f.lanes.drop },
    }),
    emptyFunnel(),
  );
}

// How many people watched a clip in the feed. Same idea as the challenge funnels: a deterministic
// festival-sized audience that grows over the clip's first hours (more 🔥, more reach), plus the
// real viewers in the database (one 👀 reaction per person). Only clips in the feed get the audience.
const VIEW_RAMP_MS = 6 * 60 * 60 * 1000;
export function clipViews(c: { id: string; createdAt: string; fires: number; status: string; inFeed: boolean }, real: number, now = Date.now()) {
  if (!c.inFeed || c.status === "rejected") return real;
  const r = rng(`views:${c.id}`);
  const span = (a: number, b: number) => a + (b - a) * r();
  const full = span(220, 950) + c.fires * span(40, 70);
  const ramp = Math.max(0, Math.min(1, (now - Date.parse(c.createdAt)) / VIEW_RAMP_MS)) ** 0.6;
  return Math.round(full * ramp) + real;
}
