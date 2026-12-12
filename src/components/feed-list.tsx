"use client";

import { AnimatePresence, motion } from "motion/react";
import { Flame, Share2, Sparkles, Trophy, Volume2, VolumeX } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { reactAction, viewAction } from "@/app/actions";
import { Burst, buzz } from "@/components/burst";
import type { Clip } from "@/lib/data";

type Item = Pick<
  Clip,
  "id" | "url" | "poster" | "questId" | "questTitle" | "questEmoji" | "questPoints" | "crewMin" | "participantName" | "participantColor" | "participantCode" | "crew" | "people" | "status" | "summary" | "fires" | "fired" | "precheck" | "inFeed" | "wonBy"
>;

// Full-screen vertical feed: one clip per screen, double tap for 🔥.
export function FeedList({ items, signedIn, meId }: { items: Item[]; signedIn: boolean; meId?: string }) {
  const [muted, setMuted] = useState(true);
  const [nudge, setNudge] = useState(false);
  return (
    <>
      <div className="no-scrollbar h-full snap-y snap-mandatory overflow-y-auto">
        {items.map((c) => (
          <FeedItem key={c.id} clip={c} mine={Boolean(meId && c.people.includes(meId))} muted={muted} onToggleSound={() => setMuted((m) => !m)} signedIn={signedIn} onNeedLogin={() => setNudge(true)} />
        ))}
        <div className="flex h-full snap-start flex-col items-center justify-center gap-4 px-10 text-center">
          <div className="text-5xl">🎬</div>
          <div className="font-display text-4xl">Ai văzut tot</div>
          <p className="text-sm text-muted">Următorul clip din feed poate fi al tău.</p>
          <Link href="/app/quests" className="glow rounded-2xl bg-brand px-6 py-4 font-extrabold text-black">
            Alege un dare
          </Link>
        </div>
      </div>
      <AnimatePresence>
        {nudge && (
          <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }} className="absolute inset-x-4 bottom-28 z-40 flex items-center gap-3 rounded-2xl bg-white p-3 text-black">
            <span className="flex-1 text-sm font-semibold">Intră în joc ca să dai 🔥 și să filmezi și tu.</span>
            <Link href="/app/join?next=/app/quests/feed" className="rounded-xl bg-black px-3 py-2 text-xs font-bold text-white">
              Intră
            </Link>
            <button onClick={() => setNudge(false)} className="px-1 text-lg" aria-label="Închide">
              ×
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function FeedItem({
  clip,
  mine,
  muted,
  onToggleSound,
  signedIn,
  onNeedLogin,
}: {
  clip: Item;
  mine: boolean;
  muted: boolean;
  onToggleSound: () => void;
  signedIn: boolean;
  onNeedLogin: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const lastTap = useRef(0);
  const [fired, setFired] = useState(clip.fired);
  const [fires, setFires] = useState(clip.fires);
  const [bursts, setBursts] = useState<{ id: number; x: number; y: number }[]>([]);

  // Play only the clip on screen. Two seconds on screen counts as a view: that, with the 🔥,
  // is how the sponsor sees which clips (and which promo) work best. Never for your own clip.
  const countable = signedIn && !mine;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let timer: number | undefined;
    let counted = false;
    const io = new IntersectionObserver(
      ([e]) => {
        const v = video.current;
        if (!v) return;
        if (e.isIntersecting) {
          v.play().catch(() => {});
          if (!counted && countable)
            timer = window.setTimeout(() => {
              counted = true;
              viewAction(clip.id).catch(() => {});
            }, 2000);
        } else {
          window.clearTimeout(timer);
          v.pause();
          v.currentTime = 0;
        }
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      window.clearTimeout(timer);
      io.disconnect();
    };
  }, [clip.id, countable]);

  const fire = async (on: boolean) => {
    if (!signedIn) return onNeedLogin();
    setFired(on);
    setFires((n) => n + (on ? 1 : -1));
    if (on) buzz(12);
    try {
      setFires(await reactAction(clip.id, on));
    } catch {
      setFired(!on);
    }
  };

  const onTap = (e: React.MouseEvent) => {
    const now = Date.now();
    if (now - lastTap.current < 300) {
      const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
      setBursts((b) => [...b, { id: now, x: e.clientX - r.left, y: e.clientY - r.top }]);
      setTimeout(() => setBursts((b) => b.filter((x) => x.id !== now)), 1000);
      if (!fired) fire(true);
      else buzz(8);
    }
    lastTap.current = now;
  };

  const share = async () => {
    const url = `${location.origin}/app/quests/feed?clip=${clip.id}`;
    try {
      if (navigator.share) await navigator.share({ title: `${clip.questTitle} · Beach, Please!`, url });
      else await navigator.clipboard.writeText(url);
    } catch {}
  };

  const fresh = clip.status === "pending" && clip.precheck?.ok;
  const waiting = clip.status === "pending" && !clip.precheck?.ok;

  return (
    <div ref={ref} className="relative h-full snap-start overflow-hidden bg-black" onClick={onTap}>
      <video ref={video} src={clip.url} poster={clip.poster ?? undefined} muted={muted} loop playsInline preload="metadata" className="absolute inset-0 h-full w-full object-cover" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/70 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-black via-black/60 to-transparent" />

      {bursts.map((b) => (
        <div key={b.id} className="pointer-events-none absolute" style={{ left: b.x, top: b.y }}>
          <motion.div initial={{ scale: 0.4, opacity: 1 }} animate={{ scale: 1.6, opacity: 0 }} transition={{ duration: 0.7 }} className="-translate-x-1/2 -translate-y-1/2 text-7xl">
            🔥
          </motion.div>
        </div>
      ))}

      {/* Right rail */}
      <div className="absolute bottom-[15.5rem] right-3 z-10 flex flex-col items-center gap-4" onClick={(e) => e.stopPropagation()}>
        <button onClick={() => fire(!fired)} className="relative flex flex-col items-center gap-1" aria-label={fired ? "Retrage 🔥" : "Dă 🔥"}>
          <motion.span
            key={String(fired)}
            initial={{ scale: fired ? 0.6 : 1 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 500, damping: 14 }}
            className={`grid h-12 w-12 place-items-center rounded-full ${fired ? "bg-[#ff7a00]" : "bg-white/15 backdrop-blur"}`}
          >
            <Flame size={24} fill={fired ? "#fff" : "none"} />
          </motion.span>
          {fired && <Burst emoji="🔥" count={8} spread={60} />}
          <span className="text-xs font-extrabold">{fires}</span>
        </button>
        <button onClick={share} className="flex flex-col items-center gap-1" aria-label="Trimite">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-white/15 backdrop-blur">
            <Share2 size={20} />
          </span>
          <span className="text-[10px] font-bold">Trimite</span>
        </button>
        <button onClick={onToggleSound} className="grid h-10 w-10 place-items-center rounded-full bg-white/15 backdrop-blur" aria-label={muted ? "Pornește sunetul" : "Oprește sunetul"}>
          {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
        </button>
      </div>

      {/* Who and what */}
      <div className="absolute inset-x-0 bottom-0 z-10 px-4 pb-28" onClick={(e) => e.stopPropagation()}>
        <div className="pr-16">
          <Link href={`/app/u/${clip.participantCode}`} className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-full text-sm font-black text-black ring-2 ring-white/80" style={{ background: clip.participantColor }}>
              {clip.participantName[0]}
            </span>
            <span className="font-bold">{clip.participantName}</span>
            {clip.crew && (
              <span className="truncate rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-semibold backdrop-blur">
                {clip.crew.emoji} {clip.crew.name}
                {clip.people.length > 1 ? ` · ${clip.people.length}` : ""}
              </span>
            )}
          </Link>
          {clip.summary && <p className="mt-2 line-clamp-2 text-[13px] text-white/85">{clip.summary}</p>}
          {clip.wonBy && (
            <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#ffc94d] px-2 py-0.5 text-[10px] font-bold text-black">
              <Trophy size={10} /> Ales de {clip.wonBy} · marele premiu
            </div>
          )}
          {fresh && (
            <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-brand/15 px-2 py-0.5 text-[10px] font-bold text-brand">
              <Sparkles size={10} /> Proaspăt · trecut de AI pe loc
            </div>
          )}
          {(waiting || !clip.inFeed) && (
            <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold text-white/85">
              {!clip.inFeed ? "Ascuns din feed · doar tu și gașca îl vedeți" : "În verificare · apare în feed după ce trece de AI"}
            </div>
          )}
        </div>
        <Link href={`/app/quests/${clip.questId}`} className="mt-3 flex items-center gap-3 rounded-2xl bg-white/12 p-2.5 pr-3 backdrop-blur-md">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-black/40 text-xl">{clip.questEmoji}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-bold">{clip.questTitle}</span>
            <span className="text-[11px] text-white/70">
              +{clip.questPoints} pct{clip.crewMin > 1 ? ` · minim ${clip.crewMin} oameni` : ""}
            </span>
          </span>
          <span className="rounded-xl bg-brand px-3 py-2 text-xs font-extrabold text-black">{mine ? "Refă" : "Fă și tu"}</span>
        </Link>
      </div>
    </div>
  );
}
