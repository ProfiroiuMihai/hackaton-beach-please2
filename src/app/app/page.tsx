import { ArrowRight, Clock, Vote } from "lucide-react";
import Link from "next/link";
import { SectionTitle } from "@/components/section-title";
import { StoryCard } from "@/components/story-card";
import { Ticker } from "@/components/ticker";
import { getQuests, getVariants } from "@/lib/data";
import { FESTIVAL, festivalClips, lineup, news, nowPlaying, stories, tickerItems } from "@/lib/festival";
import { questCoverAny } from "@/lib/sponsors";
import { ink } from "@/lib/ui";

export default async function Home() {
  const [quests, variants] = await Promise.all([getQuests({ liveOnly: true }), getVariants()]);
  return (
    <div>
      <Ticker items={tickerItems} />

      {/* Hero: thermal crowd video + logo + primary actions, as on the app's home screen. */}
      <section className="relative h-[540px] overflow-hidden">
        <video
          src="/media/bp/hero.mp4"
          poster="/media/bp/hero.jpg"
          autoPlay
          muted
          loop
          playsInline
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/5 to-black/85" />
        <div className="relative flex items-start justify-between px-5 pt-4 text-[11px] font-extrabold uppercase leading-tight">
          <div>
            🇷🇴 {FESTIVAL.dates}
            <div className="text-white/70">{FESTIVAL.place}</div>
          </div>
          <div className="text-right text-brand-2">
            The world&apos;s largest
            <br />
            hip-hop festival
          </div>
        </div>
        <div className="relative mt-14 flex flex-col items-center px-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/bp/logo.webp" alt="Beach, Please!" className="w-64 drop-shadow-[0_12px_30px_rgba(0,0,0,0.7)]" />
          <Link href="/app/quests" className="glow font-heavy mt-9 w-full max-w-[260px] rounded-2xl bg-brand py-4 text-center text-[15px] tracking-[0.12em] text-black">
            Joacă Quests
          </Link>
          <div className="mt-3 flex w-full max-w-[260px] gap-3">
            <Link href="/app/lineup" className="btn-quiet caps flex-1 rounded-2xl py-3 text-center text-[11px] text-brand">
              Line-up
            </Link>
            <Link href="/app/me" className="btn-quiet caps flex-1 rounded-2xl py-3 text-center text-[11px] text-brand">
              Puncte
            </Link>
          </div>
        </div>
      </section>

      <div className="relative -mt-8 rounded-t-[32px] bg-bg pt-6">
        {/* Now on stage */}
        <section className="px-5">
          <Link href="/app/lineup" className="card relative block h-44 overflow-hidden rounded-3xl">
            {nowPlaying.photo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={nowPlaying.photo} alt="" className="absolute inset-0 h-full w-full object-cover object-top" />
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/50 to-transparent" />
            <div className="relative flex h-full flex-col justify-end p-5">
              <div className="caps flex items-center gap-2 text-[10px] text-brand">
                <span className="h-2 w-2 animate-pulse rounded-full bg-brand" /> Acum pe {nowPlaying.stage}
              </div>
              <div className="font-display mt-1 text-[44px]">{nowPlaying.artist}</div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-white/75">
                <Clock size={13} /> {nowPlaying.time} · Ziua {nowPlaying.day}
              </div>
            </div>
          </Link>
        </section>

        {/* Live quests */}
        <section className="mt-8">
          <SectionTitle href="/app/quests">Misiuni live</SectionTitle>
          <div className="no-scrollbar flex gap-3 overflow-x-auto px-5">
            {quests.map((q) => {
              const cover = questCoverAny(q);
              return (
                <Link key={q.id} href={`/app/quests/${q.id}`} className="card relative h-64 w-48 shrink-0 overflow-hidden rounded-3xl">
                  {cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={cover} alt="" className="absolute inset-0 h-full w-full object-cover" />
                  ) : (
                    <div className="sunset absolute inset-0 grid place-items-center text-6xl">{q.emoji}</div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
                  <div className="absolute inset-x-3 bottom-3">
                    <span
                      className="rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider"
                      style={{ background: q.brand.color, color: ink(q.brand.color) }}
                    >
                      {q.brand.is_festival ? "Festival" : q.brand.name}
                    </span>
                    <div className="font-display mt-2 text-[26px]">{q.title}</div>
                    <div className="font-heavy mt-1 text-sm text-brand">+{q.points} pct</div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {variants.length > 0 && (
          <section className="mt-6 px-5">
            <Link href="/app/vote" className="sunset flex items-center gap-4 rounded-3xl p-4">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-black/25">
                <Vote size={22} />
              </div>
              <div className="flex-1">
                <div className="font-heavy text-sm">Alege promo-ul de mâine</div>
                <div className="text-xs text-white/80">{variants.length} variante făcute din clipurile voastre</div>
              </div>
              <ArrowRight size={18} />
            </Link>
          </section>
        )}

        {/* Live from the festival: short muted loops, like the app's story row. */}
        <section className="mt-9">
          <SectionTitle>Live din festival</SectionTitle>
          <div className="no-scrollbar flex gap-3 overflow-x-auto px-5">
            {festivalClips.map((c) => (
              <div key={c.video} className="card relative aspect-[9/16] w-32 shrink-0 overflow-hidden rounded-3xl">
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

        {/* Announcements */}
        <section className="mt-9">
          <SectionTitle>Announcements</SectionTitle>
          <div className="space-y-6 px-5">
            {news.map((n) => (
              <Link key={n.title} href={n.href} className="block">
                <div className="card overflow-hidden rounded-3xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={n.image} alt="" className="aspect-[16/10] w-full object-cover" />
                </div>
                <div className="caps mt-3 text-[10px] text-brand">{n.date}</div>
                <div className="font-heavy mt-1 text-[17px] leading-snug">{n.title}</div>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{n.body}</p>
                <div className="caps mt-2 text-[10px]">Vezi mai mult →</div>
              </Link>
            ))}
          </div>
        </section>

        {/* Festival-goer stories */}
        <section className="mt-9">
          <SectionTitle>Hear it from them</SectionTitle>
          <p className="-mt-1 mb-3 px-5 text-[13px] text-muted">150.000+ oameni au fost aici vara trecută. Apasă ca să vezi de ce.</p>
          <div className="no-scrollbar flex gap-3 overflow-x-auto px-5">
            {stories.map((s) => (
              <StoryCard key={s.name} {...s} />
            ))}
          </div>
        </section>

        {/* Next up */}
        <section className="mt-9 px-5">
          <h2 className="font-heavy mb-3 text-[22px] leading-none">Urmează</h2>
          <div className="card divide-y divide-line overflow-hidden rounded-3xl">
            {lineup.slice(3, 6).map((a) => (
              <div key={a.artist} className="flex items-center gap-3 px-4 py-3">
                {a.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.photo} alt="" className="h-11 w-11 rounded-xl object-cover" />
                ) : (
                  <div className="font-display grid h-11 w-11 place-items-center rounded-xl bg-surface-3 text-lg text-brand">
                    {a.artist.split(" ").map((w) => w[0]).join("")}
                  </div>
                )}
                <div className="flex-1">
                  <div className="font-display text-xl">{a.artist}</div>
                  <div className="text-[11px] font-semibold text-muted">{a.stage}</div>
                </div>
                <div className="font-display text-xl text-brand">{a.time}</div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
