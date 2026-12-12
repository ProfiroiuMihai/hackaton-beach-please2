import { CheckCircle2, ChevronRight, Clapperboard, ExternalLink, Flame, Hourglass, LogOut, MessageCircle, ShieldCheck, XCircle } from "lucide-react";
import Link from "next/link";
import { logoutAction } from "@/app/actions";
import { NightMap, StopList } from "@/components/night-map";
import { ChipsEditor, ClipControls, KeepSeenArtists, PhoneQueue, StatusPicker, StopTracking, TrackingCard } from "@/components/profile-controls";
import { Vouchers, type Voucher } from "@/components/vouchers";
import { getFriends, getMyCrew, getParticipantStats, getPrizeCatalog, getQuests, getTrail } from "@/lib/data";
import { prizeState, sponsorOf } from "@/lib/prizes";
import { RAFFLE, voucherCode } from "@/lib/sponsors";
import { lineup } from "@/lib/festival";
import { getParticipant } from "@/lib/session";
import { km1 } from "@/lib/ui";
import { concertsSeen, distanceKm, project, stops } from "@/lib/venue";

const badge = {
  approved: { icon: CheckCircle2, text: "Acceptat", cls: "text-ok" },
  pending: { icon: Hourglass, text: "În verificare", cls: "text-wait" },
  rejected: { icon: XCircle, text: "Respins", cls: "text-bad" },
} as const;

export default async function MePage() {
  const me = await getParticipant();
  if (!me)
    return (
      <div className="relative flex min-h-[70dvh] flex-col items-center justify-center gap-4 px-6 text-center">
        <div className="absolute right-5 top-[max(env(safe-area-inset-top),1.5rem)]">
          <Link href="/app/chat" aria-label="Chat cu agenții AI" className="relative grid h-10 w-10 place-items-center rounded-full bg-white/[0.07] text-text">
            <MessageCircle size={17} />
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-brand" />
          </Link>
        </div>
        <div className="font-display text-5xl">Profil</div>
        <p className="text-sm text-muted">Intră în Dares ca să strângi puncte, să-ți faci gașca și să primești filmul nopții tale.</p>
        <Link href="/app/join?next=/app/me" className="glow rounded-2xl bg-brand px-6 py-3.5 font-extrabold text-black">
          Intră în joc
        </Link>
      </div>
    );

  const [{ clips, confirmed, provisional, fires }, catalog, quests, crew, friends, trail] = await Promise.all([
    getParticipantStats(me.id),
    getPrizeCatalog(),
    getQuests(),
    getMyCrew(me.crew_id),
    getFriends(me.id),
    getTrail(me.id),
  ]);
  const total = confirmed + provisional;
  const ladder = prizeState(catalog, confirmed, provisional);
  const approved = clips.filter((c) => c.status === "approved");
  // Prizes ready to pick up: the reward of every approved quest + every ladder step passed.
  const questById = new Map(quests.map((q) => [q.id, q]));
  const vouchers: Voucher[] = [
    ...[...ladder.unlocked].reverse().map((p) => ({ id: `r-${p.id}`, emoji: p.emoji, title: p.title, sponsor: sponsorOf(p), color: p.brand?.color ?? "#00ff00", code: voucherCode(p.brand?.slug ?? "bp", me.code, p.cost_points), why: `Ai trecut de ${p.cost_points} puncte` })),
    ...[...new Map(approved.map((c) => [c.questId, c])).values()].flatMap((c) => {
      const q = questById.get(c.questId);
      if (!q?.reward) return [];
      return [{ id: `q-${q.id}`, emoji: q.emoji, title: q.reward, sponsor: q.brand.is_festival ? "Beach, Please!" : q.brand.name, color: q.brand.color, code: voucherCode(q.brand.slug, me.code, q.points), why: `Pentru „${q.title}”` }];
    }),
  ];
  const mapped = project(trail);
  const st = stops(mapped);
  const seen = concertsSeen(st);
  const km = distanceKm(trail);
  const artists = [...new Set(lineup.map((l) => l.artist))];
  const own = clips.filter((c) => c.participantId === me.id);
  const tagged = clips.filter((c) => c.participantId !== me.id);

  return (
    <div className="px-5 pt-[max(env(safe-area-inset-top),1.5rem)]">
      <div className="flex items-start gap-4">
        <div className="font-display grid h-20 w-20 shrink-0 place-items-center rounded-full text-4xl text-black" style={{ background: me.avatar_color }}>
          {me.name[0]}
        </div>
        <div className="min-w-0 flex-1 pt-1">
          <div className="font-display text-4xl leading-none">{me.name}</div>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
            <span>{me.age} ani</span>
            {crew && (
              <Link href="/app/quests/crew" className="rounded-full bg-white/10 px-2 py-0.5 font-semibold text-text">
                {crew.emoji} {crew.name}
              </Link>
            )}
            <span className="font-mono">#{me.code}</span>
          </div>
        </div>
        <Link href="/app/chat" aria-label="Chat cu agenții AI" className="relative grid h-10 w-10 place-items-center rounded-full bg-white/[0.07] text-text">
          <MessageCircle size={17} />
          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-brand" />
        </Link>
        <form action={logoutAction}>
          <button className="grid h-10 w-10 place-items-center rounded-full bg-white/[0.07] text-muted" aria-label="Ieși din cont">
            <LogOut size={16} />
          </button>
        </form>
      </div>

      <div className="mt-4">
        <div className="caps mb-1.5 text-[10px] text-muted">Status</div>
        <StatusPicker value={me.status} />
      </div>

      <div className="mt-5 grid grid-cols-4 gap-2">
        <Stat v={total} l="puncte" accent />
        <Stat v={fires} l="🔥 primite" />
        <Stat v={friends.length} l="prieteni" />
        <Stat v={clips.length} l="clipuri" />
      </div>
      {provisional > 0 && <p className="mt-2 text-[11px] text-muted">{provisional} puncte așteaptă verificarea de seară.</p>}
      <section id="premii" className="mt-4 scroll-mt-6">
        <div className="mb-2 flex items-end justify-between">
          <h3 className="caps text-[10px] text-muted">Premiile tale</h3>
          <Link href="/app/quests" className="caps text-[10px] text-brand">
            Toate premiile
          </Link>
        </div>
        {ladder.next && (
          <div className="card mb-2 rounded-2xl p-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="min-w-0 truncate text-muted">
                Următorul: {ladder.next.emoji} <b className="text-text">{ladder.next.title}</b> · {sponsorOf(ladder.next)}
              </span>
              <span className="shrink-0 whitespace-nowrap font-bold text-brand">încă {ladder.missing} pct</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-brand" style={{ width: `${Math.round(ladder.progress * 100)}%` }} />
            </div>
            {ladder.afterReview.length > 0 && (
              <div className="mt-2 text-[11px] text-muted">
                După verificarea de seară deblochezi și {ladder.afterReview.map((p) => `${p.emoji} ${p.title}`).join(", ")}.
              </div>
            )}
          </div>
        )}
        {vouchers.length > 0 ? (
          <Vouchers items={vouchers} />
        ) : (
          <div className="card rounded-2xl p-4 text-[13px] text-muted">
            Niciun premiu încă. Primul vine la {ladder.next?.cost_points ?? 50} puncte ({ladder.next?.emoji} {ladder.next?.title}), iar fiecare dare aprobat îți dă și premiul lui.
          </div>
        )}
        <div className="mt-2 text-[11px] text-muted">
          🎟️ {approved.length === 1 ? "1 bilet" : `${approved.length} bilete`} la tombola de la {RAFFLE.at}: {RAFFLE.prize}
        </div>
      </section>

      <Link href={`/app/u/${me.code}`} className="mt-3 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-muted">
        <ExternalLink size={12} /> Vezi cum te văd ceilalți
      </Link>

      <Link href="/app/film" className="sunset mt-3 flex items-center gap-4 rounded-3xl p-5">
        <Clapperboard size={30} />
        <div className="flex-1">
          <div className="font-display text-2xl leading-none">Filmul nopții tale</div>
          <div className="mt-1 text-xs text-white/85">Traseul, concertele și clipurile tale, montate de AI</div>
        </div>
        <ChevronRight />
      </Link>

      <section className="mt-7">
        <div className="mb-3 flex items-end justify-between">
          <h2 className="font-heavy text-sm">Noaptea trecută</h2>
          {me.tracking && <StopTracking />}
        </div>
        {mapped.length > 1 ? (
          <>
            <NightMap points={mapped} stops={st} className="aspect-[360/520]" />
            <div className="mt-3 grid grid-cols-3 gap-2">
              <Stat v={`${km1(km)} km`} l="pe jos" />
              <Stat v={st.length} l="locuri" />
              <Stat v={seen.length} l="concerte" />
            </div>
            {seen.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {seen.map((c) => (
                  <span key={c.artist} className="rounded-full bg-brand-2/20 px-3 py-1 text-xs font-bold text-brand-2">
                    🎤 {c.artist}
                  </span>
                ))}
              </div>
            )}
            <KeepSeenArtists seen={seen.map((c) => c.artist)} fav={me.fav_artists} />
            <div className="card mt-3 rounded-3xl p-4">
              <StopList stops={st} />
            </div>
          </>
        ) : (
          <div className="card rounded-3xl p-5 text-sm text-muted">
            Pornește harta și desenăm pe unde mergi diseară: scene, standuri, plajă. Dimineață ai traseul și concertele la care ai fost.
          </div>
        )}
        <div className="mt-3">
          <TrackingCard tracking={me.tracking} hasTrail={mapped.length > 1} />
        </div>
      </section>

      <section className="mt-7 space-y-4">
        <div className="card rounded-3xl p-4">
          <div className="caps mb-2 text-[10px] text-muted">Merg la</div>
          <ChipsEditor
            field="going"
            value={me.going}
            options={lineup.map((l) => ({ id: l.artist, sub: `${l.time} · ${l.stage}` }))}
            empty="Alege concertele la care mergi"
            title="La ce concerte mergi?"
            sub
          />
        </div>
        <div className="card rounded-3xl p-4">
          <div className="caps mb-2 text-[10px] text-muted">Artiști preferați</div>
          <ChipsEditor field="fav_artists" value={me.fav_artists} options={artists.map((a) => ({ id: a }))} empty="Pe cine asculți?" title="Pe cine asculți?" />
        </div>
      </section>

      <section className="mt-7">
        <h2 className="font-heavy mb-3 text-sm">Pe telefon</h2>
        <PhoneQueue />
      </section>

      <section className="mt-7">
        <h2 className="font-heavy mb-1 text-sm">Clipurile mele</h2>
        <p className="mb-3 flex gap-1.5 text-[11px] leading-snug text-muted">
          <ShieldCheck size={13} className="mt-px shrink-0" />
          Toate apar în feed și pot fi folosite de festival și parteneri. Le ascunzi din feed, le pui pe profil sau le ștergi de peste tot.
        </p>
        {own.length === 0 && (
          <Link href="/app/quests" className="card block rounded-3xl p-5 text-center text-sm text-muted">
            Niciun clip urcat încă. Alege un dare →
          </Link>
        )}
        <div className="space-y-3">
          {own.map((c) => {
            const b = badge[c.status];
            return (
              <div key={c.id} className="card flex gap-3 rounded-3xl p-3">
                <Link href={c.inFeed && c.status !== "rejected" ? `/app/quests/feed?clip=${c.id}` : `/app/quests/${c.questId}`} className="shrink-0">
                  {c.poster ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.poster} alt="" className="h-28 w-[72px] rounded-xl bg-black object-cover" />
                  ) : (
                    <video src={c.url} muted playsInline preload="metadata" className="h-28 w-[72px] rounded-xl bg-black object-cover" />
                  )}
                </Link>
                <div className="min-w-0 flex-1 py-0.5">
                  <div className="truncate text-sm font-bold">
                    {c.questEmoji} {c.questTitle}
                  </div>
                  <div className={`mt-1 flex items-center gap-1 text-xs font-semibold ${b.cls}`}>
                    <b.icon size={13} /> {b.text}
                    {c.status !== "rejected" && <span className="ml-1 text-brand">+{c.points}</span>}
                    {c.people.length > 1 && <span className="ml-1 text-muted">× {c.people.length} oameni</span>}
                    <span className="ml-auto flex items-center gap-0.5 text-muted">
                      <Flame size={11} className="text-[#ff7a00]" /> {c.fires}
                    </span>
                  </div>
                  {c.status === "rejected" && (
                    <>
                      {c.reason && <div className="mt-1 text-xs text-muted">{c.reason}</div>}
                      <Link href={`/app/quests/${c.questId}`} className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold">
                        Refă clipul <ChevronRight size={12} />
                      </Link>
                    </>
                  )}
                  {c.status !== "rejected" && (c.summary || c.precheck?.tip) && <div className="mt-1 line-clamp-2 text-xs text-muted">{c.summary ?? c.precheck?.tip}</div>}
                  <ClipControls id={c.id} inFeed={c.inFeed} onProfile={c.onProfile} />
                </div>
              </div>
            );
          })}
        </div>
        {tagged.length > 0 && (
          <>
            <h3 className="caps mb-2 mt-5 text-[10px] text-muted">Apari în clipurile gaștii</h3>
            <div className="grid grid-cols-4 gap-2">
              {tagged.map((c) => (
                <Link key={c.id} href={`/app/quests/feed?clip=${c.id}`} className="relative aspect-[9/16] overflow-hidden rounded-xl bg-surface-2">
                  {c.poster && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.poster} alt="" className="h-full w-full object-cover" />
                  )}
                  <span className="absolute bottom-1 left-1 text-[10px] font-bold">{c.participantName}</span>
                </Link>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}

function Stat({ v, l, accent }: { v: number | string; l: string; accent?: boolean }) {
  return (
    <div className="card rounded-2xl px-2 py-3 text-center">
      <div className={`font-display text-2xl leading-none ${accent ? "text-brand" : ""}`}>{v}</div>
      <div className="mt-1 truncate text-[10px] font-semibold text-muted">{l}</div>
    </div>
  );
}
