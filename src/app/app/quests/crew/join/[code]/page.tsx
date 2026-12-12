import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { JoinCrewButton } from "@/components/join-crew-button";
import { getCrewByCode, getCrews } from "@/lib/data";
import { getParticipant } from "@/lib/session";

// Where a crew's QR code or shared link lands.
export default async function JoinCrewPage({ params }: PageProps<"/app/quests/crew/join/[code]">) {
  const { code } = await params;
  const me = await getParticipant();
  if (!me) redirect(`/app/join?next=/app/quests/crew/join/${code}`);
  const found = await getCrewByCode(code);
  if (!found) notFound();
  const crew = (await getCrews()).find((c) => c.id === found.id);
  const already = me.crew_id === found.id;
  return (
    <div className="flex min-h-[80dvh] flex-col items-center justify-center px-6 text-center">
      <span className="grid h-24 w-24 place-items-center rounded-[32px] text-6xl" style={{ background: `${found.color}33` }}>
        {found.emoji}
      </span>
      <div className="caps mt-6 text-[10px] text-muted">Ești invitat în</div>
      <h1 className="font-display mt-1 text-5xl leading-none">{found.name}</h1>
      <div className="mt-4 flex -space-x-2">
        {(crew?.members ?? []).slice(0, 6).map((m) => (
          <span key={m.id} className="grid h-10 w-10 place-items-center rounded-full text-sm font-black text-black ring-2 ring-bg" style={{ background: m.color }}>
            {m.name[0]}
          </span>
        ))}
      </div>
      <p className="mt-3 text-sm text-muted">{crew ? `${crew.members.length} oameni · ${crew.points} puncte` : "Gașcă nouă"}</p>
      <div className="mt-8 w-full max-w-xs">
        {already ? (
          <Link href="/app/quests/crew" className="glow block rounded-2xl bg-brand py-4 font-extrabold text-black">
            Ești deja în gașcă →
          </Link>
        ) : (
          <JoinCrewButton code={found.code} hasCrew={Boolean(me.crew_id)} />
        )}
      </div>
    </div>
  );
}
