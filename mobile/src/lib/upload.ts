import { File, UploadType } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as VideoThumbnails from "expo-video-thumbnails";
import { Platform } from "react-native";
import { act } from "./api";

type Target = { path: string; url: string };
type Targets = { video: Target; frames: Target[]; apikey: string };

export const contentTypeOf = (ext: string) => (ext === "mov" ? "video/quicktime" : ext === "webm" ? "video/webm" : "video/mp4");
export const extOf = (uri: string) => {
  const e = uri.split("?")[0].split(".").pop()?.toLowerCase() ?? "mp4";
  return ["mp4", "mov", "webm"].includes(e) ? e : "mp4";
};

// One file to a one-time signed Storage URL (same URLs the web app gets from createUploadTargets).
async function put(uri: string, target: Target, contentType: string, apikey: string, onProgress?: (sent: number, total: number) => void) {
  const headers = { "content-type": contentType, "x-upsert": "false", ...(apikey ? { apikey } : {}) };
  if (Platform.OS === "web") {
    const blob = await (await fetch(uri)).blob();
    const res = await fetch(target.url, { method: "PUT", headers, body: blob });
    if (!res.ok) throw new Error(`Upload ${res.status}`);
    return;
  }
  const res = await new File(uri).upload(target.url, {
    httpMethod: "PUT",
    uploadType: UploadType.BINARY_CONTENT,
    mimeType: contentType,
    headers,
    onProgress: onProgress ? ({ bytesSent, totalBytes }) => onProgress(bytesSent, totalBytes) : undefined,
  });
  if (res.status >= 300) throw new Error(`Upload ${res.status}`);
}

// Straight to Storage; our server never holds the video.
export async function uploadClip(clip: { videoUri: string; ext: string; frameUris: string[] }, onProgress?: (pct: number) => void) {
  onProgress?.(5);
  const t = await act<Targets>("uploadTargets", { ext: clip.ext });
  onProgress?.(15);
  const frames = clip.frameUris.slice(0, 3).map((uri, i) =>
    put(uri, t.frames[i], "image/jpeg", t.apikey).then(
      () => t.frames[i].path,
      () => null,
    ),
  );
  await put(clip.videoUri, t.video, contentTypeOf(clip.ext), t.apikey, (sent, total) => onProgress?.(15 + Math.round((sent / Math.max(1, total)) * 70)));
  onProgress?.(85);
  const framePaths = (await Promise.all(frames)).filter((p): p is string => Boolean(p));
  onProgress?.(95);
  return { videoPath: t.video.path, framePaths };
}

// Three small frames (start, middle, end) for the AI look, read on the phone.
export async function framesFromVideo(uri: string, durationS: number): Promise<string[]> {
  const out: string[] = [];
  for (const at of [0.15, 0.5, 0.85]) {
    try {
      const { uri: full } = await VideoThumbnails.getThumbnailAsync(uri, { time: Math.round(durationS * at * 1000), quality: 0.8 });
      const small = await (await ImageManipulator.manipulate(full).resize({ width: 360 }).renderAsync()).saveAsync({ format: SaveFormat.JPEG, compress: 0.75 });
      out.push(small.uri);
    } catch {
      // a frame the phone can't read is skipped; the AI looks at the others
    }
  }
  return out;
}

export async function toDataUrl(uri: string) {
  if (Platform.OS === "web") {
    const blob = await (await fetch(uri)).blob();
    return await new Promise<string>((res, rej) => {
      const r = new FileReader();
      r.onload = () => res(String(r.result));
      r.onerror = () => rej(r.error);
      r.readAsDataURL(blob);
    });
  }
  return `data:image/jpeg;base64,${await new File(uri).base64()}`;
}

// Pick a photo from the library (square crop), shrink it and put it at my (or my crew's) photo slot.
// Returns false when the person closes the picker.
export async function pickAndUploadPhoto(kind: "person" | "crew"): Promise<boolean> {
  const ImagePicker = await import("expo-image-picker");
  const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 0.9 });
  if (picked.canceled || !picked.assets?.[0]) return false;
  const small = await (await ImageManipulator.manipulate(picked.assets[0].uri).resize({ width: 640 }).renderAsync()).saveAsync({
    format: SaveFormat.JPEG,
    compress: 0.8,
  });
  const t = await act<{ url: string; apikey: string }>("photoTarget", { kind });
  const headers = { "content-type": "image/jpeg", "x-upsert": "true", ...(t.apikey ? { apikey: t.apikey } : {}) };
  if (Platform.OS === "web") {
    const res = await fetch(t.url, { method: "PUT", headers, body: await (await fetch(small.uri)).blob() });
    if (!res.ok) throw new Error(`Upload ${res.status}`);
  } else {
    const res = await new File(small.uri).upload(t.url, { httpMethod: "PUT", uploadType: UploadType.BINARY_CONTENT, mimeType: "image/jpeg", headers });
    if (res.status >= 300) throw new Error(`Upload ${res.status}`);
  }
  await act("photoSaved");
  return true;
}
