"use client";

import { motion } from "motion/react";
import type { Funnel } from "@/lib/reach";
import { num, pct } from "@/lib/triage";
import { type LiveData, useLive } from "@/lib/use-live";

// The brand's funnel across all its challenges. What happens live in the app (a new clip,
// a new person) is added on top of the numbers the page opened with.
export function LiveKpis({ funnel, initial, brand }: { funnel: Funnel; initial: LiveData["totals"]; brand?: string }) {
  const live = useLive(brand, 2500);
  const t = live?.totals ?? initial;
  const newPeople = Math.max(0, t.participants - initial.participants);
  const seen = funnel.seen + newPeople;
  const opened = funnel.opened + newPeople;
  const people = funnel.people + newPeople;
  const clips = funnel.clips + Math.max(0, t.submitted - initial.submitted);
  const ready = funnel.lanes.post + Math.max(0, t.approved - initial.approved);
  const kpis = [
    { label: "Au văzut provocările", value: num(seen) },
    { label: "Le-au deschis", value: num(opened), sub: pct(opened / Math.max(1, seen)) },
    { label: "Au filmat", value: num(people), sub: pct(people / Math.max(1, opened)) },
    { label: "Clipuri primite", value: num(clips) },
    { label: "Gata de postat", value: num(ready), sub: pct(ready / Math.max(1, clips)), accent: "text-ok" },
    { label: "🔥 date în feed", value: num(t.fires ?? 0), accent: "text-[#ff7a00]" },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {kpis.map((k) => (
        <div key={k.label} className="rounded-2xl bg-surface p-4">
          <motion.div key={k.value} initial={{ y: -6, opacity: 0.4 }} animate={{ y: 0, opacity: 1 }} className={`font-display text-3xl font-black tabular-nums ${k.accent ?? ""}`}>
            {k.value}
          </motion.div>
          <div className="mt-1 text-xs text-muted">
            {k.label}
            {k.sub && <span className="ml-1 font-semibold text-text/70">· {k.sub}</span>}
          </div>
        </div>
      ))}
    </div>
  );
}
