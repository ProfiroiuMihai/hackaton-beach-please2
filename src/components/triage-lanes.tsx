"use client";

import { AnimatePresence, motion } from "motion/react";
import { Loader2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LANE_ORDER, LANES, laneOf, type ClipRead, type KeyElement, type Lane } from "@/lib/triage";

export type LaneClip = {
  id: string;
  url: string;
  poster: string | null;
  frames: string[];
  questId: string;
  questTitle: string;
  questEmoji: string;
  participantName: string;
  isSeed: boolean;
  read: ClipRead | null;
};


// The real clips in the database, each read by Claude and sorted into a lane by the triage rules.
export function TriageLanes({
  clips,
  elements,
  aiOn,
  model,
}: {
  clips: LaneClip[];
  elements: Record<string, KeyElement[]>;
  aiOn: boolean;
  model: string;
}) {
  // Every clip is read by the AI on its own when it arrives; new ones show up here by themselves.
  const router = useRouter();
  const rows = clips;
  const [open, setOpen] = useState<string | null>(null);
  const unread = rows.filter((r) => !r.read);
  useEffect(() => {
    if (!unread.length || !aiOn) return;
    const id = window.setInterval(() => router.refresh(), 5000);
    return () => window.clearInterval(id);
  }, [unread.length, aiOn, router]);

  const placed = rows
    .filter((r) => r.read)
    .map((r) => ({ ...r, ...laneOf(r.read!, elements[r.questId] ?? []) }))
    .sort((a, b) => (b.read!.score ?? 0) - (a.read!.score ?? 0));
  const inLane = (l: Lane) => placed.filter((p) => p.lane === l);
  const current = open ? placed.find((p) => p.id === open) : null;

  return (
    <section className="rounded-3xl bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold">Clipuri reale, citite de Claude</h2>
          <p className="mt-1 max-w-2xl text-xs text-muted">
            {rows.length} clipuri din aplicație. Claude ({model.replace(/^anthropic\//, "")}) se uită la 3 cadre din fiecare și spune ce vede; aceleași reguli ca mai sus
            decid culoarul. Apasă pe un clip ca să vezi ce a înțeles.
          </p>
        </div>
      </div>

      {unread.length > 0 && (
        <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
          {unread.map((r) => (
            <div key={r.id} className="relative aspect-[9/16] w-20 shrink-0 overflow-hidden rounded-xl bg-surface-2">
              {r.poster && <img src={r.poster} alt="" className="h-full w-full object-cover opacity-60" />}
              <div className="absolute inset-0 grid place-items-center text-[10px] font-semibold">
                {aiOn ? <Loader2 size={16} className="animate-spin" /> : "necitit"}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {LANE_ORDER.map((l) => {
          const list = inLane(l);
          return (
            <div key={l} className="flex flex-col rounded-2xl bg-surface-2 p-3">
              <div className="flex items-center gap-2">
                <span className={`grid h-5 w-5 place-items-center rounded-full text-[11px] font-black text-black ${LANES[l].bg}`}>{LANES[l].icon}</span>
                <span className="text-sm font-semibold">{LANES[l].label}</span>
                <span className="ml-auto font-display text-xl tabular-nums">{list.length}</span>
              </div>
              <p className="mt-1 text-[11px] leading-snug text-muted">{LANES[l].hint}</p>
              <div className="mt-3 grid grid-cols-3 gap-1.5">
                <AnimatePresence>
                  {list.map((p) => (
                    <motion.button
                      layout
                      key={p.id}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      onClick={() => setOpen(p.id)}
                      title={p.why}
                      className="relative aspect-[9/16] overflow-hidden rounded-lg bg-surface-3 text-left outline-offset-2 hover:outline hover:outline-2 hover:outline-white/50"
                    >
                      {p.poster && <img src={p.poster} alt="" className="h-full w-full object-cover" />}
                      <span className="absolute left-1 top-1 text-sm drop-shadow">{p.questEmoji}</span>
                      {!p.isSeed && <span className="absolute right-1 top-1 rounded-full bg-brand px-1.5 text-[9px] font-bold text-black">LIVE</span>}
                      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent px-1.5 pb-1 pt-4 text-[10px] font-bold tabular-nums">
                        {p.read!.score}
                      </span>
                    </motion.button>
                  ))}
                </AnimatePresence>
              </div>
              {list.length === 0 && (
                <p className="mt-1 rounded-xl border border-dashed border-white/10 p-3 text-[11px] leading-snug text-muted">
                  {l === "post"
                    ? "Niciun clip de test nu are produsul sponsorului în cadru. Filmează unul în aplicație: apare aici singur, în câteva secunde."
                    : "Niciun clip aici."}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <AnimatePresence>
        {current && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(null)}
            className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4 backdrop-blur"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative grid max-h-[92dvh] w-full max-w-5xl gap-5 overflow-y-auto rounded-3xl bg-surface p-5 md:grid-cols-[260px_1fr]"
            >
              <button onClick={() => setOpen(null)} aria-label="Închide" className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-full bg-surface-2">
                <X size={16} />
              </button>
              <video src={current.url} poster={current.poster ?? undefined} autoPlay loop muted playsInline className="aspect-[9/16] w-full rounded-2xl bg-black object-cover md:sticky md:top-0 md:self-start" />
              <Inspector clip={current} lane={current.lane} why={current.why} elements={elements[current.questId] ?? []} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function Inspector({
  clip,
  lane,
  why,
  elements,
}: {
  clip: LaneClip;
  lane: Lane;
  why: string;
  elements: KeyElement[];
}) {
  const r = clip.read!;
  const L = LANES[lane];
  return (
    <div className="min-w-0 pr-8">
      <div className="text-xs uppercase tracking-widest text-muted">
        {clip.questEmoji} {clip.questTitle} · {clip.participantName}
      </div>
      <div className={`mt-2 inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-bold text-black ${L.bg}`}>
        {L.icon} {L.label}
      </div>
      <p className="mt-2 text-sm">{why}</p>

      <h3 className="mt-5 text-xs font-semibold uppercase tracking-widest text-muted">Ce vede AI-ul</h3>
      <p className="mt-1 text-lg font-semibold leading-snug">{r.scene}</p>
      <div className="mt-3 grid max-w-md grid-cols-3 gap-2">
        {clip.frames.slice(0, 3).map((f, i) => (
          <figure key={f}>
            <img src={f} alt="" className="aspect-[9/16] w-full rounded-xl object-cover" />
            <figcaption className="mt-1 text-[11px] leading-snug text-muted">
              <b className="text-text">Cadrul {i + 1}.</b> {r.frames[i]}
            </figcaption>
          </figure>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {r.tags.map((t) => (
          <span key={t} className="rounded-full bg-surface-2 px-2.5 py-1 text-[11px]">
            {t}
          </span>
        ))}
        <span className="rounded-full bg-surface-2 px-2.5 py-1 text-[11px]">{r.people} oameni</span>
      </div>

      <h3 className="mt-5 text-xs font-semibold uppercase tracking-widest text-muted">Ce caută brandul</h3>
      <ul className="mt-2 space-y-1.5">
        {r.elements.map((e) => {
          const spec = elements.find((x) => x.name === e.name);
          return (
            <li key={e.name} className={`flex gap-2.5 rounded-xl p-2.5 text-sm ${e.found ? "bg-ok/10" : spec?.required ? "bg-bad/15" : "bg-surface-2"}`}>
              <span className={`font-black ${e.found ? "text-ok" : spec?.required ? "text-bad" : "text-muted"}`}>{e.found ? "✓" : "✗"}</span>
              <div className="min-w-0 flex-1">
                <div className="font-semibold">
                  {e.name}
                  {spec?.brand && <span className="ml-1.5 rounded bg-white/10 px-1 py-px text-[9px] font-bold uppercase tracking-wide text-muted">brand</span>}
                  {spec && !spec.required && <span className="ml-1.5 text-[10px] font-normal text-muted">bonus</span>}
                </div>
                <div className="text-xs text-muted">{e.note}</div>
              </div>
              {e.frame && <span className="shrink-0 self-start rounded-full bg-black/40 px-2 py-0.5 text-[10px] text-muted">cadrul {e.frame}</span>}
            </li>
          );
        })}
      </ul>

      {r.risks.length > 0 && (
        <>
          <h3 className="mt-5 text-xs font-semibold uppercase tracking-widest text-muted">Riscuri</h3>
          <ul className="mt-2 space-y-1.5">
            {r.risks.map((k) => (
              <li key={k.label} className={`rounded-xl p-2.5 text-sm ${k.blocker ? "bg-bad/15 text-bad" : "bg-wait/10 text-wait"}`}>
                <b>{k.blocker ? "Blochează postarea" : "De verificat"}:</b> {k.label}
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_auto]">
        <div className="space-y-1.5">
          {(
            [
              ["Lumină", r.quality.light],
              ["Claritate", r.quality.sharpness],
              ["Încadrare", r.quality.framing],
            ] as const
          ).map(([k, v]) => (
            <div key={k} className="grid grid-cols-[72px_1fr_24px] items-center gap-2 text-xs">
              <span className="text-muted">{k}</span>
              <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                <div className="h-full rounded-full bg-brand" style={{ width: `${v * 10}%` }} />
              </div>
              <span className="text-right tabular-nums">{v}</span>
            </div>
          ))}
        </div>
        <div className="text-right">
          <div className="font-display text-4xl tabular-nums">{r.score}</div>
          <div className="text-[11px] text-muted">scor de postare</div>
        </div>
      </div>

      <div className="mt-5 grid gap-2 sm:grid-cols-2">
        <div className="rounded-xl bg-surface-2 p-3 text-sm">
          <div className="text-[11px] font-semibold uppercase tracking-widest text-muted">Primele 2 secunde</div>
          <div className="mt-1">{r.hook}</div>
        </div>
        <div className="rounded-xl bg-surface-2 p-3 text-sm">
          <div className="text-[11px] font-semibold uppercase tracking-widest text-muted">La ce e bun</div>
          <div className="mt-1">{r.use}</div>
        </div>
      </div>

    </div>
  );
}
