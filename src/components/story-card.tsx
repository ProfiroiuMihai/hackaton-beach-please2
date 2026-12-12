"use client";

import { Play } from "lucide-react";
import { useRef, useState } from "react";

// Festival-goer video card ("Hear it from them" on beach-please.ro). Tap to play with sound.
export function StoryCard({ name, from, video, poster }: { name: string; from: string; video: string; poster: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) {
      v.muted = false;
      v.play().catch(() => {});
    } else v.pause();
  };
  return (
    <button onClick={toggle} className="card relative aspect-[9/16] w-36 shrink-0 overflow-hidden rounded-3xl text-left">
      <video
        ref={ref}
        src={video}
        poster={poster}
        playsInline
        loop
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/0 to-black/0" />
      {!playing && (
        <span className="glass absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full">
          <Play size={14} fill="currentColor" />
        </span>
      )}
      <div className="absolute inset-x-3 bottom-3">
        <div className="font-display text-xl">{name}</div>
        <div className="text-[11px] font-semibold text-white/75">{from}</div>
      </div>
    </button>
  );
}
