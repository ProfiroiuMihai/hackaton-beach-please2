import { ArrowLeft, Sparkles } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { MontagePlayer } from "@/components/montage-player";
import { NightMap, StopList } from "@/components/night-map";
import { TrackingCard } from "@/components/profile-controls";
import { nightStory } from "@/lib/ai";
import { keyOf, saved } from "@/lib/saved";
import { getBrand, getClips, getTrail } from "@/lib/data";
import { getParticipant, SPONSOR_SLUG } from "@/lib/session";
import { km1 } from "@/lib/ui";
import { concertsSeen, distanceKm, fmtTime, project, stops } from "@/lib/venue";


// Personal aftermovie, built from the night: the walk on the map, the sets you were at,
// your clips first, then the festival's best shots from the same places.
export default async function FilmPage() {
  const me = await getParticipant();
  if (!me) redirect("/app/join?next=/app/film");
  const [mine, approved, sponsor, trail] = await Promise.all([
    getClips({ participantId: me.id }),
    getClips({ status: "approved", limit: 40 }),
    getBrand(SPONSOR_SLUG),
    getTrail(me.id),
  ]);
  const mapped = project(trail);
  const st = stops(mapped);
  const seen = concertsSeen(st);
  const km = distanceKm(trail);

  const own = mine.filter((c) => c.status !== "rejected");
  const used = new Set(own.map((c) => c.id));
  const best = approved.filter((c) => !used.has(c.id)).sort((a, b) => b.fires - a.fires || (b.score ?? 0) - (a.score ?? 0));
  const pool = [...own.slice(0, 5), ...best];
  // One cut per stop of the night (in order), labelled with the time and place.
  const chapters = st.length ? st : [];
  const clips = (chapters.length ? chapters : pool.slice(0, 6).map(() => null)).slice(0, 7).map((s, i) => {
    const c = pool[i % Math.max(pool.length, 1)];
    const set = s ? concertsSeen([s])[0] : undefined;
    return {
      id: `${c?.id ?? "x"}-${i}`,
      url: c?.url ?? "",
      poster: c?.poster,
      label: s ? `${fmtTime(s.from)} · ${set ? set.artist : s.zone.name}` : undefined,
    };
  }).filter((c) => c.url);

  return (
    <div className="px-5 pt-[max(env(safe-area-inset-top),1rem)]">
      <Link href="/app/me" aria-label="Înapoi" className="grid h-10 w-10 place-items-center rounded-full bg-white/10">
        <ArrowLeft size={18} />
      </Link>

      <Suspense fallback={<Heading title={`Noaptea lui ${me.name}`} line="AI-ul îți scrie titlul…" loading />}>
        <AiHeading pid={me.id} name={me.name} km={Math.round(km * 10) / 10} places={[...new Set(st.map((s) => s.zone.name))]} concerts={seen.map((c) => c.artist)} clips={own.length} />
      </Suspense>

      <MontagePlayer
        className="mt-4 aspect-[9/16] w-full"
        clips={clips}
        title={`${me.name} · Beach, Please!`}
        hook={st.length ? `${km1(km)} km de vară` : `Vara lui ${me.name}`}
        endCard="Ne vedem la anul 🌊"
        brandName={sponsor?.name}
        brandColor={sponsor?.color}
        beatsPerCut={4}
        autoPlay
      />
      <p className="mt-2 text-center text-[11px] text-muted">
        {own.length === 1 ? "Clipul tău" : `${own.length} clipuri de-ale tale`} + cele mai tari momente din locurile prin care ai trecut. Pornește sunetul 🔊
      </p>

      {mapped.length > 1 ? (
        <section className="mt-7">
          <h2 className="font-heavy mb-3 text-sm">Traseul din film</h2>
          <div className="grid grid-cols-3 gap-2">
            <Stat v={`${km1(km)} km`} l="pe jos" />
            <Stat v={st.length} l="opriri" />
            <Stat v={seen.length} l="concerte" />
          </div>
          <NightMap points={mapped} stops={st} className="mt-3 aspect-[360/520]" />
          <div className="card mt-3 rounded-3xl p-4">
            <StopList stops={st} />
          </div>
        </section>
      ) : (
        <section className="card mt-7 rounded-3xl p-5">
          <div className="font-heavy text-sm">Filmul e mai bun cu harta nopții</div>
          <p className="mt-1 text-[13px] text-muted">Cu locația pornită, fiecare scenă din film e un loc unde ai fost, cu ora și concertul.</p>
          <div className="mt-3">
            <TrackingCard tracking={me.tracking} hasTrail={false} />
          </div>
        </section>
      )}
    </div>
  );
}

async function AiHeading({ pid, ...input }: { pid: string; name: string; km: number; places: string[]; concerts: string[]; clips: number }) {
  // Same walk and clips as last time: the saved story (shared with the phone app), no new AI call.
  const story = await saved(`night-${pid}-${keyOf(input)}`, () => nightStory(input));
  return <Heading title={story.title} line={story.line} />;
}

function Heading({ title, line, loading }: { title: string; line: string; loading?: boolean }) {
  return (
    <div className="mt-4">
      <div className="caps flex items-center gap-1 text-[10px] text-brand">
        <Sparkles size={11} /> Filmul tău · scris de AI
      </div>
      <h1 className="font-display mt-1 text-[44px] leading-[0.9]">{title}</h1>
      <p className={`mt-2 text-sm ${loading ? "animate-pulse text-muted" : "text-text/80"}`}>{line}</p>
    </div>
  );
}

function Stat({ v, l }: { v: number | string; l: string }) {
  return (
    <div className="card rounded-2xl px-2 py-3 text-center">
      <div className="font-display text-2xl leading-none">{v}</div>
      <div className="mt-1 truncate text-[10px] font-semibold text-muted">{l}</div>
    </div>
  );
}
