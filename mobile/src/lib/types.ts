export type Brand = {
  id: string;
  name: string;
  slug: string;
  color: string;
  tagline: string | null;
  budget_eur: number;
  is_festival: boolean;
};

export type VerifyRules = { theme?: string; brand?: string | null; avoid?: string[] };
// zone_id: the place on the festival map (venue-zones.json); cover: the photo the app shows;
// artist/set: for challenges tied to a concert. All saved once, read from the database.
export type Target = { min_age?: number; zone?: string; why?: string; zone_id?: string; cover?: string; artist?: string; set?: string; prizes?: number;
  // A grand prize the sponsor gives to the best clip(s), picked by hand: quality, not speed.
  best?: { prize: string; winners: number; picked?: string[] };
};

export type Quest = {
  id: string;
  code: string | null;
  brand_id: string;
  title: string;
  description: string;
  brief: string | null;
  must_show: string | null;
  verify_rules: VerifyRules;
  target: Target;
  points: number;
  reward: string | null;
  clips_wanted: number;
  deadline: string | null;
  emoji: string;
  status: "draft" | "live" | "closed";
  sort: number;
  created_at: string;
  crew_min: number;
  tips: string[] | null;
  brand?: Brand;
};

export type Crew = {
  id: string;
  name: string;
  emoji: string;
  color: string;
  code: string;
  created_by: string | null;
  is_seed: boolean;
  created_at: string;
};

export type RelStatus = "single" | "taken" | "complicated";

// AI look at a clip on the phone, before it is sent.
export type Precheck = { ok: boolean; checks: { label: string; ok: boolean }[]; tip: string };

export type Participant = {
  id: string;
  name: string;
  age: number | null;
  avatar_color: string;
  is_seed: boolean;
  created_at: string;
  crew_id: string | null;
  code: string;
  status: RelStatus | null;
  fav_artists: string[];
  going: string[];
  terms_at: string | null;
  tracking: boolean;
};

export type Check = { ok: boolean; note: string };
export type Verdict = {
  accepted: boolean;
  score: number;
  summary: string;
  reason: string | null;
  checks: { theme: Check; quality: Check; brand: Check; safety: Check };
  audio_replaced?: boolean;
};

export type Submission = {
  id: string;
  quest_id: string;
  participant_id: string;
  video_path: string | null;
  frame_paths: string[];
  duration_s: number | null;
  status: "pending" | "approved" | "rejected";
  ai_verdict: Verdict | null;
  ai_score: number | null;
  reject_reason: string | null;
  points: number;
  is_seed: boolean;
  created_at: string;
  reviewed_at: string | null;
  crew_id: string | null;
  people: string[];
  filmed_offline: boolean;
  precheck: Precheck | null;
  in_feed: boolean;
  on_profile: boolean;
  deleted_at: string | null;
};

export type PromoVariant = {
  id: string;
  quest_id: string | null;
  brand_id: string;
  label: string;
  hook: string;
  caption: string | null;
  style: string;
  clip_ids: string[];
  created_at: string;
};

export type Reward = {
  id: string;
  brand_id: string | null;
  title: string;
  cost_points: number;
  emoji: string;
  stock: number | null;
};

export type MissionDraft = {
  title: string;
  description: string;
  must_show: string;
  verify_rules: VerifyRules;
  target: Target;
  points: number;
  reward: string;
  clips_wanted: number;
  deadline_hours: number;
  emoji: string;
  crew_min: number; // 1 = solo, 2/3/5/10 = crew quest (everyone in the clip gets the points)
};

// ---------- Shapes the web app's /api/mobile returns (built in its src/lib/data.ts) ----------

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
  reason: string | null;
  points: number;
  isSeed: boolean;
  createdAt: string;
  frames: string[];
  fires: number;
  views: number; // people who watched it in the feed
  wonBy: string | null; // the sponsor who picked it for the grand prize
  fired: boolean;
  inFeed: boolean;
  onProfile: boolean;
  filmedOffline: boolean;
  precheck: Precheck | null;
};

export type QuestCard = Quest & { brand: Brand; approved: number; submitted: number; fires: number; people: number };
export type QuestWithBrand = Quest & { brand: Brand };
export type LeaderRow = { id: string; name: string; color: string; points: number; clips: number; code?: string; crew?: string | null; photo?: string | null };
export type Member = { id: string; name: string; color: string; code: string; photo?: string | null };
export type CrewRow = Crew & { members: Member[]; points: number; rank: number; photo?: string | null };
export type Person = { id: string; name: string; color: string; code: string; crew_id: string | null; how?: string; photo?: string | null };
export type FriendCard = { id: string; name: string; color: string; code: string; crewId: string | null; crewName: string | null; sameCrew?: boolean; photo?: string | null };
// Someone else's profile: only what anyone may see.
export type PublicPerson = Pick<Participant, "id" | "name" | "avatar_color" | "code" | "crew_id" | "status" | "fav_artists" | "going"> & { photo?: string | null };
// A challenge someone (or a crew) has clips for, on profile pages.
export type QuestDone = { id: string; title: string; code: string | null; emoji: string; points: number; clips: number };
export type Stats = { clips: Clip[]; confirmed: number; provisional: number; fires: number; views: number };

export type LiveData = {
  leaderboard: LeaderRow[];
  totals: { participants: number; submitted: number; approved: number; pending: number; rejected: number; fires?: number; offline?: number };
  variants: { id: string; label: string; likes: number; views: number; avgWatch: number; score: number }[];
  at: number;
};
