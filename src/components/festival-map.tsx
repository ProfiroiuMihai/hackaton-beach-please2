"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { CrowdMap } from "@/components/night-map";
import type { FestivalCrowd } from "@/lib/festival-crowd";
import { num, pct } from "@/lib/triage";

// The organizer's map: the whole night hour by hour, with how full each zone is.
export function FestivalMap({ crowd }: { crowd: FestivalCrowd }) {
  const [i, setI] = useState(crowd.start);
  const [playing, setPlaying] = useState(false);
  const hour = crowd.hours[i];
  const last = crowd.hours.length - 1;

  // "Redă noaptea" steps through the hours, then stops on the last one.
  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => {
      setI((x) => {
        if (x >= last) {
          setPlaying(false);
          return x;
        }
        return x + 1;
      });
    }, 700);
    return () => clearInterval(t);
  }, [playing, last]);

  const now = crowd.live && i === crowd.start;
  const busy = hour.zones.filter((z) => z.full >= 0.85);
  // Full zones turn people away: the rest are walking between zones.
  const moving = Math.max(0, hour.onSite - hour.zones.reduce((a, z) => a + z.people, 0));

  return (
    <section className="grid gap-5 rounded-3xl bg-surface p-5 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="min-w-0">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-muted">{now ? "Acum pe plajă" : crowd.live ? `Azi la ${hour.label}` : `Aseară la ${hour.label}`}</div>
            <div className="font-display text-5xl font-black tabular-nums">{num(hour.onSite)}</div>
            <div className="text-sm text-muted">oameni pe plajă · {pct(hour.onSite / crowd.scanned)} din biletele scanate</div>
          </div>
          <button
            onClick={() => {
              if (!playing && i >= last) setI(0);
              setPlaying((p) => !p);
            }}
            className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-black"
          >
            {playing ? <Pause size={15} /> : <Play size={15} />} {playing ? "Oprește" : "Redă noaptea"}
          </button>
        </div>

        <input
          type="range"
          min={0}
          max={last}
          value={i}
          onChange={(e) => {
            setPlaying(false);
            setI(Number(e.target.value));
          }}
          className="mt-5 w-full accent-[#00ff00]"
          aria-label="Ora"
        />
        <div className="mt-1 flex justify-between text-[10px] tabular-nums text-muted">
          {crowd.hours.map((x, k) => (
            <span key={x.h} className={k === i ? "font-bold text-text" : k % 2 ? "opacity-0" : ""}>
              {x.label}
            </span>
          ))}
        </div>

        {busy.length > 0 && (
          <p className="mt-4 rounded-xl bg-bad/15 p-3 text-xs font-semibold text-bad">
            Aglomerat la {busy.map((z) => z.name).join(", ")}: peste 85% din capacitate. Trimite oameni în plus la culoare.
          </p>
        )}

        <ul className="mt-4 space-y-2.5 text-sm">
          {hour.zones.map((z) => (
            <li key={z.id}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate font-semibold">{z.name}</span>
                <span className="whitespace-nowrap text-xs tabular-nums text-muted">
                  <b className="text-text">{num(z.people)}</b> din {num(z.cap)}
                </span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${z.full >= 0.85 ? "bg-bad" : z.full >= 0.65 ? "bg-wait" : "bg-brand"}`}
                  style={{ width: `${Math.min(100, z.full * 100)}%` }}
                />
              </div>
            </li>
          ))}
          {moving > 0 && (
            <li className="flex items-baseline justify-between gap-2 pt-1 text-xs text-muted">
              <span>Pe drum între zone</span>
              <span className="tabular-nums">{num(moving)}</span>
            </li>
          )}
        </ul>
      </div>
      <CrowdMap
        zones={hour.zones.map((z) => ({ zone: { id: z.id, x: z.x, y: z.y, r: z.r, name: z.name }, visitors: z.people, minutes: z.people }))}
        className="aspect-[360/520] self-start"
      />
    </section>
  );
}
