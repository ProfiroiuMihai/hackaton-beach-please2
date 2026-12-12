"use client";

import { AnimatePresence, motion } from "motion/react";
import { Check, Film, Music2, Sparkles, X } from "lucide-react";
import { useMemo, useState } from "react";
import { overrideAction } from "@/app/actions";
import {
  CAMERA_SHARE,
  CAMERAS,
  FIT_SHARE,
  FITS,
  OUTCOME_ORDER,
  OUTCOMES,
  QUALITY_MEANS,
  QUALITY_SHARE,
  VIDEO_QUALITIES,
  type Camera,
  type ClipFacts,
  type Fit,
  type VideoQuality,
} from "@/lib/clip-facts";
import { num, type Lane } from "@/lib/triage";

export type GalleryClip = {
  id: string;
  url: string;
  poster: string | null;
  frames: string[];
  questId: string;
  questTitle: string;
  questEmoji: string;
  participantName: string;
  people: number;
  duration: number | null;
  isSeed: boolean;
  facts: ClipFacts;
};

export type GalleryQuest = { id: string; title: string; emoji: string; lanes: Record<Lane, number>; sponsor: string };

type Filters = { sponsor: string; quest: string; lane: Lane | "all"; video: VideoQuality | "all"; camera: Camera | "all"; fit: Fit | "all" };

// Every clip of the brand, already checked by the AI. The counts are for the whole festival;
// the grid shows the latest few real clips that match. The organizer sees every sponsor's clips
// and can narrow them down by sponsor (`bySponsor`).
export function ClipGallery({
  clips,
  quests,
  model,
  show = 12,
  bySponsor = false,
}: {
  clips: GalleryClip[];
  quests: GalleryQuest[];
  model: string;
  show?: number;
  bySponsor?: boolean;
}) {
  const [rows, setRows] = useState(clips);
  const [f, setF] = useState<Filters>({ sponsor: "all", quest: "all", lane: "all", video: "all", camera: "all", fit: "all" });
  const [open, setOpen] = useState<string | null>(null);
  const set = (p: Partial<Filters>) => setF((x) => ({ ...x, ...p }));
  const sponsors = [...new Set(quests.map((q) => q.sponsor))];
  const sponsorOf = useMemo(() => new Map(quests.map((q) => [q.id, q.sponsor])), [quests]);
  const listed = f.sponsor === "all" ? quests : quests.filter((q) => q.sponsor === f.sponsor);

  // How many clips in the festival match a choice of filters.
  const est = (sel: Filters) => {
    const qs = quests.filter((q) => (sel.sponsor === "all" || q.sponsor === sel.sponsor) && (sel.quest === "all" || q.id === sel.quest));
    const lanes = sel.lane === "all" ? OUTCOME_ORDER : [sel.lane];
    let n = 0;
    for (const q of qs) for (const l of lanes) n += q.lanes[l] * (sel.fit === "all" ? 1 : FIT_SHARE[l][sel.fit]);
    return Math.round(n * (sel.video === "all" ? 1 : QUALITY_SHARE[sel.video]) * (sel.camera === "all" ? 1 : CAMERA_SHARE[sel.camera]));
  };

  const matching = useMemo(
    () =>
      rows.filter(
        (r) =>
          (f.sponsor === "all" || sponsorOf.get(r.questId) === f.sponsor) &&
          (f.quest === "all" || r.questId === f.quest) &&
          (f.lane === "all" || r.facts.lane === f.lane) &&
          (f.video === "all" || r.facts.video.quality === f.video) &&
          (f.camera === "all" || r.facts.video.camera === f.camera) &&
          (f.fit === "all" || r.facts.fits.includes(f.fit)),
      ),
    [rows, f, sponsorOf],
  );
  const shown = matching.slice(0, show);
  const total = est(f);
  const current = open ? rows.find((r) => r.id === open) : null;

  const decide = async (id: string, approve: boolean) => {
    setRows((rs) =>
      rs.map((r) =>
        r.id === id ? { ...r, facts: { ...r.facts, lane: approve ? "post" : "drop", why: approve ? "Aprobat de tine pentru postare." : "Scos de tine." } } : r,
      ),
    );
    await overrideAction(id, approve);
  };

  return (
    <div className="space-y-5">
      <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {OUTCOME_ORDER.map((l) => {
          const o = OUTCOMES[l];
          const on = f.lane === l;
          return (
            <button
              key={l}
              onClick={() => set({ lane: on ? "all" : l })}
              className={`rounded-3xl p-4 text-left transition ${on ? "bg-white text-black" : "bg-surface hover:bg-surface-2"}`}
            >
              <div className="flex items-center gap-2">
                <span className={`h-3 w-3 rounded-full ${o.bg}`} />
                <span className="font-semibold">{o.label}</span>
                <span className={`ml-auto text-[11px] ${on ? "text-black/60" : "text-muted"}`}>{o.range}</span>
              </div>
              <div className="font-display mt-2 text-3xl font-black tabular-nums">{num(est({ ...f, lane: l }))}</div>
              <p className={`mt-1 text-xs leading-snug ${on ? "text-black/70" : "text-muted"}`}>{o.means}</p>
            </button>
          );
        })}
      </section>

      <section className="space-y-2 rounded-3xl bg-surface p-4">
        {bySponsor && sponsors.length > 1 && (
          <ChipRow label="Sponsor">
            <Chip on={f.sponsor === "all"} onClick={() => set({ sponsor: "all", quest: "all" })} n={est({ ...f, sponsor: "all", quest: "all" })}>
              Toți
            </Chip>
            {sponsors.map((sp) => (
              <Chip key={sp} on={f.sponsor === sp} onClick={() => set({ sponsor: sp, quest: "all" })} n={est({ ...f, sponsor: sp, quest: "all" })}>
                {sp}
              </Chip>
            ))}
          </ChipRow>
        )}
        <ChipRow label="Provocare">
          <Chip on={f.quest === "all"} onClick={() => set({ quest: "all" })} n={est({ ...f, quest: "all" })}>
            Toate
          </Chip>
          {listed.map((q) => (
            <Chip key={q.id} on={f.quest === q.id} onClick={() => set({ quest: q.id })} n={est({ ...f, quest: q.id })}>
              {q.emoji} {q.title}
            </Chip>
          ))}
        </ChipRow>
        <ChipRow label="Calitate video">
          <Chip on={f.video === "all"} onClick={() => set({ video: "all" })}>
            Oricare
          </Chip>
          {VIDEO_QUALITIES.map((v) => (
            <Chip key={v} on={f.video === v} onClick={() => set({ video: v })} n={est({ ...f, video: v })} title={QUALITY_MEANS[v]}>
              {v}
            </Chip>
          ))}
          <span className="self-center text-[11px] text-muted">{f.video === "all" ? "claritate, mișcare și cât de curată e imaginea" : QUALITY_MEANS[f.video]}</span>
        </ChipRow>
        <ChipRow label="Cameră">
          <Chip on={f.camera === "all"} onClick={() => set({ camera: "all" })}>
            Oricare
          </Chip>
          {CAMERAS.map((c) => (
            <Chip key={c} on={f.camera === c} onClick={() => set({ camera: c })} n={est({ ...f, camera: c })}>
              {c}
            </Chip>
          ))}
        </ChipRow>
        <ChipRow label="Merge pe">
          <Chip on={f.fit === "all"} onClick={() => set({ fit: "all" })}>
            Oriunde
          </Chip>
          {FITS.map((x) => (
            <Chip key={x} on={f.fit === x} onClick={() => set({ fit: x })} n={est({ ...f, fit: x })}>
              {x}
            </Chip>
          ))}
        </ChipRow>
      </section>

      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-xl font-bold">
          {num(total)} {total === 1 ? "clip" : "clipuri"} <span className="text-sm font-normal text-muted">· toate verificate automat</span>
        </h2>
        <span className="text-xs text-muted">{shown.length ? `Arătăm ultimele ${shown.length}` : "Niciun clip recent cu filtrele astea"}</span>
      </div>

      <motion.div layout className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
        <AnimatePresence>
          {shown.map((r) => (
            <motion.button
              layout
              key={r.id}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(r.id)}
              className="group relative aspect-[9/16] overflow-hidden rounded-2xl bg-surface-2 text-left outline-offset-2 hover:outline hover:outline-2 hover:outline-white/50"
            >
              {r.poster && <img src={r.poster} alt="" className="h-full w-full object-cover" />}
              <div className="absolute left-2 top-2 flex items-center gap-1">
                <span className={`rounded-full px-2 py-0.5 text-xs font-black tabular-nums text-black ${OUTCOMES[r.facts.lane].bg}`}>{r.facts.score}</span>
                {!r.isSeed && <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-black">LIVE</span>}
              </div>
              <span className="absolute right-2 top-2 text-lg drop-shadow">{r.questEmoji}</span>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/70 to-transparent p-2.5 pt-12">
                <div className="flex items-center gap-1 text-[11px] font-bold">
                  <Film size={11} className="shrink-0" /> Calitate {r.facts.video.quality.toLowerCase()}
                </div>
                <div className="text-[10px] text-white/70">
                  {r.facts.video.short}
                  {r.duration ? ` · ${Math.round(r.duration)} s` : ""}
                </div>
                <div className="mt-1 line-clamp-1 text-[10px] text-white/80">{r.questTitle}</div>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {r.facts.fits.length ? (
                    r.facts.fits.slice(0, 3).map((x) => (
                      <span key={x} className="rounded-full bg-white/15 px-1.5 py-px text-[9px] font-semibold backdrop-blur">
                        {x}
                      </span>
                    ))
                  ) : (
                    <span className="rounded-full bg-bad/30 px-1.5 py-px text-[9px] font-semibold">Nu se postează</span>
                  )}
                </div>
              </div>
            </motion.button>
          ))}
        </AnimatePresence>
      </motion.div>

      <AnimatePresence>
        {current && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(null)}
            className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/80 p-4 backdrop-blur"
          >
            <div onClick={(e) => e.stopPropagation()} className="relative grid w-full max-w-4xl gap-5 rounded-3xl bg-surface p-5 md:grid-cols-[260px_1fr]">
              <button onClick={() => setOpen(null)} aria-label="Închide" className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-full bg-surface-2">
                <X size={16} />
              </button>
              <video src={current.url} poster={current.poster ?? undefined} autoPlay loop muted playsInline className="aspect-[9/16] w-full rounded-2xl bg-black object-cover" />
              <Detail clip={current} model={model} onDecide={decide} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Detail({ clip, model, onDecide }: { clip: GalleryClip; model: string; onDecide: (id: string, approve: boolean) => void }) {
  const x = clip.facts;
  const o = OUTCOMES[x.lane];
  const checks = [
    ["Brandul în cadru", x.checks.brand],
    ["Tema provocării", x.checks.theme],
    ["Calitate", x.checks.quality],
    ["Siguranță", x.checks.safety],
  ] as const;
  return (
    <div className="flex min-w-0 flex-col pr-8">
      <div className="text-xs uppercase tracking-widest text-muted">
        {clip.questEmoji} {clip.questTitle}
      </div>
      <div className="font-display text-2xl font-black">{clip.participantName}</div>

      <div className="mt-4 flex items-center gap-4">
        <div className={`grid h-16 w-16 shrink-0 place-items-center rounded-full ${o.bg}`}>
          <span className="font-display text-2xl font-black text-black">{x.score}</span>
        </div>
        <div>
          <div className={`font-semibold ${o.tone}`}>{o.label}</div>
          <p className="text-sm text-muted">{x.why}</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
        <Fact label="Video" value={x.video.quality} sub={QUALITY_MEANS[x.video.quality]} />
        <Fact label="Durată" value={clip.duration ? `${Math.round(clip.duration)} s` : "—"} sub="vertical 9:16" />
        <Fact label="Oameni în clip" value={String(clip.people)} sub={clip.people > 1 ? "toți primesc punctele" : "singur"} />
        <Fact label="Calitate" value={`${String(x.quality.overall).replace(".", ",")}/10`} sub={`lumină ${x.quality.light} · claritate ${x.quality.sharpness} · cadru ${x.quality.framing}`} />
      </div>

      <h3 className="mt-5 text-xs font-semibold uppercase tracking-widest text-muted">Cum e filmat</h3>
      <div className="mt-2 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
        {x.video.lines.map((l) => (
          <Fact key={l.label} label={l.label} value={l.value} sub={l.means} />
        ))}
      </div>

      <h3 className="mt-5 text-xs font-semibold uppercase tracking-widest text-muted">Ce a verificat AI-ul</h3>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {checks.map(([label, c]) => (
          <div key={label} className={`rounded-xl p-2.5 text-xs ${c.ok ? "bg-ok/10" : "bg-bad/15"}`}>
            <div className={`font-bold ${c.ok ? "text-ok" : "text-bad"}`}>
              {c.ok ? "✓" : "✗"} {label}
            </div>
            <div className="mt-0.5 text-muted">{c.note}</div>
          </div>
        ))}
      </div>

      <h3 className="mt-5 text-xs font-semibold uppercase tracking-widest text-muted">Unde merge</h3>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {FITS.map((p) => {
          const yes = x.fits.includes(p);
          return (
            <span key={p} className={`rounded-full px-2.5 py-1 text-xs ${yes ? "bg-ok/15 font-semibold text-ok" : "bg-surface-2 text-muted line-through"}`}>
              {p}
            </span>
          );
        })}
      </div>

      {x.scene && <p className="mt-4 text-sm">{x.scene}</p>}
      {clip.frames.length > 0 && (
        <div className="mt-3 grid max-w-xs grid-cols-3 gap-1.5">
          {clip.frames.slice(0, 3).map((fr) => (
            <img key={fr} src={fr} alt="" className="aspect-[9/16] w-full rounded-lg object-cover" />
          ))}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <Sparkles size={12} className="text-brand" /> Verificat automat la încărcare de {model}, în {String(x.checkedIn).replace(".", ",")} s
        </span>
        <span className="flex items-center gap-1.5">
          <Music2 size={12} /> Sunetul original e înlocuit în orice montaj
        </span>
      </div>

      <div className="mt-auto flex flex-wrap items-center gap-2 pt-5">
        <span className="text-xs text-muted">Doar dacă vrei să schimbi ceva:</span>
        <button onClick={() => onDecide(clip.id, true)} className="flex items-center gap-1.5 rounded-full bg-ok/20 px-4 py-2 text-sm font-semibold text-ok">
          <Check size={14} /> Aprobă pentru postare
        </button>
        <button onClick={() => onDecide(clip.id, false)} className="flex items-center gap-1.5 rounded-full bg-bad/20 px-4 py-2 text-sm font-semibold text-bad">
          <X size={14} /> Scoate
        </button>
      </div>
    </div>
  );
}

function Fact({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-xl bg-surface-2 p-2.5">
      <div className="text-[10px] uppercase tracking-wider text-muted">{label}</div>
      <div className="font-semibold leading-tight">{value}</div>
      <div className="mt-0.5 text-[10px] leading-snug text-muted">{sub}</div>
    </div>
  );
}

function ChipRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="w-20 shrink-0 text-xs font-semibold text-muted">{label}</span>
      {children}
    </div>
  );
}

function Chip({ on, onClick, n, title, children }: { on: boolean; onClick: () => void; n?: number; title?: string; children: React.ReactNode }) {
  return (
    <button onClick={onClick} title={title} className={`rounded-full px-3 py-1.5 text-xs ${on ? "bg-white font-semibold text-black" : "bg-surface-2 text-muted hover:text-text"}`}>
      {children}
      {n != null && <span className="ml-1.5 tabular-nums opacity-60">{num(n)}</span>}
    </button>
  );
}
