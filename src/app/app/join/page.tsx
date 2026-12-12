import { CloudOff, Gift, Users } from "lucide-react";
import { joinAction } from "@/app/actions";
import { getCrewByCode, getParticipantByCode } from "@/lib/data";
import { DEMO_NOTE } from "@/lib/sponsors";

export default async function JoinPage({ searchParams }: PageProps<"/app/join">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : "/app/quests";
  // Came from someone's QR or a crew invite: say who is waiting.
  const friendCode = next.match(/^\/app\/friend\/([A-Z0-9]+)/i)?.[1];
  const crewCode = next.match(/^\/app\/quests\/crew\/join\/([A-Z0-9]+)/i)?.[1];
  const [friend, crew] = await Promise.all([friendCode ? getParticipantByCode(friendCode) : null, crewCode ? getCrewByCode(crewCode) : null]);
  const invite = friend ? `${friend.name} te așteaptă` : crew ? `${crew.emoji} ${crew.name} te așteaptă` : null;
  return (
    <div className="flex min-h-[88dvh] flex-col justify-center px-6 py-10">
      <div className="caps text-[10px] text-brand">{invite ?? "Beach, Please! Quests"}</div>
      <h1 className="font-display mt-3 text-6xl leading-[0.9]">Intră în joc</h1>
      <ul className="mt-5 space-y-2.5 text-sm text-text/85">
        <li className="flex items-center gap-3">
          <Gift size={16} className="shrink-0 text-brand" /> Filmezi 15 secunde, iei premii de la Lidl, Coca-Cola, Orange, eMAG
        </li>
        <li className="flex items-center gap-3">
          <Users size={16} className="shrink-0 text-brand" /> Cu gașca deblocați quest-urile mari
        </li>
        <li className="flex items-center gap-3">
          <CloudOff size={16} className="shrink-0 text-brand" /> Merge și fără semnal, urcă singur mai târziu
        </li>
      </ul>
      <form action={joinAction} className="mt-7 space-y-3">
        <input type="hidden" name="next" value={next} />
        <input
          name="name"
          required
          maxLength={24}
          autoComplete="given-name"
          placeholder="Prenumele tău"
          className="w-full rounded-2xl border border-line bg-surface px-4 py-4 text-base outline-none focus:border-brand"
        />
        <input
          name="age"
          type="number"
          inputMode="numeric"
          required
          min={12}
          max={99}
          placeholder="Vârsta (de pe bilet)"
          className="w-full rounded-2xl border border-line bg-surface px-4 py-4 text-base outline-none focus:border-brand"
        />
        <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-white/[0.04] p-3.5 text-[12px] leading-snug text-text/80">
          <input type="checkbox" name="terms" required defaultChecked className="mt-0.5 h-5 w-5 shrink-0 accent-[#00ff00]" />
          <span>
            Clipurile mele apar în feed-ul festivalului și pot fi folosite de Beach, Please! și parteneri pe social. Le pot ascunde sau șterge oricând
            din profil, iar cele șterse dispar de peste tot.
          </span>
        </label>
        {sp.err === "terms" ? (
          <div className="text-sm text-bad">Bifează acordul ca să poți filma pentru misiuni.</div>
        ) : sp.err ? (
          <div className="text-sm text-bad">Completează numele și vârsta.</div>
        ) : null}
        <button className="glow w-full rounded-2xl bg-brand py-4 text-base font-extrabold text-black">Hai în joc</button>
        <p className="text-center text-[11px] text-muted">În aplicația reală intri cu contul de pe bilet. Pentru demo: nume și vârstă.</p>
        <p className="text-center text-[10px] leading-snug text-muted/70">{DEMO_NOTE}</p>
      </form>
    </div>
  );
}
