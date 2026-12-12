import { ArrowLeft, Clock, Flame, Gift, MapPin, ShieldCheck, Star, Ticket, Trophy, Users } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Capture } from "@/components/capture";
import { QuestTips } from "@/components/quest-tips";
import { getClips, getFriends, getMyCrew, getParticipantStats, getPrizeCatalog, getQuest, getQuestTotals } from "@/lib/data";
import { prizeState } from "@/lib/prizes";
import { RAFFLE } from "@/lib/sponsors";
import { getParticipant } from "@/lib/session";
import { compact, crewSize, leftParts, plural, ink } from "@/lib/ui";
import { questCoverAny } from "@/lib/sponsors";
import { bestPrize, darePrize, prizeRule } from "@/lib/festival";

export default async function QuestPage({ params }: PageProps<"/app/quests/[id]">) {
  const { id } = await params;
  const me = await getParticipant();
  const quest = await getQuest(id);
  if (!quest) notFound();
  const [clips, crew, friends, catalog, stats] = await Promise.all([
    getClips({ questId: id, feed: true, limit: 30 }),
    me ? getMyCrew(me.crew_id) : null,
    me ? getFriends(me.id) : [],
    getPrizeCatalog(),
    me ? getParticipantStats(me.id) : null,
  ]);
  // What these points move you to on the prize ladder (counting clips still under review).
  const now = (stats?.confirmed ?? 0) + (stats?.provisional ?? 0);
  const after = prizeState(catalog, now + quest.points);
  const before = prizeState(catalog, now);
  const unlocksNow = after.unlocked.filter((p) => !before.unlocked.some((b) => b.id === p.id)).at(-1);
  const ladderLine = unlocksNow
    ? `te duce la ${unlocksNow.emoji} ${unlocksNow.title}`
    : after.next
      ? `după ea îți mai trebuie ${after.missing} pct pentru ${after.next.emoji} ${after.next.title}`
      : "ești în topul premiilor";
  const sponsorName = quest.brand.is_festival ? "festivalului" : quest.brand.name;
  const cover = questCoverAny(quest);
  const size = crewSize(quest.crew_min);
  // The sponsor's picks first, then the most 🔥.
  const top = [...clips].sort((a, b) => Number(Boolean(b.wonBy)) - Number(Boolean(a.wonBy)) || b.fires - a.fires).slice(0, 8);
  const doers = new Set(clips.flatMap((c) => c.people));
  // Everyone who did it, not just the clips loaded here: the same numbers as the quest card.
  const totals = await getQuestTotals(quest.id);
  const fires = totals.fires;
  const prize = prizeRule(quest, totals.people);
  const best = bestPrize(quest);
  const dp = darePrize(quest);
  const friendDoers = friends.filter((f) => doers.has(f.id));
  const done = me ? clips.some((c) => c.people.includes(me.id)) : false;
  const left = leftParts(quest.deadline);
  const brandLabel = quest.brand.is_festival ? "Beach, Please!" : quest.brand.name;

  return (
    <div className="relative">
      <div className="relative h-[340px] overflow-hidden">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} alt="" className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <div className="sunset absolute inset-0 grid place-items-center text-[120px]">{quest.emoji}</div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/40 to-black/30" />
        <Link href="/app/quests" aria-label="Înapoi la quests" className="glass absolute left-4 top-[max(env(safe-area-inset-top),1rem)] grid h-10 w-10 place-items-center rounded-full">
          <ArrowLeft size={18} />
        </Link>
        <div className="absolute inset-x-5 bottom-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="caps rounded-full px-2 py-1 text-[9px]" style={{ background: quest.brand.color, color: ink(quest.brand.color) }}>
              {brandLabel}
            </span>
            <span className="caps flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-[9px] backdrop-blur" style={{ color: size.tone }}>
              <Users size={11} /> {size.label} · {size.short}
            </span>
            {done && <span className="caps rounded-full bg-white px-2 py-1 text-[9px] text-black">Făcut ✓</span>}
          </div>
          <h1 className="font-display mt-2 text-[44px] leading-[0.9]">{quest.title}</h1>
        </div>
      </div>

      <div className="px-5">
        <section className="mb-4 overflow-hidden rounded-3xl ring-1 ring-brand/30">
          <div className="caps bg-brand/15 px-4 py-2 text-[10px] text-brand">Ce câștigi</div>
          <div className="space-y-2.5 p-4 text-[13px]">
            {quest.reward && (
              <div className="flex gap-3">
                {dp && dp.kind !== "best" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={dp.photo} alt="" className="h-16 w-16 shrink-0 rounded-2xl object-cover" />
                ) : (
                  <Gift size={18} className="mt-0.5 shrink-0 text-brand" />
                )}
                <div>
                  <div className="font-display text-[26px] leading-[0.95]">{dp?.title ?? quest.reward}</div>
                  {prize && <div className={prize.limited ? "text-[#ffc94d]" : "text-muted"}>{prize.line}</div>}
                  <div className="text-muted">
                    Primești un cod în profil după verificare. Îl arăți la standul {sponsorName}.
                  </div>
                </div>
              </div>
            )}
            {best && (
              <div className="flex gap-3">
                <Trophy size={18} className="mt-0.5 shrink-0 text-[#ffc94d]" />
                <div>
                  <div className="caps text-[10px] text-[#ffc94d]">
                    Marele premiu · {best.winners === 1 ? "cel mai bun clip" : `cele mai bune ${best.winners} clipuri`}
                  </div>
                  <div className="font-display text-[24px] leading-[0.95]">{best.prize}</div>
                  <div className="text-[#ffc94d]">
                    {best.line}
                    {prize ? "" : " Punctele le primești oricum."}
                  </div>
                </div>
              </div>
            )}
            <div className="flex gap-3">
              <Star size={18} className="mt-0.5 shrink-0 text-[#ffc94d]" />
              <div>
                <b>+{quest.points} puncte{quest.crew_min > 1 ? " pentru fiecare din clip" : ""}</b>
                <span className="text-muted"> · {me ? ladderLine : "punctele deblochează premii de la toți sponsorii"}</span>
              </div>
            </div>
            <div className="flex gap-3">
              <Ticket size={18} className="mt-0.5 shrink-0" style={{ color: RAFFLE.color }} />
              <div>
                <b>Un bilet la tombola de la {RAFFLE.at}</b>
                <span className="text-muted"> · se trage un {RAFFLE.prize} {RAFFLE.where}</span>
              </div>
            </div>
          </div>
        </section>
        <div className="grid grid-cols-3 gap-2">
          <Stat value={`+${quest.points}`} label={quest.crew_min > 1 ? "pct de fiecare" : "puncte"} accent />
          <Stat value={left?.big ?? "—"} label={left?.small ?? "rămas"} icon={<Clock size={12} />} />
          {prize?.limited ? (
            <Stat value={String(prize.left)} label="premii rămase" />
          ) : totals.people > 0 ? (
            <Stat value={compact(fires)} label={`🔥 · ${plural(totals.people, "om", "oameni")}`} />
          ) : (
            <Stat value="0" label="l-au făcut încă" />
          )}
        </div>


        <p className="mt-5 text-[15px] leading-relaxed text-text/90">{quest.description}</p>

        {friendDoers.length > 0 && (
          <div className="mt-4 flex items-center gap-3 rounded-2xl bg-white/5 p-3">
            <div className="flex -space-x-2">
              {friendDoers.slice(0, 4).map((f) => (
                <span key={f.id} className="grid h-7 w-7 place-items-center rounded-full text-[11px] font-black text-black ring-2 ring-bg" style={{ background: f.color }}>
                  {f.name[0]}
                </span>
              ))}
            </div>
            <div className="text-[13px]">
              <b>{friendDoers.slice(0, 2).map((f) => f.name).join(" și ")}</b>
              {friendDoers.length > 2 ? ` și încă ${friendDoers.length - 2}` : ""} {friendDoers.length > 1 ? "l-au făcut deja" : "l-a făcut deja"}
            </div>
          </div>
        )}

        <div className="mt-5 space-y-2">
          {quest.must_show && (
            <Row icon={<ShieldCheck size={16} className="text-brand" />} title="AI-ul verifică">
              {quest.must_show}
              {quest.verify_rules?.avoid?.length ? <span className="text-muted"> · fără {quest.verify_rules.avoid.join(", ")}</span> : null}
            </Row>
          )}
          {quest.target?.zone && (
            <Row icon={<MapPin size={16} className="text-brand-2" />} title="Unde">
              {quest.target.zone}
            </Row>
          )}
        </div>

        <div className="mt-5">
          <QuestTips questId={quest.id} initial={quest.tips} />
        </div>

        {top.length > 0 && (
          <section className="mt-6">
            <div className="mb-3 flex items-end justify-between">
              <h2 className="font-heavy text-sm">Cum l-au făcut alții</h2>
              <Link href={`/app/quests/feed?quest=${quest.id}`} className="caps text-[10px] text-brand">
                Toate
              </Link>
            </div>
            <div className="no-scrollbar -mx-5 flex gap-2.5 overflow-x-auto px-5">
              {top.map((c) => (
                <Link key={c.id} href={`/app/quests/feed?quest=${quest.id}&clip=${c.id}`} className="relative aspect-[9/16] w-28 shrink-0 overflow-hidden rounded-2xl bg-surface-2">
                  {c.poster && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.poster} alt="" className="h-full w-full object-cover" />
                  )}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 p-2">
                    <div className="flex items-center gap-1 text-[11px] font-bold">
                      <Flame size={11} className="text-[#ff7a00]" /> {c.fires}
                    </div>
                    <div className="truncate text-[10px] text-white/70">{c.crew ? `${c.crew.emoji} ${c.crew.name}` : c.participantName}</div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {me ? (
          <Capture
            quest={{ id: quest.id, title: quest.title, emoji: quest.emoji, points: quest.points, crew_min: quest.crew_min, must_show: quest.must_show, reward: quest.reward, sponsor: sponsorName }}
            ladder={ladderLine}
            me={{ id: me.id, name: me.name, color: me.avatar_color }}
            crew={(crew?.members ?? []).filter((m) => m.id !== me.id).map((m) => ({ id: m.id, name: m.name, color: m.color }))}
          />
        ) : (
          <div className="glass sticky bottom-24 z-20 mt-6 rounded-[28px] p-2.5">
            <Link href={`/app/join?next=/app/quests/${quest.id}`} className="glow block rounded-[20px] bg-brand py-4 text-center text-[15px] font-extrabold text-black">
              Intră în joc ca să filmezi
            </Link>
          </div>
        )}
        {me && quest.crew_min > 1 && !crew && (
          <Link href="/app/quests/crew" className="mt-3 block text-center text-xs text-muted underline underline-offset-4">
            N-ai gașcă în aplicație? Fă-o acum, ca punctele să ajungă la toți.
          </Link>
        )}
      </div>
    </div>
  );
}

function Stat({ value, label, accent, icon }: { value: string; label: string; accent?: boolean; icon?: React.ReactNode }) {
  return (
    <div className="card rounded-2xl px-3 py-3">
      <div className={`font-display flex items-center gap-1 text-2xl leading-none ${accent ? "text-brand" : ""}`}>
        {icon}
        {value}
      </div>
      <div className="mt-1 truncate text-[10px] font-semibold text-muted">{label}</div>
    </div>
  );
}

function Row({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="card flex items-start gap-3 rounded-2xl p-3.5">
      <span className="mt-0.5">{icon}</span>
      <div className="min-w-0">
        <div className="caps text-[9px] text-muted">{title}</div>
        <div className="mt-0.5 text-[13px] leading-snug">{children}</div>
      </div>
    </div>
  );
}
