"use client";

import { Play, Trophy } from "lucide-react";
import { useState } from "react";
import { pickBestAction } from "@/app/actions";

export type BestQuest = { id: string; title: string; emoji: string; prize: string; winners: number; picked: string[]; who: string };
export type BestCandidate = { id: string; questId: string; url: string; poster: string | null; name: string; people: number; score: number; quality: number; summary: string | null };

// The grand prize of a challenge goes to the best clip, picked by the sponsor. The AI only
// sorts the accepted clips by quality so the best ones are on top; a person decides.
export function BestPicks({ quests, clips }: { quests: BestQuest[]; clips: BestCandidate[] }) {
  if (!quests.length) return null;
  return (
    <section className="space-y-4">
      <div>
        <h2 className="font-display flex items-center gap-2 text-xl font-bold">
          <Trophy size={20} className="text-[#ffc94d]" /> Premiul pentru cel mai bun clip
        </h2>
        <p className="mt-1 max-w-3xl text-sm text-muted">
          La provocările astea premiul mare nu e pentru primul venit și nici pentru toată lumea: îl primește clipul pe care îl alegeți voi. Toți cei care fac
          provocarea primesc oricum punctele. Clipurile sunt ordonate după scorul de calitate dat de AI.
        </p>
      </div>
      {quests.map((q) => (
        <QuestPicks key={q.id} quest={q} clips={clips.filter((c) => c.questId === q.id)} />
      ))}
    </section>
  );
}

function QuestPicks({ quest, clips }: { quest: BestQuest; clips: BestCandidate[] }) {
  const [picked, setPicked] = useState(quest.picked);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  // Winners first, then the rest by quality.
  const sorted = [...clips].sort((a, b) => Number(picked.includes(b.id)) - Number(picked.includes(a.id)) || b.score - a.score).slice(0, 8);

  const pick = async (id: string, on: boolean) => {
    setBusy(id);
    setError(null);
    const r = await pickBestAction(id, on);
    setPicked(r.picked);
    if (r.error) setError(r.error);
    setBusy(null);
  };

  return (
    <div className="rounded-3xl bg-surface p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs uppercase tracking-widest text-muted">
            {quest.emoji} {quest.title}
          </div>
          <div className="mt-1 font-semibold">{quest.prize}</div>
        </div>
        <div className={`rounded-full px-3 py-1 text-sm font-bold ${picked.length >= quest.winners ? "bg-ok text-black" : "bg-surface-2"}`}>
          {picked.length} din {quest.winners} {quest.winners === 1 ? "câștigător ales" : "câștigători aleși"}
        </div>
      </div>
      {error && <div className="mt-3 rounded-xl bg-bad/15 px-3 py-2 text-sm text-bad">{error}</div>}
      {sorted.length === 0 ? (
        <p className="mt-4 text-sm text-muted">Încă niciun clip acceptat la provocarea asta.</p>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
          {sorted.map((c, i) => {
            const won = picked.includes(c.id);
            const rank = i - sorted.slice(0, i).filter((x) => picked.includes(x.id)).length; // by quality, winners left out
            return (
              <div key={c.id} className={`overflow-hidden rounded-2xl bg-surface-2 ${won ? "ring-2 ring-[#ffc94d]" : ""}`}>
                <button onClick={() => setPlaying(playing === c.id ? null : c.id)} className="relative block aspect-[9/16] w-full bg-black" aria-label="Pornește clipul">
                  {playing === c.id ? (
                    <video src={c.url} poster={c.poster ?? undefined} autoPlay loop muted playsInline className="h-full w-full object-cover" />
                  ) : (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element -- Storage URLs, as in the clip gallery */}
                      {c.poster && <img src={c.poster} alt="" className="h-full w-full object-cover" />}
                      <span className="absolute inset-0 grid place-items-center">
                        <span className="grid h-9 w-9 place-items-center rounded-full bg-black/50 backdrop-blur">
                          <Play size={16} className="ml-0.5" />
                        </span>
                      </span>
                    </>
                  )}
                  <span className="absolute left-2 top-2 rounded-full bg-white px-2 py-0.5 text-xs font-black tabular-nums text-black">{c.score}</span>
                  {!won && rank < 3 && <span className="absolute right-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-bold">Top {rank + 1}</span>}
                  {won && (
                    <span className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-[#ffc94d] px-2 py-0.5 text-[10px] font-black text-black">
                      <Trophy size={10} /> Câștigă
                    </span>
                  )}
                </button>
                <div className="space-y-1.5 p-2">
                  <div className="truncate text-xs font-bold">
                    {c.name}
                    {c.people > 1 && <span className="font-normal text-muted"> +{c.people - 1}</span>}
                  </div>
                  <div className="line-clamp-2 min-h-[2lh] text-[10px] leading-snug text-muted">{c.summary ?? `Calitate ${String(c.quality).replace(".", ",")}/10`}</div>
                  <button
                    disabled={busy === c.id}
                    onClick={() => pick(c.id, !won)}
                    className={`w-full rounded-full py-1.5 text-xs font-bold transition disabled:opacity-50 ${won ? "bg-surface text-white hover:bg-bad/30" : "bg-[#ffc94d] text-black hover:brightness-110"}`}
                  >
                    {won ? "Scoate" : "Alege"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
