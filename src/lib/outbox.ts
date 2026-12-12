"use client";

// Clips that wait on the phone until there is signal. IndexedDB keeps the video
// blob across reloads and app restarts.
export type OutboxItem = {
  id: string;
  questId: string;
  questTitle: string;
  questEmoji: string;
  points: number;
  video: Blob;
  ext: string;
  frames: Blob[];
  duration: number;
  people: string[];
  others?: number; // people in frame who aren't in the app
  createdAt: number;
};

const DB = "fq-outbox";
const STORE = "clips";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const r = run(db.transaction(STORE, mode).objectStore(STORE));
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

export const outbox = {
  add: (item: OutboxItem) => tx("readwrite", (s) => s.put(item)),
  remove: (id: string) => tx("readwrite", (s) => s.delete(id)),
  all: async () => ((await tx("readonly", (s) => s.getAll())) as OutboxItem[]).sort((a, b) => a.createdAt - b.createdAt),
};

// GPS points for the night map, small enough for localStorage.
const TRAIL = "fq-trail";
export const trailQueue = {
  push(p: { lat: number; lng: number; at: string }) {
    const all = trailQueue.all();
    all.push(p);
    localStorage.setItem(TRAIL, JSON.stringify(all.slice(-2000)));
  },
  all(): { lat: number; lng: number; at: string }[] {
    try {
      return JSON.parse(localStorage.getItem(TRAIL) ?? "[]");
    } catch {
      return [];
    }
  },
  clear: () => localStorage.removeItem(TRAIL),
};
