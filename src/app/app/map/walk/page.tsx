import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { DareMap } from "@/components/dare-map";
import { StopList } from "@/components/night-map";
import { getClips, getTrail } from "@/lib/data";
import { getParticipant } from "@/lib/session";
import { num } from "@/lib/triage";
import { km1 } from "@/lib/ui";
import { byNight, concertsSeen, demoNight, distanceKm, hashSeed, nightKey, project, stops } from "@/lib/venue";

// Where you walked, one festival night at a time: km, places, concerts, clips, and the green line on the map.
export default async function WalkPage({ searchParams }: PageProps<"/app/map/walk">) {
  const sp = await searchParams;
  const me = await getParticipant();
  const [real, clips] = await Promise.all([me ? getTrail(me.id) : Promise.resolve([]), me ? getClips({ participantId: me.id }) : Promise.resolve([])]);
  // Nothing recorded yet: show what a night looks like, and say so.
  const sample = real.length < 2;
  const nights = byNight(sample ? demoNight(hashSeed(me?.id ?? "beach-please")) : real);
  const night = nights.find((n) => n.key === sp.day) ?? nights[0];
  const mapped = project(night.points);
  const st = stops(mapped);
  const km = distanceKm(night.points);
  const concerts = concertsSeen(st).length;
  const filmed = sample ? 0 : clips.filter((c) => nightKey(c.createdAt) === night.key).length;

  return (
    <div className="px-3 pb-8 pt-[max(env(safe-area-inset-top),1.5rem)]">
      <div className="flex items-center gap-3 px-1">
        <Link href="/app/map" aria-label="Înapoi la hartă" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10">
          <ArrowLeft size={18} />
        </Link>
        <div>
          <div className="caps text-[10px] text-brand">{sample ? "Exemplu de traseu" : "Traseul tău"}</div>
          <h1 className="font-display text-[40px] leading-[0.9]">Pe unde ai mers</h1>
        </div>
      </div>

      {nights.length > 1 && (
        <div className="no-scrollbar -mx-3 mt-4 flex gap-2 overflow-x-auto px-4">
          {nights.map((n) => (
            <Link
              key={n.key}
              href={`/app/map/walk?day=${n.key}`}
              className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-bold ${n.key === night.key ? "bg-white text-black" : "bg-white/[0.07] text-white/80"}`}
            >
              {n.label}
            </Link>
          ))}
        </div>
      )}

      <div className="mt-4 px-1">
        <div className="text-[13px] font-semibold text-muted">{night.label}</div>
        <div className="mt-1 flex items-end gap-3">
          <span className="font-display text-[64px] leading-[0.85] text-brand">{km1(km)}</span>
          <span className="font-display pb-1 text-[28px] leading-none">km</span>
        </div>
        <div className="mt-3 grid grid-cols-4 gap-2">
          <Tile v={num(km * 1350)} l="pași" />
          <Tile v={st.length} l="locuri" />
          <Tile v={concerts} l="concerte" />
          <Tile v={filmed} l="clipuri" />
        </div>
      </div>

      <div className="mt-4">
        <DareMap dares={[]} walk={{ points: smooth(mapped.map((p) => [p.x, p.y] as [number, number])) }} />
      </div>

      {st.length > 0 && (
        <section className="mt-6 px-2">
          <h2 className="font-display mb-3 text-[26px] leading-none">Noaptea ta, pe ore</h2>
          <StopList stops={st} />
        </section>
      )}

      {sample && (
        <Link href={me ? "/app/me" : "/app/join?next=/app/map/walk"} className="mx-1 mt-6 block rounded-2xl bg-white/[0.07] py-3.5 text-center text-[13px] font-bold">
          {me ? "Pornește traseul din Profil →" : "Intră în joc ca să-ți vezi traseul →"}
        </Link>
      )}
    </div>
  );
}

function Tile({ v, l }: { v: string | number; l: string }) {
  return (
    <div className="card rounded-2xl py-2.5 text-center">
      <div className="font-display text-[24px] leading-none">{v}</div>
      <div className="mt-1 text-[10px] font-semibold text-muted">{l}</div>
    </div>
  );
}

// GPS wobbles, most of all while you stand at a stage: average each point with its neighbours,
// then keep about 160 points, so the line reads as a walk rather than a scribble.
function smooth(pts: [number, number][]): [number, number][] {
  if (pts.length < 3) return pts;
  const k = 4;
  const avg = pts.map((_, i) => {
    const win = pts.slice(Math.max(0, i - k), i + k + 1);
    return [win.reduce((a, p) => a + p[0], 0) / win.length, win.reduce((a, p) => a + p[1], 0) / win.length] as [number, number];
  });
  const step = Math.max(1, Math.ceil(avg.length / 160));
  return avg
    .filter((_, i) => i % step === 0 || i === avg.length - 1)
    .map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
}
