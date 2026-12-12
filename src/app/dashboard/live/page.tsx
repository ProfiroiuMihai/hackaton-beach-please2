import { redirect } from "next/navigation";
import { FestivalMap } from "@/components/festival-map";
import { getCrowd } from "@/lib/data";
import { festivalCrowd, MAP_SHARE } from "@/lib/festival-crowd";
import { getScope } from "@/lib/scope";
import { num, pct } from "@/lib/triage";

// Organizer only: where the crowd is, zone by zone, all night. Sponsors never see this page.
export default async function FestivalMapPage() {
  const { role } = await getScope();
  if (role !== "admin") redirect("/dashboard");
  const crowd = await getCrowd();
  const fc = festivalCrowd(
    crowd.zones.map((z) => ({ id: z.zone.id, minutes: z.minutes })),
    crowd.people,
  );

  return (
    <div className="space-y-6">
      <header>
        <div className="text-xs font-semibold uppercase tracking-widest text-muted">Organizator · Ziua 2{fc.live ? " · live" : ""}</div>
        <h1 className="font-display text-3xl font-black">Harta festivalului</h1>
        <p className="mt-2 max-w-3xl text-muted">
          Câți oameni sunt pe plajă și unde, oră cu oră. Doar pentru organizator: sponsorii văd clipurile și cifrele lor, nu pe unde a umblat lumea.
        </p>
      </header>

      <section className="grid gap-3 md:grid-cols-4">
        <Big label="Bilete scanate azi" value={num(fc.scanned)} sub="la porți, de la 14:00" />
        <Big label="Vârful nopții" value={num(fc.peak.onSite)} sub={`oameni pe plajă la ${fc.peak.label}`} />
        <Big label="Au aplicația" value={num(fc.app)} sub={`${pct(fc.app / fc.scanned)} din cei de pe plajă`} />
        <Big label="Au harta pornită" value={num(fc.mapOn)} sub={`${pct(MAP_SHARE)} din cei cu aplicația · anonim, pe zone`} />
      </section>

      <FestivalMap crowd={fc} />

      <p className="text-xs leading-relaxed text-muted">
        Cifrele pe zone sunt estimate: biletele scanate dau mărimea mulțimii, iar împărțirea pe zone pornește din cât atrage fiecare zonă la ora aceea și din
        harta nopții a celor {fc.real} oameni din demo care au pornit-o. Nimeni nu e urmărit pe nume.
      </p>
    </div>
  );
}

function Big({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-3xl bg-surface p-5">
      <div className="text-xs font-semibold uppercase tracking-widest text-muted">{label}</div>
      <div className="font-display mt-1 text-3xl font-black tabular-nums">{value}</div>
      <div className="mt-1 text-xs text-muted">{sub}</div>
    </div>
  );
}
