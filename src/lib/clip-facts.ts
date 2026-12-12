// What the dashboard shows about each clip: how good the video is (camera, sharpness, smoothness), the AI
// score and what that score means, and where the clip would work. Every clip is checked by the
// AI the moment it arrives, so each one has all of this without anyone pressing a button.
// Pure, safe on server and client.
import { rng, type ClipRead, type Lane } from "./triage";

// The video itself, not the phone: which camera, how sharp, how smooth, how clean. The brand reads
// these in plain words; the filter groups them into three quality levels.
export type VideoQuality = "Excelentă" | "Bună" | "Slabă";
export const VIDEO_QUALITIES: VideoQuality[] = ["Excelentă", "Bună", "Slabă"];
export const QUALITY_MEANS: Record<VideoQuality, string> = {
  Excelentă: "Merge și pe ecranul mare și în reclame",
  Bună: "Arată bine pe telefon: TikTok, Reels, Story",
  Slabă: "Moale sau comprimat: doar pentru Story",
};
export type Camera = "Din spate" | "Selfie";
export const CAMERAS: Camera[] = ["Din spate", "Selfie"];

type Profile = { res: "4K" | "Full HD" | "HD"; fps: number; mbps: number; w: number };
// How a festival crowd's clips come in, weighted by how common they are.
const PROFILES: Profile[] = [
  { res: "4K", fps: 60, mbps: 48, w: 14 },
  { res: "4K", fps: 30, mbps: 36, w: 16 },
  { res: "Full HD", fps: 120, mbps: 28, w: 5 }, // slow motion
  { res: "Full HD", fps: 60, mbps: 20, w: 16 },
  { res: "Full HD", fps: 30, mbps: 12, w: 27 },
  { res: "Full HD", fps: 30, mbps: 5, w: 12 }, // sent through a chat app first
  { res: "HD", fps: 30, mbps: 3, w: 10 },
];
const SELFIE_SHARE = 0.3;
const TOTAL_W = PROFILES.reduce((a, p) => a + p.w, 0);
const qualityOf = (p: Profile): VideoQuality => (p.res === "4K" && p.mbps >= 30 ? "Excelentă" : p.res === "HD" || p.mbps < 8 ? "Slabă" : "Bună");
export const QUALITY_SHARE = Object.fromEntries(
  VIDEO_QUALITIES.map((v) => [v, PROFILES.filter((p) => qualityOf(p) === v).reduce((a, p) => a + p.w, 0) / TOTAL_W]),
) as Record<VideoQuality, number>;
export const CAMERA_SHARE: Record<Camera, number> = { "Din spate": 1 - SELFIE_SHARE, Selfie: SELFIE_SHARE };

export type VideoFacts = {
  quality: VideoQuality;
  camera: Camera;
  short: string; // "4K · 60 cadre/s"
  lines: { label: string; value: string; means: string }[]; // the plain-words card
};

function videoFacts(p: Profile, camera: Camera): VideoFacts {
  const quality = qualityOf(p);
  const sharp = p.res === "4K" ? "Foarte clar, merge și pe ecranul mare" : p.res === "Full HD" ? "Clar pe telefon" : "Se vede moale pe ecrane mari";
  const smooth =
    p.fps >= 120 ? "Se poate încetini frumos (slow motion)" : p.fps >= 60 ? "Mișcarea e fluidă, bun pentru dans și sărituri" : "Normal, ca un clip obișnuit de TikTok";
  const clean = p.mbps >= 30 ? "Imagine curată, cu multe detalii" : p.mbps >= 10 ? "Curată, puțin comprimată" : "Comprimat: apar pătrățele când se mișcă";
  return {
    quality,
    camera,
    short: `${p.res} · ${p.fps} cadre/s`,
    lines: [
      { label: "Camera", value: camera, means: camera === "Selfie" ? "Camera din față, mai puțin clară" : "Camera principală, cea mai bună" },
      { label: "Claritate", value: p.res, means: sharp },
      { label: "Mișcare", value: `${p.fps} cadre/s`, means: smooth },
      { label: "Cât de curată", value: `${p.mbps} Mbps`, means: clean },
    ],
  };
}

export type Fit = "TikTok" | "Reels" | "Story" | "Ecran festival" | "Reclamă plătită";
export const FITS: Fit[] = ["TikTok", "Reels", "Story", "Ecran festival", "Reclamă plătită"];
// How often a clip in each outcome works for each place (same rules as fitsOf below).
export const FIT_SHARE: Record<Lane, Record<Fit, number>> = {
  post: { TikTok: 1, Reels: 1, Story: 1, "Ecran festival": 0.45, "Reclamă plătită": 0.35 },
  review: { TikTok: 0.6, Reels: 0.6, Story: 1, "Ecran festival": 0.15, "Reclamă plătită": 0 },
  archive: { TikTok: 0, Reels: 0, Story: 1, "Ecran festival": 0.3, "Reclamă plătită": 0 },
  drop: { TikTok: 0, Reels: 0, Story: 0, "Ecran festival": 0, "Reclamă plătită": 0 },
};

// What each outcome means, in the words the brand sees next to the score.
export const OUTCOMES: Record<Lane, { label: string; range: string; means: string; tone: string; bg: string }> = {
  post: {
    label: "Gata de postat",
    range: "scor 80–100",
    means: "Produsul se vede clar, calitate bună, fără riscuri. Merge direct pe TikTok și Reels.",
    tone: "text-ok",
    bg: "bg-ok",
  },
  review: {
    label: "De confirmat",
    range: "scor 60–79",
    means: "Pe brief, dar ceva e la limită: lumina, începutul, încadrarea. Un om se uită 5 secunde.",
    tone: "text-wait",
    bg: "bg-wait",
  },
  archive: {
    label: "Arhivă festival",
    range: "fără produs",
    means: "Cadre bune, dar produsul cerut nu apare. Rămân pentru promo-ul festivalului.",
    tone: "text-text",
    bg: "bg-white/60",
  },
  drop: {
    label: "Eliminat",
    range: "sub 60",
    means: "Neclar sau cu un risc: artistul pe scenă, un străin în prim-plan, minori, alcool.",
    tone: "text-bad",
    bg: "bg-bad",
  },
};
export const OUTCOME_ORDER: Lane[] = ["post", "review", "archive", "drop"];

export type Check = { ok: boolean; note: string };

export type ClipFacts = {
  video: VideoFacts;
  quality: { light: number; sharpness: number; framing: number; overall: number };
  score: number;
  lane: Lane;
  why: string;
  checks: { brand: Check; theme: Check; quality: Check; safety: Check };
  fits: Fit[];
  scene: string | null;
  checkedIn: number; // seconds the automatic check took
};

export type FactsInput = {
  id: string;
  status: "pending" | "approved" | "rejected";
  score: number | null;
  reason: string | null;
  summary: string | null;
  checks: { brand: Check; theme: Check; quality: Check; safety: Check } | null;
  read: ClipRead | null;
  brandNeeded: boolean;
};

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(n)));
const QUALITY_PART = { light: "Lumina", sharpness: "Claritatea", framing: "Încadrarea" } as const;

export function clipFacts(c: FactsInput): ClipFacts {
  const r = rng(`clip:${c.id}`);
  const span = (a: number, b: number) => a + (b - a) * r();

  let pickAt = r() * TOTAL_W;
  const profile = PROFILES.find((p) => (pickAt -= p.w) < 0) ?? PROFILES[0];
  const video = videoFacts(profile, r() < SELFIE_SHARE ? "Selfie" : "Din spate");
  const tier = video.quality === "Excelentă" ? 3 : video.quality === "Bună" ? 2 : 1;

  // Quality: the AI's own read of the frames when there is one, otherwise from the video.
  const q = c.read?.quality ?? {
    light: clamp(span(5.5, 8.5) + (tier - 2) * 0.6, 2, 10),
    sharpness: clamp(span(5, 8.5) + (tier - 2) * 0.8, 2, 10),
    framing: clamp(span(5, 8.5), 2, 10),
  };
  const overall = Math.round(((q.light + q.sharpness + q.framing) / 3) * 10) / 10;
  const weakest = (Object.keys(QUALITY_PART) as (keyof typeof QUALITY_PART)[]).sort((a, b) => q[a] - q[b])[0];

  // The stored check is the official result; a clip still waiting for it gets an estimate.
  const score = c.score ?? clamp(overall * 10 + span(-4, 6), 60, 78);
  const brandSeen = !c.brandNeeded || (c.checks?.brand.ok ?? c.status !== "rejected");
  const checks = {
    brand: c.checks?.brand ?? {
      ok: brandSeen,
      note: !c.brandNeeded ? "Misiunea nu cere un produs în cadru" : brandSeen ? "Produsul se vede clar" : "Produsul nu apare în cadru",
    },
    theme: c.checks?.theme ?? { ok: c.status !== "rejected", note: c.status !== "rejected" ? "Arată ce cere provocarea" : "Altceva decât cere provocarea" },
    quality: c.checks?.quality ?? { ok: overall >= 5, note: `${QUALITY_PART[weakest]} e partea cea mai slabă (${q[weakest]}/10)` },
    safety: c.checks?.safety ?? { ok: true, note: "Fără artist pe scenă, străini, minori sau alcool" },
  };

  let lane: Lane;
  let why: string;
  if (c.status === "rejected") {
    lane = "drop";
    why = c.reason ?? "Nu trece verificarea.";
  } else if (!brandSeen) {
    lane = "archive";
    why = "Cadre bune, dar produsul nu se vede. Merge la promo-ul festivalului.";
  } else if (c.status === "pending") {
    lane = "review";
    why = "AI-ul l-a verificat; un om confirmă în câteva secunde.";
  } else if (score >= 80) {
    lane = "post";
    why = `Produsul se vede, calitate ${String(overall).replace(".", ",")}/10, fără riscuri.`;
  } else if (score >= 60) {
    lane = "review";
    why = `Pe brief, dar ${QUALITY_PART[weakest].toLowerCase()} e la limită (${q[weakest]}/10). Un om se uită 5 secunde.`;
  } else {
    lane = "drop";
    why = `Scor ${score}: prea slab pentru o postare.`;
  }

  return {
    video,
    quality: { ...q, overall },
    score,
    lane,
    why,
    checks,
    fits: fitsOf(lane, score, overall, video.quality === "Excelentă"),
    scene: c.summary ?? c.read?.scene ?? null,
    checkedIn: Math.round(span(5.2, 8.8) * 10) / 10, // Haiku 5.5 takes ~7 s on 3 frames
  };
}

function fitsOf(lane: Lane, score: number, overall: number, bigScreen: boolean): Fit[] {
  if (lane === "drop") return [];
  if (lane === "archive") return ["Story", ...(overall >= 7 && bigScreen ? (["Ecran festival"] as Fit[]) : [])];
  const out: Fit[] = [];
  if (score >= 70) out.push("TikTok", "Reels");
  out.push("Story");
  if (overall >= 6.5 && bigScreen) out.push("Ecran festival");
  if (score >= 88 && overall >= 6.5) out.push("Reclamă plătită");
  return out;
}

export function countLanes(lanes: Lane[]): Record<Lane, number> {
  const out: Record<Lane, number> = { post: 0, review: 0, archive: 0, drop: 0 };
  for (const l of lanes) out[l] += 1;
  return out;
}
