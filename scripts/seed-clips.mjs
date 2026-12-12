// Upload a folder of prepared clips as already-approved submissions.
//   pnpm seed:clips demo-clips          (adds)
//   pnpm seed:clips demo-clips --reset  (removes earlier seed clips first)
// File names pick the quest by its code: apus-01.mp4, piramida-03.mov, toast-2.mp4
// Needs ffmpeg on the machine (for the 3 preview frames).

import { createClient } from "@supabase/supabase-js";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { randomUUID } from "node:crypto";

const [folder, ...flags] = process.argv.slice(2);
if (!folder) {
  console.error("Usage: pnpm seed:clips <folder> [--reset]");
  process.exit(1);
}

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  db: { schema: "quests" },
  auth: { persistSession: false },
});
const BUCKET = "quest-clips";

if (flags.includes("--reset")) {
  const { data: old } = await db.from("submissions").select("id, video_path, frame_paths").eq("is_seed", true);
  const paths = (old ?? []).flatMap((s) => [s.video_path, ...s.frame_paths]).filter(Boolean);
  for (let i = 0; i < paths.length; i += 100) await db.storage.from(BUCKET).remove(paths.slice(i, i + 100));
  await db.from("submissions").delete().eq("is_seed", true);
  console.log(`Removed ${old?.length ?? 0} earlier seed clips`);
}

const { data: quests } = await db.from("quests").select("id, code, points, title");
const { data: people } = await db.from("participants").select("id").eq("is_seed", true);
if (!quests?.length || !people?.length) throw new Error("Run supabase/seed.sql first");

const files = readdirSync(folder).filter((f) => /\.(mp4|mov|webm)$/i.test(f)).sort();
const notes = {
  apus: ["Apus clar, gașca în cadru, cheița vizibilă", "Lumină caldă, 4 oameni, brand vizibil"],
  piramida: ["Gașca se cară în spate pe plajă, cadru larg", "Cursă în spate prin valuri, toți în cadru"],
  toast: ["Doze ciocnite, logo spre cameră", "Slow-mo reușit, brand clar"],
};

let n = 0;
for (const file of files) {
  const code = file.split(/[-_.]/)[0].toLowerCase();
  const quest = quests.find((q) => q.code === code);
  if (!quest) {
    console.warn(`skip ${file}: no quest with code "${code}"`);
    continue;
  }
  const id = randomUUID();
  const src = join(folder, file);
  const ext = extname(file).toLowerCase();
  const videoPath = `seed/${id}${ext}`;
  const contentType = ext === ".mov" ? "video/quicktime" : ext === ".webm" ? "video/webm" : "video/mp4";

  const duration = Number(
    execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", src]).toString().trim(),
  );
  const tmp = mkdtempSync(join(tmpdir(), "frames-"));
  const framePaths = [];
  for (const [i, at] of [0.2, 0.5, 0.85].entries()) {
    const out = join(tmp, `f${i}.jpg`);
    execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", String(duration * at), "-i", src, "-frames:v", "1", "-vf", "scale=360:-2", "-q:v", "5", out]);
    const p = `seed/${id}-f${i}.jpg`;
    const { error } = await db.storage.from(BUCKET).upload(p, readFileSync(out), { contentType: "image/jpeg", upsert: true });
    if (error) throw error;
    framePaths.push(p);
  }
  const { error: upErr } = await db.storage.from(BUCKET).upload(videoPath, readFileSync(src), { contentType, upsert: true });
  if (upErr) throw upErr;

  const score = 72 + Math.floor(Math.random() * 25);
  const note = notes[code]?.[n % 2] ?? "Clip folosibil";
  const { error } = await db.from("submissions").insert({
    id,
    quest_id: quest.id,
    participant_id: people[n % people.length].id,
    video_path: videoPath,
    frame_paths: framePaths,
    duration_s: Math.round(duration * 100) / 100,
    status: "approved",
    ai_score: score,
    points: quest.points,
    is_seed: true,
    reviewed_at: new Date().toISOString(),
    created_at: new Date(Date.now() - (files.length - n) * 7 * 60_000).toISOString(),
    ai_verdict: {
      accepted: true,
      score,
      summary: note,
      reason: null,
      checks: {
        theme: { ok: true, note: "Tema misiunii se vede" },
        quality: { ok: true, note: "Cadru stabil, lumină bună" },
        brand: { ok: true, note: "Brandul apare în cadru" },
        safety: { ok: true, note: "Nimic periculos sau nepotrivit" },
      },
      audio_replaced: true,
    },
  });
  if (error) throw error;
  n++;
  console.log(`✓ ${file} → ${quest.title}`);
}
console.log(`Done: ${n} clips`);
