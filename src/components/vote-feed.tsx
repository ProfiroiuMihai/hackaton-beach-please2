"use client";

import { motion } from "motion/react";
import { Heart, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { voteAction } from "@/app/actions";
import { MontagePlayer, type MontageClip } from "./montage-player";

type Item = {
  id: string;
  label: string;
  hook: string;
  caption: string | null;
  brandName?: string;
  brandColor?: string;
  clips: MontageClip[];
};

// TikTok-style test audience: each variant plays, we log watch time and the like.
export function VoteFeed({ items }: { items: Item[] }) {
  const [i, setI] = useState(0);
  const [liked, setLiked] = useState(false);
  const shownAt = useRef(0);

  useEffect(() => {
    shownAt.current = Date.now();
  }, [i]);

  if (items.length === 0)
    return (
      <div className="flex min-h-[70dvh] flex-col items-center justify-center gap-3 px-6 text-center">
        <div className="font-display text-xl font-black">Promo-urile nu sunt gata încă</div>
        <p className="text-sm text-muted">Revino după ce AI-ul montează variantele.</p>
        <Link href="/app/quests" className="rounded-full bg-surface-2 px-5 py-2 text-sm font-semibold">
          Înapoi la Quests
        </Link>
      </div>
    );

  const done = i >= items.length;
  const item = items[Math.min(i, items.length - 1)];

  const next = (like: boolean) => {
    voteAction(item.id, like, Date.now() - shownAt.current).catch(() => {});
    if (like) setLiked(true);
    window.setTimeout(
      () => {
        setLiked(false);
        setI((n) => n + 1);
      },
      like ? 450 : 0,
    );
  };

  if (done)
    return (
      <div className="flex min-h-[70dvh] flex-col items-center justify-center gap-4 px-6 text-center">
        <motion.div initial={{ scale: 0.5 }} animate={{ scale: 1 }} className="text-6xl">
          🗳️
        </motion.div>
        <div className="font-display text-2xl font-black">Mersi de vot!</div>
        <p className="text-sm text-muted">Varianta câștigătoare merge mâine pe contul oficial.</p>
        <div className="flex gap-3">
          <button onClick={() => setI(0)} className="rounded-full bg-surface-2 px-5 py-2 text-sm font-semibold">
            Mai vezi o dată
          </button>
          <Link href="/app/quests" className="rounded-full bg-white px-5 py-2 text-sm font-bold text-black">
            Quests
          </Link>
        </div>
      </div>
    );

  return (
    <div className="px-4 pt-[max(env(safe-area-inset-top),1rem)]">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <div className="caps text-[10px] text-brand">Varianta {item.label} · votul tău contează</div>
          <div className="font-display mt-1 text-3xl leading-none">Care promo merge mâine?</div>
        </div>
        <div className="text-sm text-muted">
          {i + 1}/{items.length}
        </div>
      </div>
      <motion.div key={item.id} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} className="relative">
        <MontagePlayer
          className="h-[56dvh] w-full"
          clips={item.clips}
          hook={item.hook}
          brandName={item.brandName}
          brandColor={item.brandColor}
          beatsPerCut={2}
          autoPlay
        />
        {liked && (
          <motion.div initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1.3, opacity: 1 }} className="absolute inset-0 z-20 grid place-items-center">
            <Heart size={120} className="fill-brand text-brand drop-shadow-2xl" />
          </motion.div>
        )}
      </motion.div>
      {item.caption && <p className="mt-2 line-clamp-1 text-sm text-text/80">{item.caption}</p>}
      <div className="mt-3 flex justify-center gap-6">
        <button onClick={() => next(false)} className="grid h-16 w-16 place-items-center rounded-full bg-surface-2" aria-label="Următoarea">
          <X size={28} />
        </button>
        <button onClick={() => next(true)} className="grid h-16 w-16 place-items-center rounded-full bg-brand text-black glow" aria-label="Îmi place">
          <Heart size={28} className="fill-white" />
        </button>
      </div>
    </div>
  );
}
