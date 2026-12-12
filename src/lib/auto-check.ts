import "server-only";
import { verifyClip } from "./ai";
import { readClip, readEnabled } from "./clip-read";
import { db, publicUrl } from "./db";
import { keyElements } from "./triage";
import { readOf, rememberRead } from "./triage-cache";
import type { Quest, Verdict } from "./types";

// Every clip is checked by the AI the moment it is uploaded; nobody presses a button.
// The verdict (brand in frame, theme, quality, safety, score) is stored on the clip, and the
// triage read is kept for the triage page. Both run on Claude Haiku 5.5.

export async function checkClip(submissionId: string): Promise<Verdict> {
  const { data: sub } = await db.from("submissions").select("*").eq("id", submissionId).single();
  if (!sub) throw new Error("Clipul nu există");
  const { data: quest } = await db.from("quests").select("*").eq("id", sub.quest_id).single();
  const frames = (sub.frame_paths as string[]).map((p) => publicUrl(p)!).filter(Boolean);
  const verdict = await verifyClip(quest as Quest, frames);
  await db
    .from("submissions")
    .update({
      status: verdict.accepted ? "approved" : "rejected",
      ai_verdict: verdict,
      ai_score: verdict.score,
      reject_reason: verdict.accepted ? null : verdict.reason,
      points: verdict.accepted ? quest.points : 0,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", submissionId);
  return verdict;
}

type QuestForRead = {
  code: string | null;
  title: string;
  description: string;
  must_show: string | null;
  verify_rules: { theme?: string; brand?: string | null; avoid?: string[] } | null;
  brand: { name: string };
};

const reading = new Set<string>();

export async function readClipById(submissionId: string) {
  if (!readEnabled) return null;
  const { data: sub } = await db
    .from("submissions")
    .select("video_path, frame_paths, quest:quests(code, title, description, must_show, verify_rules, brand:brands(name))")
    .eq("id", submissionId)
    .single();
  const path = sub?.video_path as string | undefined;
  if (!path || !(sub!.frame_paths as string[]).length) return null;
  if (readOf(path) || reading.has(path)) return readOf(path);
  reading.add(path);
  try {
    const q = sub!.quest as unknown as QuestForRead;
    const frames = (sub!.frame_paths as string[]).map((p) => publicUrl(p)!).filter(Boolean);
    const { read } = await readClip(
      { title: q.title, description: q.description, brandName: q.brand.name, elements: keyElements(q), avoid: q.verify_rules?.avoid ?? [] },
      frames,
    );
    rememberRead(path, read);
    return read;
  } finally {
    reading.delete(path);
  }
}

// Run after an upload: the stored check and the triage read, side by side.
export async function autoCheck(submissionId: string) {
  await Promise.allSettled([checkClip(submissionId), readClipById(submissionId)]);
}
