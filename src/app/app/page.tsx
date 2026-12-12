import { ArrowRight, Clock, Crown, Ticket, Vote } from "lucide-react";
import Link from "next/link";
import { Ticker } from "@/components/ticker";
import { getPrizeCatalog, getQuests } from "@/lib/data";
import { darePrize, festivalClips, nowPlaying } from "@/lib/festival";
import { CREW_PRIZE, RAFFLE } from "@/lib/sponsors";
import { crewSize, ink, timeLeft } from "@/lib/ui";

// Home: what you can win, right away. Few words, video and the prizes themselves.
export default async function Home() {
  const [quests, catalog] = await Promise.all([getQuests({ liveOnly: true }), getPrizeCatalog()]);
  // Every live dare with its prize, the open ones first.
  const prizes = quests
    .map((q) => ({ q, prize: darePrize(q), over: timeLeft(q.deadline) === "încheiat" }))
    .filter((x): x is typeof x & { prize: NonNullable<typeof x.prize> } => Boolean(x.prize))
    .sort((a, b) => Number(a.over) - Number(b.over));
  const open = prizes.filter((x) => !x.over).length;
  const topPrize = catalog.at(-1);

  return (
    <div>
      <Ticker items={prizes.filter((x) => !x.over).map((x) => `${x.q.emoji} ${x.prize.title}`)} />

      {/* Hero: crowd video, one line, one button. */}
      <section className="relative h-[600px] overflow-hidden">
        <video
          src="/media/bp/hero.mp4"
          poster="/media/bp/hero.jpg"
          autoPlay
          muted
          loop
          playsInline
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/0 to-black" />
        <div className="relative flex h-full flex-col items-center px-6 pb-16 pt-8 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/bp/logo.webp" alt="Beach, Please!" className="w-44 drop-shadow-[0_12px_30px_rgba(0,0,0,0.7)]" />
          <h1 className="font-display mt-auto text-[68px] leading-[0.84] drop-shadow-[0_6px_24px_rgba(0,0,0,0.8)]">
            Fă un dare.
            <br />
            <span className="text-brand">Ia premiul.</span>
          </h1>
          <div className="glass mt-5 flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[12px] font-extrabold">
            <span className="h-2 w-2 animate-pulse rounded-full bg-brand" /> {open} premii live acum
          </div>
          <Link href="/app/quests" className="glow font-heavy mt-4 w-full max-w-[280px] rounded-2xl bg-brand py-4 text-[15px] tracking-[0.12em] text-black">
            Joacă Dares
          </Link>
        </div>
      </section>

      <div className="relative -mt-8 rounded-t-[32px] bg-bg pt-7">
        {/* The prizes, each with the dare that wins it. */}
        <section>
          <div className="flex items-end justify-between px-5">
            <h2 className="font-display text-[40px] leading-none">Ce câștigi</h2>
            <Link href="/app/quests" className="caps pb-1 text-[10px] text-brand">
              Toate →
            </Link>
          </div>
          <div className="no-scrollbar mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1">
            {prizes.map(({ q, prize, over }) => {
              const sz = crewSize(q.crew_min);
              return (
                <Link
                  key={q.id}
                  href={`/app/quests/${q.id}`}
                  className={`relative h-[420px] w-[80%] shrink-0 snap-center overflow-hidden rounded-[30px] bg-surface-2 active:scale-[0.99] ${over ? "opacity-45" : ""}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={prize.photo} alt="" className="absolute inset-0 h-full w-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/35 to-black/10" />
                  <div className="absolute left-3 right-3 top-3 flex flex-wrap gap-1.5">
                    <span className="caps rounded-full px-2 py-1 text-[9px]" style={{ background: q.brand.color, color: ink(q.brand.color) }}>
                      {q.brand.is_festival ? "Beach, Please!" : q.brand.name}
                    </span>
                    <span className={`caps rounded-full bg-black/60 px-2 py-1 text-[9px] backdrop-blur ${prize.kind === "best" ? "text-[#ffc94d]" : "text-brand"}`}>
                      {over ? "S-a încheiat" : prize.tag}
                    </span>
                  </div>
                  <div className="absolute inset-x-4 bottom-4">
                    <div className="caps text-[10px] text-brand">Câștigi</div>
                    <div className="font-display mt-1 line-clamp-3 text-[34px] leading-[0.9]">{prize.title}</div>
                    <div className="mt-3.5 flex items-center gap-2.5 rounded-2xl bg-white/[0.12] p-2 pr-3 backdrop-blur-md">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-black/45 text-xl">{q.emoji}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-extrabold">{q.title}</span>
                        <span className="block text-[11px] font-semibold text-white/70">
                          {sz.label} {sz.short} · +{q.points} pct
                        </span>
                      </span>
                      <ArrowRight size={17} className="shrink-0 text-brand" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* The two big ones of the night. */}
        <section className="mt-8 grid grid-cols-2 gap-3 px-5">
          <div className="relative overflow-hidden rounded-3xl p-4" style={{ background: `linear-gradient(160deg, ${RAFFLE.color}, #064c3a)` }}>
            <Ticket size={20} />
            <div className="caps mt-3 text-[10px] text-white/80">Tombola · {RAFFLE.at}</div>
            <div className="font-display mt-1 text-[28px] leading-[0.9]">{RAFFLE.prize}</div>
            <div className="mt-2 text-[11px] font-bold text-white/85">1 clip = 1 bilet</div>
          </div>
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#ffc94d] to-[#a86b00] p-4 text-black">
            <Crown size={20} />
            <div className="caps mt-3 text-[10px] text-black/70">Gașca nr. 1 · {CREW_PRIZE.at}</div>
            <div className="font-display mt-1 text-[28px] leading-[0.9]">Masă VIP la Main Stage</div>
            <div className="mt-2 text-[11px] font-bold text-black/75">pentru toată gașca</div>
          </div>
        </section>

        {topPrize && (
          <section className="mt-3 px-5">
            <Link href="/app/quests#premii" className="card flex items-center gap-3 rounded-3xl p-4">
              <span className="flex -space-x-1.5 text-[26px]">
                {catalog.slice(-4).map((p) => (
                  <span key={p.id}>{p.emoji}</span>
                ))}
              </span>
              <span className="min-w-0 flex-1">
                <span className="font-heavy block text-[13px]">Punctele = premii în plus</span>
                <span className="block truncate text-[11px] text-muted">
                  până la {topPrize.emoji} {topPrize.title}
                </span>
              </span>
              <ArrowRight size={17} className="shrink-0 text-brand" />
            </Link>
          </section>
        )}

        {/* Live from the festival: short muted loops. */}
        <section className="mt-9">
          <h2 className="font-display px-5 text-[32px] leading-none">Live acum</h2>
          <div className="no-scrollbar mt-3 flex gap-3 overflow-x-auto px-5">
            {festivalClips.map((c) => (
              <div key={c.video} className="card relative aspect-[9/16] w-36 shrink-0 overflow-hidden rounded-3xl">
                <video src={c.video} poster={c.poster} autoPlay muted loop playsInline preload="metadata" className="absolute inset-0 h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                <div className="caps absolute left-2.5 top-2.5 flex items-center gap-1.5 rounded-full bg-black/50 px-2 py-1 text-[8px] text-brand">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand" /> Live
                </div>
                <div className="font-display absolute inset-x-2.5 bottom-2.5 text-lg">{c.label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Now on stage. */}
        <section className="mt-8 px-5">
          <Link href="/app/lineup" className="card relative block h-32 overflow-hidden rounded-3xl">
            {nowPlaying.photo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={nowPlaying.photo} alt="" className="absolute inset-0 h-full w-full object-cover object-top" />
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/50 to-transparent" />
            <div className="relative flex h-full flex-col justify-end p-4">
              <div className="caps flex items-center gap-2 text-[10px] text-brand">
                <span className="h-2 w-2 animate-pulse rounded-full bg-brand" /> Acum pe {nowPlaying.stage}
              </div>
              <div className="font-display mt-1 text-[36px]">{nowPlaying.artist}</div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-white/75">
                <Clock size={13} /> {nowPlaying.time}
              </div>
            </div>
          </Link>
        </section>

      </div>
    </div>
  );
}
