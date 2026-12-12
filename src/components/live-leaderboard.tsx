"use client";

import { LayoutGroup, motion } from "motion/react";
import Link from "next/link";
import type { LeaderRow } from "@/lib/data";
import { useLive } from "@/lib/use-live";

const medal = ["🥇", "🥈", "🥉"];

export function LiveLeaderboard({ initial, meId }: { initial: LeaderRow[]; meId?: string }) {
  const live = useLive(undefined, 3000);
  const rows = (live?.leaderboard as LeaderRow[] | undefined) ?? initial;
  return (
    <LayoutGroup>
      <ol className="card rounded-3xl p-2">
        {rows.map((r, i) => (
          <motion.li layout key={r.id} transition={{ type: "spring", stiffness: 400, damping: 32 }}>
            <Link
              href={r.code ? `/app/u/${r.code}` : "#"}
              className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 ${r.id === meId ? "bg-brand/10 ring-1 ring-brand/40" : ""}`}
            >
              <span className="w-6 text-center text-sm font-bold text-muted">{medal[i] ?? i + 1}</span>
              <span className="grid h-8 w-8 place-items-center rounded-full text-xs font-black text-black" style={{ background: r.color }}>
                {r.name[0]}
              </span>
              <span className="flex-1 truncate text-sm font-semibold">
                {r.name} {r.crew && <span className="text-xs">{r.crew}</span>}
                {r.id === meId && <span className="ml-1 text-xs text-brand">(tu)</span>}
              </span>
              <span className="text-xs text-muted">{r.clips} clip{r.clips === 1 ? "" : "uri"}</span>
              <motion.span key={r.points} initial={{ scale: 1.4, color: "#00ff00" }} animate={{ scale: 1, color: "#ffffff" }} className="font-display w-14 text-right text-lg">
                {r.points}
              </motion.span>
            </Link>
          </motion.li>
        ))}
        {rows.length === 0 && <li className="p-4 text-center text-sm text-muted">Încă nimeni. Fă o provocare și apari aici.</li>}
      </ol>
    </LayoutGroup>
  );
}
