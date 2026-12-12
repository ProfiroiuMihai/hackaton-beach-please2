import "server-only";
import { createClient } from "@supabase/supabase-js";

export const BUCKET = "quest-clips";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const secret = process.env.SUPABASE_SECRET_KEY!;

// Server-only client on the `quests` schema. The secret key never reaches the browser.
export const db = createClient(url, secret, {
  db: { schema: "quests" },
  auth: { persistSession: false, autoRefreshToken: false },
});

export function publicUrl(path: string | null | undefined) {
  if (!path) return null;
  return `${url}/storage/v1/object/public/${BUCKET}/${path}`;
}
