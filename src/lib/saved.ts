import "server-only";
import { BUCKET, db } from "./db";

// AI text that is not live (the night's story, the crew's "what now" pick) is written once and
// read back after that, so opening a screen does not call the model again. It is kept as small
// JSON files in Storage (ai-saved/<key>.json): the schema has no table for it. The key says when
// the text goes stale (a new walk, a bigger crew, another half hour).

const pathOf = (key: string) => `ai-saved/${key.replace(/[^a-zA-Z0-9_-]/g, "_")}.json`;
const memory = new Map<string, unknown>();

export async function saved<T>(key: string, make: () => Promise<T>): Promise<T> {
  if (memory.has(key)) return memory.get(key) as T;
  const path = pathOf(key);
  const { data } = await db.storage.from(BUCKET).download(path);
  if (data) {
    try {
      const value = JSON.parse(await data.text()) as T;
      memory.set(key, value);
      return value;
    } catch {
      // unreadable file: make it again
    }
  }
  const value = await make();
  memory.set(key, value);
  await db.storage
    .from(BUCKET)
    .upload(path, new Blob([JSON.stringify(value)], { type: "application/json" }), { upsert: true, contentType: "application/json" })
    .catch(() => {});
  return value;
}

// Short stable key for an input: same input, same saved answer.
export function keyOf(v: unknown) {
  const s = JSON.stringify(v);
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
