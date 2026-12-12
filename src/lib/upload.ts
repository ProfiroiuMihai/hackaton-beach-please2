"use client";

import { createClient } from "@supabase/supabase-js";
import { createUploadTargets } from "@/app/actions";

const BUCKET = "quest-clips";

const storage = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false },
  }).storage.from(BUCKET);

export const contentTypeOf = (ext: string) => (ext === "mov" ? "video/quicktime" : ext === "webm" ? "video/webm" : "video/mp4");

// Straight to Storage with one-time signed URLs; our server never holds the video.
export async function uploadClip(clip: { video: Blob; ext: string; frames: Blob[] }, onProgress?: (pct: number) => void) {
  onProgress?.(5);
  const targets = await createUploadTargets(clip.ext);
  const bucket = storage();
  onProgress?.(15);
  const frameUploads = clip.frames
    .slice(0, 3)
    .map((f, i) => bucket.uploadToSignedUrl(targets.frames[i].path, targets.frames[i].token, f, { contentType: "image/jpeg" }));
  const video = await bucket.uploadToSignedUrl(targets.video.path, targets.video.token, clip.video, { contentType: contentTypeOf(clip.ext) });
  if (video.error) throw video.error;
  onProgress?.(85);
  const results = await Promise.all(frameUploads);
  const framePaths = results.map((r, i) => (r.error ? null : targets.frames[i].path)).filter((p): p is string => Boolean(p));
  onProgress?.(95);
  return { videoPath: targets.video.path, framePaths };
}

function grab(video: HTMLVideoElement): Promise<Blob | null> {
  const w = 360;
  const h = Math.round((video.videoHeight / Math.max(1, video.videoWidth)) * w) || 640;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")?.drawImage(video, 0, 0, w, h);
  return new Promise((res) => canvas.toBlob((b) => res(b), "image/jpeg", 0.75));
}

// Three frames (start, middle, end) for the AI look, read on the phone.
export async function framesFromFile(url: string): Promise<{ frames: Blob[]; duration: number }> {
  const v = document.createElement("video");
  v.src = url;
  v.muted = true;
  v.playsInline = true;
  v.preload = "auto";
  await new Promise<void>((res, rej) => {
    v.onloadedmetadata = () => res();
    v.onerror = () => rej(new Error("Nu pot citi clipul. Încearcă un MP4 sau MOV."));
  });
  const duration = Number.isFinite(v.duration) ? v.duration : 5;
  const frames: Blob[] = [];
  for (const at of [0.15, 0.5, 0.85]) {
    v.currentTime = duration * at;
    await new Promise<void>((res) => {
      v.onseeked = () => res();
      setTimeout(res, 1500);
    });
    const b = await grab(v);
    if (b) frames.push(b);
  }
  return { frames, duration };
}

export const blobToDataUrl = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => rej(r.error);
    r.readAsDataURL(b);
  });
