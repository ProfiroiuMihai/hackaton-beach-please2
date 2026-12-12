import { ChevronRight, Footprints } from "lucide-react";
import Link from "next/link";
import { DareMap, type MapDare } from "@/components/dare-map";
import { getQuests, getTrail } from "@/lib/data";
import { dareZone, darePrize } from "@/lib/festival";
import { getParticipant } from "@/lib/session";
import { km1, timeLeft } from "@/lib/ui";
import { byNight, distanceKm } from "@/lib/venue";

// The festival at night, drawn to scale: stages, beach, sea and every live dare where it happens.
// Where you walked lives on its own page; under the map there's only a small way in.
export default async function MapPage() {
  const me = await getParticipant();
  const [quests, trail] = await Promise.all([getQuests({ liveOnly: true }), me ? getTrail(me.id) : Promise.resolve([])]);
  const dares: MapDare[] = quests.map((q) => {
    const prize = darePrize(q);
    return {
      id: q.id,
      title: q.title,
      emoji: q.emoji,
      points: q.points,
      zone: dareZone(q.target),
      prize: prize?.title ?? null,
      photo: prize?.photo ?? "",
      tag: prize?.tag ?? null,
      best: prize?.kind === "best",
      ended: timeLeft(q.deadline) === "încheiat",
    };
  });
  const live = dares.filter((d) => !d.ended).length;
  const last = trail.length > 1 ? byNight(trail)[0] : null;

  return (
    <div className="px-3 pb-6 pt-[max(env(safe-area-inset-top),1.5rem)]">
      <div className="flex items-end justify-between px-2">
        <div>
          <div className="caps text-[10px] text-brand">Nibiru · Costinești</div>
          <h1 className="font-display mt-1 text-[52px] leading-[0.85]">Harta</h1>
        </div>
        <div className="glass mb-1 flex items-center gap-2 rounded-full px-3 py-1.5 text-[12px] font-extrabold">
          <span className="h-2 w-2 animate-pulse rounded-full bg-brand" /> {live} dares live
        </div>
      </div>
      <div className="mt-4">
        <DareMap
          dares={dares}
          below={
            <Link href="/app/map/walk" className="mt-2.5 flex items-center gap-2.5 rounded-2xl px-3 py-2.5 text-[13px] text-muted transition active:bg-white/5">
              <Footprints size={16} className="text-brand" />
              <span className="flex-1 font-semibold">Pe unde ai mers</span>
              <span>{last ? `${last.label.split(",")[0]} · ${km1(distanceKm(last.points))} km` : "vezi pe zile"}</span>
              <ChevronRight size={15} />
            </Link>
          }
        />
      </div>
    </div>
  );
}
