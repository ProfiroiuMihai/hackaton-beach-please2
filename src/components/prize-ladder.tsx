import { Check, Lock, Ticket } from "lucide-react";
import Link from "next/link";
import { prizeState, sponsorOf, type Prize } from "@/lib/prizes";
import { RAFFLE } from "@/lib/sponsors";
import { ink } from "@/lib/ui";

// Where you are on the prize ladder, what's next and what the clips under review would unlock.
export function PrizeLadder({
  catalog,
  confirmed,
  provisional,
  tickets,
  guest,
}: {
  catalog: Prize[];
  confirmed: number;
  provisional: number;
  tickets: number;
  guest?: boolean;
}) {
  const st = prizeState(catalog, confirmed, provisional);
  return (
    <section id="premii" className="mt-7 scroll-mt-4">
      <div className="mb-3 flex items-end justify-between px-5">
        <h2 className="font-heavy text-sm">Bonus: premii pe puncte</h2>
        {!guest && st.unlocked.length > 0 && (
          <Link href="/app/me#premii" className="caps text-[10px] text-brand">
            {st.unlocked.length} deblocate
          </Link>
        )}
      </div>

      <div className="px-5">
        <div className="card rounded-3xl p-4">
          {guest ? (
            <div className="text-[13px]">
              <b>Primul premiu e la {st.next?.cost_points ?? 50} puncte</b>
              <span className="text-muted"> ({st.next?.emoji} {st.next?.title}). Un dare ușor îți aduce 30-60.</span>
            </div>
          ) : st.next ? (
            <>
              <div className="flex items-center gap-3">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/[0.06] text-2xl">{st.next.emoji}</span>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-semibold text-muted">Următorul premiu · {sponsorOf(st.next)}</div>
                  <div className="truncate font-extrabold">{st.next.title}</div>
                </div>
                <div className="text-right">
                  <div className="font-display text-2xl leading-none text-brand">{st.missing}</div>
                  <div className="text-[10px] text-muted">pct lipsă</div>
                </div>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-brand" style={{ width: `${Math.round(st.progress * 100)}%` }} />
              </div>
              {st.afterReview.length > 0 && (
                <div className="mt-2.5 text-[12px] text-muted">
                  Ai <b className="text-text">{provisional} pct</b> în verificare. Când trec, deblochezi {st.afterReview.map((p) => `${p.emoji} ${p.title}`).join(", ")}.
                </div>
              )}
            </>
          ) : (
            <div className="text-[13px] font-bold">Ai deblocat tot. Ești în topul festivalului 👑</div>
          )}
          <div className="mt-3 flex items-center gap-2 rounded-2xl bg-white/[0.04] px-3 py-2 text-[12px]">
            <Ticket size={14} style={{ color: RAFFLE.color }} />
            <span>
              {guest ? "Fiecare clip aprobat = un bilet" : <b>{tickets === 1 ? "1 bilet" : `${tickets} bilete`}</b>} la tombola de la {RAFFLE.at}:{" "}
              <b style={{ color: RAFFLE.color }}>{RAFFLE.prize}</b>
            </span>
          </div>
        </div>
      </div>

      <div className="no-scrollbar mt-3 flex gap-2.5 overflow-x-auto px-5">
        {catalog.map((p) => {
          const got = !guest && p.cost_points <= confirmed;
          const isNext = !guest && st.next?.id === p.id;
          return (
            <div key={p.id} className={`relative w-32 shrink-0 rounded-3xl p-3.5 ${got ? "bg-brand/10 ring-1 ring-brand/40" : isNext ? "card ring-1 ring-white/20" : "card"}`}>
              <div className="flex items-start justify-between">
                <span className={`text-3xl ${!got && !isNext && !guest ? "opacity-60" : ""}`}>{p.emoji}</span>
                {got ? <Check size={15} className="text-brand" /> : !isNext && !guest && <Lock size={13} className="text-muted" />}
              </div>
              <div className="mt-2 line-clamp-2 min-h-[2.4em] text-[13px] font-bold leading-tight">{p.title}</div>
              {p.brand && (
                <span className="caps mt-1.5 inline-block max-w-full truncate rounded-full px-1.5 py-0.5 text-[8px]" style={{ background: p.brand.color, color: ink(p.brand.color) }}>
                  {sponsorOf(p)}
                </span>
              )}
              <div className={`mt-1.5 text-[11px] font-bold ${got ? "text-brand" : "text-muted"}`}>{got ? "Deblocat" : `${p.cost_points} pct`}</div>
              {p.stock != null && <div className="text-[10px] text-muted">mai sunt {p.stock}</div>}
            </div>
          );
        })}
      </div>
    </section>
  );
}
