"use client";

import { AnimatePresence, motion } from "motion/react";
import { Check, Gift, Loader2, MapPin, Send, ShieldCheck, Sparkles, Users } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { draftMissionAction, publishMissionAction } from "@/app/actions";
import type { MissionDraft } from "@/lib/types";
import { plural, ink } from "@/lib/ui";
import { briefExample } from "@/lib/sponsors";

export function BriefStudio({ brands }: { brands: { id: string; name: string; color: string; slug?: string }[] }) {
  const [brandId, setBrandId] = useState(brands.find((b) => b.name !== "Beach, Please!")?.id ?? brands[0]?.id);
  const [brief, setBrief] = useState("");
  const [draft, setDraft] = useState<MissionDraft | null>(null);
  const [reach, setReach] = useState<{ eligible: number; all: number } | null>(null);
  const [published, setPublished] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [thinking, startThinking] = useTransition();
  const [publishing, startPublishing] = useTransition();
  const brand = brands.find((b) => b.id === brandId);
  const EXAMPLE = briefExample(brand?.slug, brand?.name);

  const generate = () =>
    startThinking(async () => {
      setError("");
      setPublished(null);
      try {
        const r = await draftMissionAction(brief || EXAMPLE, brandId!);
        if (!brief) setBrief(EXAMPLE);
        setDraft(r.draft);
        setReach(r.reach);
      } catch (e) {
        setError((e as Error).message);
      }
    });

  const publish = () =>
    startPublishing(async () => {
      if (!draft) return;
      const id = await publishMissionAction(draft, brandId!, brief);
      setPublished(id);
    });

  const edit = <K extends keyof MissionDraft>(k: K, v: MissionDraft[K]) => setDraft((d) => (d ? { ...d, [k]: v } : d));
  // Festival-scale projection (estimate): ~60k people a day, ~78% are 18+.
  const projected = draft ? Math.round((60000 * ((draft.target.min_age ?? 0) >= 18 ? 0.78 : 0.97)) / 100) * 100 : null;

  return (
    <div className="mt-6 grid gap-6 xl:grid-cols-2">
      <section className="rounded-3xl bg-surface p-5">
        <div className="flex flex-wrap gap-2">
          {brands.map((b) => (
            <button
              key={b.id}
              onClick={() => setBrandId(b.id)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold ${b.id === brandId ? "text-black" : "bg-surface-2 text-muted"}`}
              style={b.id === brandId ? { background: b.color, color: ink(b.color) } : undefined}
            >
              {b.name}
            </button>
          ))}
        </div>
        <textarea
          value={brief}
          onChange={(e) => setBrief(e.target.value)}
          placeholder={EXAMPLE}
          rows={7}
          className="mt-4 w-full resize-none rounded-2xl border border-line bg-bg p-4 text-[15px] leading-relaxed outline-none focus:border-brand"
        />
        <div className="mt-3 flex items-center justify-between gap-3">
          <span className="text-xs text-muted">Scrie în română, ca într-un mesaj.</span>
          <button
            onClick={generate}
            disabled={thinking}
            className="flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-black glow disabled:opacity-60"
          >
            {thinking ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
            {thinking ? "AI-ul scrie misiunea…" : "Fă misiunea"}
          </button>
        </div>
        {error && <div className="mt-3 text-sm text-bad">{error}</div>}
      </section>

      <section>
        <AnimatePresence mode="wait">
          {thinking && (
            <motion.div key="load" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3 rounded-3xl bg-surface p-5">
              {[60, 90, 75, 40].map((w, i) => (
                <div key={i} className="shimmer h-5 rounded-lg bg-surface-2" style={{ width: `${w}%` }} />
              ))}
            </motion.div>
          )}
          {!thinking && draft && (
            <motion.div key="draft" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              <div className="rounded-3xl bg-surface p-5">
                <div className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted">Cum o vede participantul</div>
                <div className="flex items-start gap-3">
                  <span className="text-4xl">{draft.emoji}</span>
                  <div className="flex-1">
                    <span className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase" style={{ background: brand?.color, color: ink(brand?.color) }}>
                      {brand?.name}
                    </span>
                    <input
                      value={draft.title}
                      onChange={(e) => edit("title", e.target.value)}
                      className="font-display mt-1 w-full bg-transparent text-2xl font-black outline-none"
                    />
                  </div>
                  <div className="text-right">
                    <input
                      type="number"
                      value={draft.points}
                      onChange={(e) => edit("points", Number(e.target.value))}
                      className="font-display w-16 bg-transparent text-right text-2xl font-black text-brand-2 outline-none"
                    />
                    <div className="text-[10px] text-muted">puncte</div>
                  </div>
                </div>
                <textarea
                  value={draft.description}
                  onChange={(e) => edit("description", e.target.value)}
                  rows={3}
                  className="mt-3 w-full resize-none bg-transparent text-[15px] leading-relaxed outline-none"
                />
                <div className="mt-2 grid gap-2 text-sm">
                  <div className="flex gap-2 rounded-xl bg-surface-2 p-3">
                    <ShieldCheck size={16} className="mt-0.5 shrink-0 text-ok" /> {draft.must_show}
                  </div>
                  <div className="flex gap-2 rounded-xl bg-surface-2 p-3">
                    <Gift size={16} className="mt-0.5 shrink-0 text-brand-2" /> {draft.reward}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 rounded-xl bg-surface-2 p-3">
                    <Users size={16} className="shrink-0 text-brand" />
                    <span className="mr-1">Câți în clip</span>
                    {[1, 2, 5, 10].map((n) => (
                      <button
                        key={n}
                        onClick={() => edit("crew_min", n)}
                        className={`rounded-full px-3 py-1 text-xs font-bold ${draft.crew_min === n ? "bg-brand text-black" : "bg-bg text-muted"}`}
                      >
                        {n === 1 ? "solo" : `${n}+`}
                      </button>
                    ))}
                    {draft.crew_min > 1 && (
                      <span className="w-full text-xs text-muted">
                        Misiune de gașcă: fiecare clip aduce minim {draft.crew_min} oameni în cadru, toți primesc punctele.
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-3xl bg-surface p-5">
                  <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-muted">
                    <Users size={14} /> Cui o trimitem
                  </div>
                  <div className="font-display text-3xl font-black">{draft.target.min_age}+</div>
                  <div className="mt-1 flex items-center gap-1 text-sm">
                    <MapPin size={13} className="text-brand" /> {draft.target.zone}
                  </div>
                  <p className="mt-2 text-sm text-muted">{draft.target.why}</p>
                  {reach && (
                    <div className="mt-3 border-t border-line pt-3 text-xs text-muted">
                      În demo: <b className="text-text">{reach.eligible}</b> din {reach.all} eligibili
                      {projected ? (
                        <>
                          {" "}· la festival (estimare): <b className="text-text">~{projected.toLocaleString("ro-RO")}</b> pe zi
                        </>
                      ) : null}
                    </div>
                  )}
                </div>
                <div className="rounded-3xl bg-surface p-5">
                  <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-muted">
                    <ShieldCheck size={14} /> Regula AI de verificare
                  </div>
                  <div className="text-sm">
                    <b>Tema:</b> {draft.verify_rules.theme}
                  </div>
                  {draft.verify_rules.brand && (
                    <div className="mt-1 text-sm">
                      <b>Brand:</b> {draft.verify_rules.brand}
                    </div>
                  )}
                  <div className="mt-1 text-sm">
                    <b>Evităm:</b> {(draft.verify_rules.avoid ?? []).join(", ")}
                  </div>
                  <div className="mt-3 border-t border-line pt-3 text-xs text-muted">
                    {plural(draft.clips_wanted, "clip", "clipuri")}
                    {draft.crew_min > 1 && <> · minim {(draft.clips_wanted * draft.crew_min).toLocaleString("ro-RO")} oameni în cadru</>} · termen {draft.deadline_hours}h · sunetul original iese automat
                  </div>
                </div>
              </div>

              {published ? (
                <div className="flex items-center justify-between rounded-3xl bg-ok/15 p-5 text-ok">
                  <div className="flex items-center gap-2 font-semibold">
                    <Check size={18} /> Misiunea e live în aplicație
                  </div>
                  <Link href={`/app/quests/${published}`} target="_blank" className="text-sm font-bold underline">
                    Vezi pe telefon
                  </Link>
                </div>
              ) : (
                <button
                  onClick={publish}
                  disabled={publishing}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white py-4 font-bold text-black disabled:opacity-60"
                >
                  {publishing ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />} Publică misiunea
                </button>
              )}
            </motion.div>
          )}
          {!thinking && !draft && (
            <motion.div key="empty" className="grid h-full min-h-64 place-items-center rounded-3xl border border-dashed border-line p-8 text-center text-sm text-muted">
              Misiunea apare aici, gata de editat și publicat.
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}
