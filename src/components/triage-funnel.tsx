"use client";

import { Play } from "lucide-react";
import { useEffect, useState } from "react";
import { LANE_ORDER, LANES, num, pct, type Lane, type Stage } from "@/lib/triage";

const STEP_MS = 650;

// The triage, played back stage by stage: each stage shows what it kept and why the rest went.
export function TriageFunnel({ stages, lanes }: { stages: Stage[]; lanes: Record<Lane, number> }) {
  const total = stages[0].kept;
  const [step, setStep] = useState(stages.length); // fully shown until it plays
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let i = 0;
    const tick = () => setStep(++i);
    const t0 = setTimeout(() => setStep(0), 0);
    const id = setInterval(() => {
      tick();
      if (i >= stages.length - 1) clearInterval(id);
    }, STEP_MS);
    return () => {
      clearTimeout(t0);
      clearInterval(id);
    };
  }, [run, stages.length]);

  const done = step >= stages.length - 1;
  const laneTotal = LANE_ORDER.reduce((a, l) => a + lanes[l], 0);

  return (
    <section className="rounded-3xl bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold">Cum a triat AI-ul</h2>
          <p className="mt-1 text-xs text-muted">Fiecare pas păstrează ce trece și spune de ce a scos restul.</p>
        </div>
        <button onClick={() => setRun((r) => r + 1)} className="btn-quiet flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold">
          <Play size={14} /> Rulează din nou
        </button>
      </div>

      <ol className="mt-5 space-y-3">
        {stages.map((s, i) => {
          const shown = i <= step;
          const prev = i ? stages[i - 1].kept : s.kept;
          const gone = prev - s.kept;
          const last = i === stages.length - 1;
          return (
            <li
              key={s.key}
              className={`grid grid-cols-[minmax(120px,190px)_1fr_auto] items-start gap-x-4 transition-opacity duration-500 ${shown ? "opacity-100" : "opacity-25"}`}
            >
              <div className="pt-0.5">
                <div className={`text-sm font-semibold ${last ? "text-ok" : ""}`}>{s.label}</div>
                <div className="text-[11px] leading-snug text-muted">{s.hint}</div>
              </div>
              <div className="pt-1.5">
                <div className="h-3 overflow-hidden rounded-full bg-surface-2" title={`${s.label}: ${num(s.kept)} (${pct(s.kept / total)})`}>
                  <div
                    className="h-full rounded-full bg-brand transition-[width] duration-700 ease-out"
                    style={{ width: shown ? `max(4px, ${(s.kept / total) * 100}%)` : "0%" }}
                  />
                </div>
                {i > 0 && (
                  <div className={`mt-1.5 text-[11px] leading-relaxed text-muted transition-opacity duration-500 ${shown ? "opacity-100" : "opacity-0"}`}>
                    <span className="font-semibold text-text">−{num(gone)}</span>
                    {gone > 0 && ": "}
                    {s.reasons
                      .filter((r) => r.n > 0)
                      .map((r) => `${r.label} ${num(r.n)}`)
                      .join(" · ")}
                  </div>
                )}
              </div>
              <div className={`min-w-20 text-right font-display text-2xl tabular-nums ${last ? "text-ok" : ""}`}>
                {shown ? num(s.kept) : "…"}
                <div className="font-sans text-[10px] font-normal normal-case text-muted">{pct(s.kept / total)}</div>
              </div>
            </li>
          );
        })}
      </ol>

      <div className={`mt-6 transition-opacity duration-700 ${done ? "opacity-100" : "opacity-0"}`}>
        <div className="text-xs font-semibold uppercase tracking-widest text-muted">Unde a ajuns fiecare clip</div>
        <div className="mt-2 flex h-4 gap-0.5 overflow-hidden rounded-full">
          {LANE_ORDER.map((l) => (
            <div key={l} className={`h-full ${LANES[l].bg}`} style={{ width: `${(lanes[l] / laneTotal) * 100}%` }} title={`${LANES[l].label}: ${num(lanes[l])}`} />
          ))}
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {LANE_ORDER.map((l) => (
            <div key={l} className="flex gap-2.5">
              <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-black text-black ${LANES[l].bg}`}>{LANES[l].icon}</span>
              <div>
                <div className="text-sm">
                  <b className={LANES[l].tone}>{num(lanes[l])}</b> {LANES[l].label.toLowerCase()} <span className="text-muted">· {pct(lanes[l] / laneTotal)}</span>
                </div>
                <div className="text-[11px] leading-snug text-muted">{LANES[l].hint}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
