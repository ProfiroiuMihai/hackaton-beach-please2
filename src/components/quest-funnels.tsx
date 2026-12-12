import type { QuestReach } from "@/lib/board";
import { num, pct } from "@/lib/triage";

// One funnel per challenge: how many saw it, opened it, filmed it, how many clips came in and
// how many of those the automatic check says are ready to post.
export function QuestFunnels({ list, showBrand }: { list: QuestReach[]; showBrand: boolean }) {
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      {list.map(({ quest: q, total: t }) => {
        const steps = [
          { label: "Au văzut", n: t.seen },
          { label: "Au deschis", n: t.opened, rate: t.opened / Math.max(1, t.seen) },
          { label: "Au filmat", n: t.people, rate: t.people / Math.max(1, t.opened) },
          { label: "Clipuri", n: t.clips },
          { label: "Gata de postat", n: t.lanes.post, rate: t.lanes.post / Math.max(1, t.clips), ok: true },
        ];
        const times = t.lanes.post / Math.max(1, q.clips_wanted);
        return (
          <div key={q.id} className="rounded-2xl bg-surface p-4">
            <div className="flex items-center gap-3">
              <span className="text-2xl">{q.emoji}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold">{q.title}</div>
                <div className="text-xs text-muted">
                  {showBrand && <span style={{ color: q.brand.color }}>{q.brand.name} · </span>}
                  cerute {q.clips_wanted}
                  {q.crew_min > 1 && ` · gașcă ${q.crew_min}+`}
                </div>
              </div>
              {t.clips > 0 && (
                <div className={`rounded-full px-2.5 py-1 text-xs font-bold ${times >= 1 ? "bg-ok/15 text-ok" : "bg-wait/15 text-wait"}`}>
                  {times >= 1 ? `${String(Math.round(times * 10) / 10).replace(".", ",")}× ce ați cerut` : `${pct(times)} din cerute`}
                </div>
              )}
            </div>
            {t.clips === 0 ? (
              <p className="mt-3 rounded-xl border border-dashed border-white/10 p-3 text-xs text-muted">Abia publicată: cifrele apar pe măsură ce lumea o vede în aplicație.</p>
            ) : (
              <div className="mt-3 grid grid-cols-5 gap-1.5">
                {steps.map((s) => (
                  <div key={s.label}>
                    <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                      <div className={`h-full rounded-full ${s.ok ? "bg-ok" : "bg-brand-2"}`} style={{ width: `${Math.max(3, (s.n / Math.max(1, t.seen)) * 100)}%` }} />
                    </div>
                    <div className={`font-display mt-1.5 text-xl font-black tabular-nums ${s.ok ? "text-ok" : ""}`}>{num(s.n)}</div>
                    <div className="text-[10px] leading-tight text-muted">
                      {s.label}
                      {s.rate != null && <span className="block font-semibold text-text/70">{pct(s.rate)}</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
