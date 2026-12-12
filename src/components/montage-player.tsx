"use client";

import { AnimatePresence, motion } from "motion/react";
import { Music2, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { BEAT_S, playBeat } from "@/lib/beat";
import { ink } from "@/lib/ui";

export type MontageClip = { id: string; url: string; poster?: string | null; label?: string };

type Props = {
  clips: MontageClip[];
  hook?: string;
  title?: string;
  brandName?: string;
  brandColor?: string;
  endCard?: string;
  autoPlay?: boolean;
  loop?: boolean;
  beatsPerCut?: number;
  className?: string;
  onPlayingChange?: (playing: boolean) => void;
  showAudioBadge?: boolean;
};

// Plays clips back-to-back, cut on the beat, original audio muted and replaced
// by the festival beat. It is the "edit" for both promos and personal films.
export function MontagePlayer({
  clips,
  hook,
  title,
  brandName,
  brandColor = "#e24cf8",
  endCard,
  autoPlay = false,
  loop = true,
  beatsPerCut = 4,
  className = "",
  onPlayingChange,
  showAudioBadge = true,
}: Props) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(autoPlay);
  const [sound, setSound] = useState(false);
  const [ended, setEnded] = useState(false);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);
  const stopBeat = useRef<null | (() => void)>(null);
  const cut = BEAT_S * beatsPerCut * 1000;
  const total = clips.length;

  useEffect(() => onPlayingChange?.(playing), [playing, onPlayingChange]);

  const stopSound = useCallback(() => {
    stopBeat.current?.();
    stopBeat.current = null;
    setSound(false);
  }, []);

  // Play the current clip, pause the rest.
  useEffect(() => {
    videos.current.forEach((v, i) => {
      if (!v) return;
      if (i === index && playing && !ended) {
        v.currentTime = 0;
        v.play().catch(() => {});
      } else v.pause();
    });
  }, [index, playing, ended]);

  // Advance on the beat.
  useEffect(() => {
    if (!playing || ended || total === 0) return;
    const t = window.setTimeout(() => {
      if (index + 1 < total) setIndex(index + 1);
      else if (endCard) setEnded(true);
      else if (loop) setIndex(0);
      else {
        stopSound();
        setPlaying(false);
      }
    }, cut);
    return () => window.clearTimeout(t);
  }, [index, playing, ended, total, cut, loop, endCard, stopSound]);

  // End card holds for 2 bars then loops.
  useEffect(() => {
    if (!ended) return;
    const t = window.setTimeout(() => {
      if (loop) {
        setEnded(false);
        setIndex(0);
      } else {
        stopSound();
        setPlaying(false);
      }
    }, cut);
    return () => window.clearTimeout(t);
  }, [ended, loop, cut, stopSound]);

  useEffect(() => () => stopBeat.current?.(), []);

  const toggleSound = () => {
    if (sound) return stopSound();
    stopBeat.current = playBeat();
    setSound(true);
    if (!playing) setPlaying(true);
  };

  if (total === 0) {
    return (
      <div className={`grid place-items-center rounded-3xl bg-surface-2 text-sm text-muted ${className}`}>
        Încă nu sunt clipuri aprobate
      </div>
    );
  }

  return (
    <div className={`@container relative overflow-hidden rounded-3xl bg-black ${className}`}>
      {clips.map((c, i) => (
        <video
          key={c.id + i}
          ref={(el) => {
            videos.current[i] = el;
          }}
          src={c.url}
          poster={c.poster ?? undefined}
          muted
          playsInline
          preload={Math.abs(i - index) <= 1 ? "auto" : "metadata"}
          className="absolute inset-0 h-full w-full object-cover transition-opacity duration-150"
          style={{ opacity: i === index && !ended ? 1 : 0 }}
        />
      ))}

      {/* Story-style progress */}
      <div className="absolute inset-x-3 top-3 z-10 flex gap-1">
        {clips.map((c, i) => (
          <div key={c.id + "bar" + i} className="h-0.5 flex-1 overflow-hidden rounded-full bg-white/30">
            <div
              className="h-full bg-white"
              style={{
                width: i < index || ended ? "100%" : i === index && playing ? "100%" : "0%",
                transition: i === index && playing && !ended ? `width ${cut}ms linear` : "none",
              }}
            />
          </div>
        ))}
      </div>

      {title && (
        <div className="absolute left-4 top-6 z-10 text-xs font-semibold uppercase tracking-wider text-white/80">{title}</div>
      )}

      {/* Hook on the first cut */}
      <AnimatePresence>
        {hook && index === 0 && !ended && (
          <motion.div
            key="hook"
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute inset-x-5 top-1/3 z-10 text-center"
          >
            <span className="font-display box-decoration-clone px-2 py-1 text-[8cqw] font-black leading-snug text-black" style={{ background: "#fff" }}>
              {hook}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Chapter label, e.g. "23:23 · Main Stage" */}
      <AnimatePresence mode="wait">
        {clips[index]?.label && !ended && !(hook && index === 0) && (
          <motion.div
            key={"label" + index}
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            className="absolute inset-x-4 bottom-24 z-10"
          >
            <span className="font-display box-decoration-clone bg-brand px-2 py-0.5 text-[6cqw] leading-snug text-black">{clips[index].label}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* End card */}
      <AnimatePresence>
        {ended && (
          <motion.div
            key="end"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-10 grid place-items-center p-6 text-center"
            style={{ background: `linear-gradient(160deg, ${brandColor}, #050505)` }}
          >
            <div>
              <div className="font-display text-[9cqw] font-black leading-tight">{endCard}</div>
              {brandName && <div className="mt-3 text-sm text-white/80">oferit de {brandName}</div>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {brandName && !ended && (
        <div className="absolute bottom-16 left-4 z-10 rounded-full px-3 py-1 text-xs font-bold" style={{ background: brandColor, color: ink(brandColor) }}>
          {brandName}
        </div>
      )}

      {showAudioBadge && (
        <div className="absolute bottom-4 left-4 z-10 flex items-center gap-1.5 rounded-full bg-black/50 px-2.5 py-1 text-[11px] text-white/90 backdrop-blur">
          <Music2 size={12} /> Sunet original înlocuit
        </div>
      )}

      <div className="absolute bottom-3 right-3 z-10 flex gap-2">
        <button
          type="button"
          onClick={toggleSound}
          className="grid h-10 w-10 place-items-center rounded-full bg-black/50 text-white backdrop-blur"
          aria-label={sound ? "Oprește sunetul" : "Pornește sunetul"}
        >
          {sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>
        <button
          type="button"
          onClick={() => {
            if (playing) stopSound();
            setPlaying(!playing);
          }}
          className="grid h-10 w-10 place-items-center rounded-full bg-white text-black"
          aria-label={playing ? "Pauză" : "Play"}
        >
          {playing ? <Pause size={18} /> : <Play size={18} />}
        </button>
      </div>
    </div>
  );
}
