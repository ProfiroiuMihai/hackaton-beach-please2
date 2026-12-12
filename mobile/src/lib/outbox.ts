import AsyncStorage from "@react-native-async-storage/async-storage";
import { Directory, File, Paths } from "expo-file-system";
import { Platform } from "react-native";

// Clips that wait on the phone until there is signal. The video and frames are copied into the
// app's documents folder (they survive restarts); the list itself lives in AsyncStorage.
export type OutboxItem = {
  id: string;
  questId: string;
  questTitle: string;
  questEmoji: string;
  questCover?: string; // photo shown while the clip waits
  points: number;
  videoUri: string;
  ext: string;
  frameUris: string[];
  duration: number;
  people: string[];
  others?: number; // people in frame who aren't in the app
  createdAt: number;
};

const LIST = "fq_outbox";

async function read(): Promise<OutboxItem[]> {
  try {
    return JSON.parse((await AsyncStorage.getItem(LIST)) ?? "[]") as OutboxItem[];
  } catch {
    return [];
  }
}

const write = (items: OutboxItem[]) => AsyncStorage.setItem(LIST, JSON.stringify(items));

// Copies a file from the camera's cache into the item's own folder.
function keep(uri: string, dir: Directory, name: string) {
  if (Platform.OS === "web") return uri;
  const src = new File(uri);
  const dest = new File(dir, name);
  src.copySync(dest, { overwrite: true });
  return dest.uri;
}

export const outbox = {
  async add(item: OutboxItem) {
    let saved = item;
    if (Platform.OS !== "web") {
      const dir = new Directory(Paths.document, "outbox", item.id);
      dir.create({ intermediates: true, idempotent: true });
      saved = {
        ...item,
        videoUri: keep(item.videoUri, dir, `video.${item.ext}`),
        frameUris: item.frameUris.map((u, i) => keep(u, dir, `f${i}.jpg`)),
      };
    }
    const all = await read();
    await write([...all.filter((x) => x.id !== item.id), saved]);
  },
  async remove(id: string) {
    await write((await read()).filter((x) => x.id !== id));
    if (Platform.OS !== "web") {
      const dir = new Directory(Paths.document, "outbox", id);
      if (dir.exists) dir.delete();
    }
  },
  all: async () => (await read()).sort((a, b) => a.createdAt - b.createdAt),
};

// GPS points for the night map, sent in batches.
const TRAIL = "fq_trail";
export type TrailPoint = { lat: number; lng: number; at: string };
export const trailQueue = {
  async push(p: TrailPoint) {
    const all = await trailQueue.all();
    all.push(p);
    await AsyncStorage.setItem(TRAIL, JSON.stringify(all.slice(-2000)));
  },
  async all(): Promise<TrailPoint[]> {
    try {
      return JSON.parse((await AsyncStorage.getItem(TRAIL)) ?? "[]") as TrailPoint[];
    } catch {
      return [];
    }
  },
  clear: () => AsyncStorage.removeItem(TRAIL),
};
