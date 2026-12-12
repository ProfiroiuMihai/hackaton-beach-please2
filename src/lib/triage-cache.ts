import "server-only";
import saved from "./triage-real.json";
import type { ClipRead } from "./triage";

// AI reads by clip storage path. The prepared clips come from triage-real.json
// (pnpm triage:real); clips read live from the triage page are kept here in memory
// for as long as this server process runs.
const live = new Map<string, ClipRead>();
const file = saved as unknown as { model: string; avgMs: number; avgInputTokens: number; avgOutputTokens: number; reads: Record<string, ClipRead> };

export const readOf = (path: string | null) => (path ? (live.get(path) ?? file.reads[path] ?? null) : null);
export const rememberRead = (path: string, read: ClipRead) => live.set(path, read);
export const readStats = { model: file.model, avgMs: file.avgMs, tokens: { in: file.avgInputTokens, out: file.avgOutputTokens } };

// The storage path a clip's public URL points at ("seed/<id>.mp4").
export const pathOf = (url: string) => url.split("/quest-clips/")[1] ?? null;
