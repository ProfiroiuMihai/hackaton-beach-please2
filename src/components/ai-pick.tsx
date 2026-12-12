"use client";

import { ChevronRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { crewPickAction } from "@/app/actions";

type Pick = Awaited<ReturnType<typeof crewPickAction>>;

// The pick stays good for a few minutes; don't make people wait for it on every visit.
const KEY = "fq_pick";
const TTL = 5 * 60_000;
function cached(size: number): Pick | undefined {
  try {
    const c = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as { size: number; at: number; pick: Pick } | null;
    if (c && c.size === size && Date.now() - c.at < TTL) return c.pick;
  } catch {}
  return undefined;
}

// "Ce facem acum?": Haiku picks the next quest for the crew's size, time and line-up.
export function AiPick({ size }: { size: number }) {
  const [pick, setPick] = useState<Pick | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    const hit = cached(size);
    if (hit !== undefined) {
      const t = window.setTimeout(() => alive && setPick(hit), 0);
      return () => {
        alive = false;
        window.clearTimeout(t);
      };
    }
    crewPickAction()
      .then((p) => {
        if (!alive) return;
        setPick(p);
        sessionStorage.setItem(KEY, JSON.stringify({ size, at: Date.now(), pick: p }));
      })
      .catch(() => alive && setPick(null));
    return () => {
      alive = false;
    };
  }, [size]);
  if (pick === null) return null;
  return (
    <Link
      href={pick ? `/app/quests/${pick.quest_id}` : "#"}
      className="relative block overflow-hidden rounded-3xl bg-gradient-to-br from-[#0d2b0d] to-[#071407] p-4 ring-1 ring-brand/25"
    >
      <div className="caps flex items-center gap-1.5 text-[10px] text-brand">
        <Sparkles size={12} /> Ce facem acum? · {size > 1 ? `pentru ${size} oameni` : "pentru tine"}
      </div>
      {pick ? (
        <div className="mt-2 flex items-center gap-3">
          <span className="text-3xl">{pick.emoji}</span>
          <div className="min-w-0 flex-1">
            <div className="font-display text-2xl leading-none">{pick.title}</div>
            <div className="mt-1.5 text-[13px] leading-snug text-text/85">{pick.line}</div>
          </div>
          <ChevronRight size={18} className="shrink-0 text-brand" />
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          <div className="shimmer h-5 w-1/2 rounded-full bg-white/5" />
          <div className="shimmer h-3.5 w-5/6 rounded-full bg-white/5" />
        </div>
      )}
    </Link>
  );
}
