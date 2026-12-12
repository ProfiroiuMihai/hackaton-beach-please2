import { Check, ChevronRight, Clock, Flame, Gift, Plus, Trophy, Users, Vote } from "lucide-react";
import Link from "next/link";
import { AiPick } from "@/components/ai-pick";
import { LiveLeaderboard } from "@/components/live-leaderboard";
import { WarmCache } from "@/components/offline-provider";
import { QuestsNav } from "@/components/quests-nav";
import { HowItWorks } from "@/components/how-it-works";
import { PrizeLadder } from "@/components/prize-ladder";
import { getClips, getCrews, getFeed, getLeaderboard, getParticipantStats, getPrizeCatalog, getQuests, getVariants } from "@/lib/data";
import { prizeState } from "@/lib/prizes";
import { questCoverAny } from "@/lib/sponsors";
import { bestPrize, prizeRule } from "@/lib/festival";
import { getParticipant } from "@/lib/session";
import { compact, crewSize, plural, timeLeft, ink } from "@/lib/ui";

// Crew tiers the festival uses: solo, 2, 5, 10.
const SIZES = [
  { id: "toate", label: "Toate", test: () => true },
  { id: "voi", label: "Pentru voi", test: (n: number, crew: number) => n <= Math.max(1, crew) },
  { id: "solo", label: "Solo", test: (n: number) => n === 1 },
  { id: "duo", label: "Cu 2", test: (n: number) => n >= 2 && n < 5 },
  { id: "gasca", label: "Gașcă 5+", test: (n: number) => n >= 5 && n < 10 },
  { id: "trib", label: "Trib 10+", test: (n: number) => n >= 10 },
];

export default async function QuestsPage({ searchParams }: PageProps<"/app/quests">) {
  const sp = await searchParams;
  const me = await getParticipant();
  const [quests, catalog, variants, board, crews, stats, trending] = await Promise.all([
    getQuests({ liveOnly: true }),
    getPrizeCatalog(),
    getVariants(),
    getLeaderboard(8),
    getCrews(),
    me ? getParticipantStats(me.id) : Promise.resolve(null),
    getFeed({ sort: "top", limit: 8 }),
  ]);
  const crew = me?.crew_id ? crews.find((c) => c.id === me.crew_id) : undefined;
  const crewCount = crew?.members.length ?? 1;
  const myPoints = stats ? stats.confirmed + stats.provisional : 0;
  const prize = prizeState(catalog, stats?.confirmed ?? 0, stats?.provisional ?? 0);
  const tickets = (stats?.clips ?? []).filter((c) => c.status === "approved").length;
  // A rejected clip doesn't count as done: you can try again.
  const done = new Set((stats?.clips ?? []).filter((c) => c.status !== "rejected").map((c) => c.questId));
  const crewDone = crew ? new Set((await getClips({ crewId: crew.id })).filter((c) => c.status !== "rejected").map((c) => c.questId)) : new Set<string>();
  const sizeId = typeof sp.size === "string" ? sp.size : "toate";
  const size = SIZES.find((s) => s.id === sizeId) ?? SIZES[0];
  const isDone = (id: string) => done.has(id) || crewDone.has(id);
  // Ended ones last, then the ones you already did.
  const over = (q: (typeof quests)[number]) => timeLeft(q.deadline) === "încheiată";
  const shown = quests
    .filter((q) => size.test(q.crew_min, crewCount))
    .sort((a, b) => Number(over(a)) - Number(over(b)) || Number(isDone(a.id)) - Number(isDone(b.id)));
  // What a slightly bigger crew would unlock (shown under "Pentru voi").
  const nextTier = [2, 5, 10].find((n) => n > crewCount);
  const unlock = nextTier ? quests.filter((q) => q.crew_min > crewCount && q.crew_min <= nextTier) : [];
  const boardKind = sp.board === "oameni" ? "oameni" : "gasti";

  return (
    <div>
      <WarmCache urls={["/app/quests", "/app/me", "/app/quests/crew", ...quests.map((q) => `/app/quests/${q.id}`)]} />
      <header className="px-5 pb-4 pt-[max(env(safe-area-inset-top),1.5rem)]">
        <div className="flex items-end justify-between">
          <div>
            <div className="caps text-[10px] text-brand">Beach, Please! · ziua 2</div>
            <h1 className="font-display mt-1 text-5xl">Quests</h1>
          </div>
          {me ? (
            <Link href="/app/me#premii" className="card max-w-[11rem] rounded-2xl px-4 py-2 text-right">
              <div className="font-display text-2xl leading-none text-brand">{myPoints} pct</div>
              <div className="mt-1 truncate text-[10px] font-semibold text-muted">
                {prize.next ? `încă ${prize.missing} → ${prize.next.emoji} ${prize.next.title}` : "ai deblocat tot 👑"}
              </div>
            </Link>
          ) : (
            <Link href="/app/join?next=/app/quests" className="glow rounded-full bg-brand px-5 py-2.5 text-sm font-extrabold text-black">
              Intră în joc
            </Link>
          )}
        </div>
        <div className="mt-4">
          <QuestsNav />
        </div>
      </header>

      <section className="mb-3 px-5">
        <HowItWorks guest={!me} examples={catalog.filter((c) => c.brand && !c.brand.is_festival).slice(1, 4).map((c) => c.title)} />
      </section>

      {me && (
        <section className="space-y-3 px-5">
          {crew ? (
            <Link href="/app/quests/crew" className="card flex items-center gap-3 rounded-3xl p-3.5">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-2xl" style={{ background: `${crew.color}22` }}>
                {crew.emoji}
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate font-bold">{crew.name}</div>
                <div className="text-xs text-muted">
                  {plural(crew.members.length, "om", "oameni")} · locul {crew.rank} din {crews.length} · {crew.points} pct
                </div>
              </div>
              <div className="flex -space-x-2">
                {crew.members.slice(0, 4).map((m) => (
                  <span key={m.id} className="grid h-7 w-7 place-items-center rounded-full text-[11px] font-black text-black ring-2 ring-surface" style={{ background: m.color }}>
                    {m.name[0]}
                  </span>
                ))}
                <span className="grid h-7 w-7 place-items-center rounded-full bg-white/10 ring-2 ring-surface">
                  <Plus size={13} />
                </span>
              </div>
            </Link>
          ) : (
            <Link href="/app/quests/crew" className="flex items-center gap-3 rounded-3xl bg-brand-2/15 p-4 ring-1 ring-brand-2/40">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-2 text-black">
                <Users size={22} />
              </span>
              <div className="flex-1">
                <div className="font-bold">Vino cu gașca</div>
                <div className="text-xs text-text/75">Apropiați telefoanele și deblocați quest-urile mari. Punctele ajung la toți.</div>
              </div>
              <ChevronRight size={18} className="text-brand-2" />
            </Link>
          )}
          <AiPick size={crewCount} />
        </section>
      )}

      <PrizeLadder catalog={catalog} confirmed={stats?.confirmed ?? 0} provisional={stats?.provisional ?? 0} tickets={tickets} guest={!me} />

      {trending.length > 0 && (
        <section className="mt-7">
          <div className="mb-3 flex items-end justify-between px-5">
            <h2 className="font-heavy text-sm">Acum în feed 🔥</h2>
            <Link href="/app/quests/feed" className="caps text-[10px] text-brand">
              Deschide feed
            </Link>
          </div>
          <div className="no-scrollbar flex gap-2.5 overflow-x-auto px-5">
            {trending.map((c) => (
              <Link key={c.id} href={`/app/quests/feed?clip=${c.id}`} className="relative aspect-[9/16] w-[104px] shrink-0 overflow-hidden rounded-2xl bg-surface-2">
                {c.poster && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.poster} alt="" className="h-full w-full object-cover" />
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 p-2">
                  <div className="flex items-center gap-1 text-xs font-extrabold">
                    <Flame size={12} className="text-[#ff7a00]" /> {c.fires}
                  </div>
                  <div className="truncate text-[10px] text-white/75">
                    {c.questEmoji} {c.questTitle}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mt-7 px-5">
        <h2 className="font-heavy mb-3 text-sm">Misiuni live</h2>
        <div className="no-scrollbar -mx-5 mb-4 flex gap-2 overflow-x-auto px-5">
          {SIZES.filter((s) => s.id !== "voi" || crewCount > 1).map((s) => (
            <Link
              key={s.id}
              href={s.id === "toate" ? "/app/quests" : `/app/quests?size=${s.id}`}
              scroll={false}
              className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-bold ${s.id === size.id ? "bg-white text-black" : "bg-white/[0.06] text-white/75"}`}
            >
              {s.id === "voi" ? `Pentru voi · ${crewCount}` : s.label}
            </Link>
          ))}
        </div>
        <div className="space-y-3">
          {shown.map((q) => {
            const cover = questCoverAny(q);
            const sz = crewSize(q.crew_min);
            const fits = me ? q.crew_min <= crewCount : false;
            const did = isDone(q.id);
            const left = timeLeft(q.deadline);
            const best = bestPrize(q);
            const ended = left === "încheiată";
            return (
              <Link
                key={q.id}
                href={`/app/quests/${q.id}`}
                className={`relative block h-52 overflow-hidden rounded-[28px] bg-surface-2 active:scale-[0.99] ${ended ? "opacity-55" : ""}`}
              >
                {cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={cover} alt="" className="absolute inset-0 h-full w-full object-cover" />
                ) : (
                  <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-[#1b1b1b] to-[#0a0a0a] text-7xl opacity-80">{q.emoji}</div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-black/10" />
                <div className="absolute left-3 right-3 top-3 flex items-center gap-1.5">
                  <span className="caps rounded-full px-2 py-1 text-[9px]" style={{ background: q.brand.color, color: ink(q.brand.color) }}>
                    {q.brand.is_festival ? "Festival" : q.brand.name}
                  </span>
                  <span className="caps flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-[9px] backdrop-blur" style={{ color: sz.tone }}>
                    <Users size={10} /> {sz.label} {sz.short}
                  </span>
                  {did ? (
                    <span className="caps ml-auto flex items-center gap-1 rounded-full bg-white px-2 py-1 text-[9px] text-black">
                      <Check size={10} strokeWidth={3} /> Făcut
                    </span>
                  ) : fits && q.crew_min > 1 ? (
                    <span className="caps ml-auto rounded-full bg-brand px-2 py-1 text-[9px] text-black">Pentru voi</span>
                  ) : null}
                </div>
                <div className="absolute inset-x-4 bottom-3.5">
                  {best && !ended && (
                    <div className="caps mb-1 flex items-center gap-1 truncate text-[10px] text-[#ffc94d]">
                      <Trophy size={11} /> {best.picked.length ? `${best.who} a ales câștigătorul` : `${best.who} alege cel mai bun clip`}
                    </div>
                  )}
                  <div className="font-display text-[32px] leading-[0.95]">{q.title}</div>
                  {q.reward && (
                    <div className="mt-1.5 flex items-center gap-1.5 text-[12px] font-bold text-white">
                      <Gift size={13} className="shrink-0 text-brand" /> <span className="truncate">{q.reward}</span>
                    </div>
                  )}
                  <div className="mt-2 flex items-center gap-3 text-[12px] font-semibold text-white/85">
                    <span className="font-display text-xl leading-none text-brand">+{q.points}</span>
                    {q.people > 0 ? (
                      <>
                        <span className="flex items-center gap-1">
                          <Flame size={12} className="text-[#ff7a00]" /> {compact(q.fires)}
                        </span>
                        <span>
                          {q.people} {q.people === 1 ? "a făcut-o" : "au făcut-o"}
                        </span>
                      </>
                    ) : null}
                    {(() => {
                      const prize = prizeRule(q, q.people);
                      if (!prize || ended || (!prize.limited && q.people > 0)) return null;
                      return (
                        <span className={`rounded-full px-2 py-0.5 text-[11px] ${prize.limited ? "bg-[#ffc94d]/20 text-[#ffc94d]" : "bg-brand/15 text-brand"}`}>{prize.short}</span>
                      );
                    })()}
                    {left && (
                      <span className="ml-auto flex items-center gap-1 text-white/70">
                        <Clock size={11} /> {left}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
          {shown.length === 0 && <div className="card rounded-3xl p-6 text-center text-sm text-muted">Nicio misiune de mărimea asta acum.</div>}
          {size.id === "voi" && nextTier && unlock.length > 0 && (
            <Link href="/app/quests/crew" className="flex items-center gap-3 rounded-3xl border border-dashed border-brand/40 p-4">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand/15 text-brand">
                <Plus size={20} />
              </div>
              <div className="flex-1 text-[13px]">
                <div className="font-extrabold">
                  Încă {nextTier - crewCount} în gașcă și deblocați {unlock.length === 1 ? "o misiune" : `${unlock.length} misiuni`}
                </div>
                <div className="text-muted">
                  {unlock.map((q) => q.title).join(", ")} · până la +{Math.max(...unlock.map((q) => q.points))} pct de fiecare
                </div>
              </div>
              <ChevronRight size={18} className="text-brand" />
            </Link>
          )}
        </div>
      </section>

      {variants.length > 0 && (
        <section className="mt-6 px-5">
          <Link href="/app/vote" className="flex items-center gap-4 rounded-3xl bg-brand-2 p-4 text-black">
            <Vote size={26} />
            <div className="flex-1">
              <div className="font-extrabold">Alege promo-ul de mâine</div>
              <div className="text-xs opacity-75">AI-ul a montat {variants.length} variante din clipurile voastre</div>
            </div>
            <ChevronRight size={18} />
          </Link>
        </section>
      )}

      <section className="mt-7 px-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-heavy text-sm">Clasament live</h2>
          <div className="flex gap-1 rounded-full bg-white/[0.06] p-1 text-[11px] font-bold">
            <Link scroll={false} href="/app/quests" className={`rounded-full px-3 py-1 ${boardKind === "gasti" ? "bg-white text-black" : "text-white/70"}`}>
              Gășci
            </Link>
            <Link scroll={false} href="/app/quests?board=oameni" className={`rounded-full px-3 py-1 ${boardKind === "oameni" ? "bg-white text-black" : "text-white/70"}`}>
              Oameni
            </Link>
          </div>
        </div>
        {boardKind === "oameni" ? (
          <LiveLeaderboard initial={board} meId={me?.id} />
        ) : (
          <ol className="card rounded-3xl p-2">
            {crews.slice(0, 6).map((c, i) => (
              <li key={c.id} className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 ${c.id === crew?.id ? "bg-brand/10 ring-1 ring-brand/40" : ""}`}>
                <span className="w-6 text-center text-sm font-bold text-muted">{["🥇", "🥈", "🥉"][i] ?? i + 1}</span>
                <span className="grid h-9 w-9 place-items-center rounded-xl text-lg" style={{ background: `${c.color}22` }}>
                  {c.emoji}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">
                    {c.name}
                    {c.id === crew?.id && <span className="ml-1 text-xs text-brand">(voi)</span>}
                  </span>
                  <span className="text-[11px] text-muted">{c.members.length} oameni</span>
                </span>
                <span className="font-display text-lg">{c.points}</span>
              </li>
            ))}
            {crews.length === 0 && <li className="p-4 text-center text-sm text-muted">Încă nicio gașcă.</li>}
          </ol>
        )}
      </section>

    </div>
  );
}
