// Reads every clip in the database with Claude, the way the triage page does, and saves the
// reads to src/lib/triage-real.json so the page opens with them already there.
//   pnpm triage:real            (reads only clips not in the file yet)
//   pnpm triage:real --all      (reads everything again)
// Keys are the clip's storage path, so a re-seed with new files just means new reads.
import { createClient } from "@supabase/supabase-js";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { readClip, READ_MODEL, readEnabled } from "../src/lib/clip-read";
import { keyElements, type ClipRead } from "../src/lib/triage";

const OUT = "src/lib/triage-real.json";
type Saved = { model: string; at: string; avgMs: number; avgInputTokens: number; avgOutputTokens: number; reads: Record<string, ClipRead> };

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const db = createClient(url, process.env.SUPABASE_SECRET_KEY!, { db: { schema: "quests" }, auth: { persistSession: false } });
const pub = (p: string) => `${url}/storage/v1/object/public/quest-clips/${p}`;

type Row = {
  video_path: string;
  frame_paths: string[];
  quest: { code: string | null; title: string; description: string; must_show: string | null; verify_rules: { theme?: string; brand?: string | null; avoid?: string[] }; brand: { name: string } };
};

async function main() {
if (!readEnabled) {
  console.error("AI is off (AI_DEMO_MODE=true or no key): nothing to read.");
  process.exit(1);
}

const all = process.argv.includes("--all");
const saved: Saved = existsSync(OUT) && !all ? JSON.parse(readFileSync(OUT, "utf8")) : { model: READ_MODEL, at: "", avgMs: 0, avgInputTokens: 0, avgOutputTokens: 0, reads: {} };

const { data: subs, error } = await db
  .from("submissions")
  .select("video_path, frame_paths, quest:quests(code, title, description, must_show, verify_rules, brand:brands(name))")
  .is("deleted_at", null)
  .not("video_path", "is", null);
if (error) throw error;

const todo = (subs as unknown as Row[]).filter((s) => s.frame_paths.length && !saved.reads[s.video_path]);
console.log(`${todo.length} clips to read with ${READ_MODEL}`);

const stats: { ms: number; inp: number; out: number }[] = [];
const queue = [...todo];
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let s = queue.shift(); s; s = queue.shift()) {
      const q = s.quest;
      const r = await readClip(
        { title: q.title, description: q.description, brandName: q.brand.name, elements: keyElements(q), avoid: q.verify_rules?.avoid ?? [] },
        s.frame_paths.map(pub),
      );
      saved.reads[s.video_path] = r.read;
      stats.push({ ms: r.ms, inp: r.inputTokens, out: r.outputTokens });
      console.log(`${q.code?.padEnd(9)} ${String(r.read.score).padStart(3)}  ${(r.ms / 1000).toFixed(1)}s  ${r.read.scene}`);
    }
  }),
);

if (stats.length) {
  const avg = (k: "ms" | "inp" | "out") => Math.round(stats.reduce((a, s) => a + s[k], 0) / stats.length);
  Object.assign(saved, { model: READ_MODEL, at: new Date().toISOString(), avgMs: avg("ms"), avgInputTokens: avg("inp"), avgOutputTokens: avg("out") });
}
writeFileSync(OUT, JSON.stringify(saved, null, 1) + "\n");
console.log(`Saved ${Object.keys(saved.reads).length} reads to ${OUT}`);
}

main();
