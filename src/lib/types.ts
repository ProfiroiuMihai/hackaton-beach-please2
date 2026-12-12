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
