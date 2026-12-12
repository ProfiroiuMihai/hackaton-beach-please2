import "server-only";
import { BUCKET, db, publicUrl } from "./db";

// Profile photos for people and crews. There is no column for them: each photo lives at a fixed
// Storage path (avatars/<participant id>.jpg, crew-photos/<crew id>.jpg) and one folder listing
// says who has one. The listing is cached briefly; an upload clears the cache.

const FOLDER = { person: "avatars", crew: "crew-photos" } as const;
export type PhotoKind = keyof typeof FOLDER;

const pathOf = (kind: PhotoKind, id: string) => `${FOLDER[kind]}/${id}.jpg`;

let cache: { at: number; map: Map<string, string> } | null = null;
const TTL = 15_000;

// id → public URL, with the upload time in the query so phones fetch a new photo after a change.
export async function photoMap(): Promise<Map<string, string>> {
  if (cache && Date.now() - cache.at < TTL) return cache.map;
  const map = new Map<string, string>();
  await Promise.all(
    (Object.keys(FOLDER) as PhotoKind[]).map(async (kind) => {
      const { data } = await db.storage.from(BUCKET).list(FOLDER[kind], { limit: 1000 });
      for (const f of data ?? []) {
        if (!f.name.endsWith(".jpg")) continue;
        const id = f.name.slice(0, -4);
        const v = Date.parse(f.updated_at ?? f.created_at ?? "") || 0;
        map.set(id, `${publicUrl(pathOf(kind, id))}?v=${v}`);
      }
    }),
  );
  cache = { at: Date.now(), map };
  return map;
}

export function forgetPhotos() {
  cache = null;
}

// A one-time URL the phone PUTs the JPEG to; replaces the old photo.
export async function photoUploadTarget(kind: PhotoKind, id: string) {
  const path = pathOf(kind, id);
  const { data, error } = await db.storage.from(BUCKET).createSignedUploadUrl(path, { upsert: true });
  if (error) throw error;
  return { path, token: data.token };
}

export async function removePhoto(kind: PhotoKind, id: string) {
  await db.storage.from(BUCKET).remove([pathOf(kind, id)]);
  forgetPhotos();
}
