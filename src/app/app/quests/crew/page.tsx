import { ChevronRight, Flame, Plus, Smartphone } from "lucide-react";
import Link from "next/link";
import { AiPick } from "@/components/ai-pick";
import { AddToCrew, CrewInvite, CrewSetup, LeaveCrew } from "@/components/crew-setup";
import { QuestsNav } from "@/components/quests-nav";
import { getClips, getCrews, getFriends } from "@/lib/data";
import { getParticipant } from "@/lib/session";

export default async function CrewPage({ searchParams }: PageProps<"/app/quests/crew">) {
  const sp = await searchParams;
  const welcome = sp.welcome === "1";
  const next = typeof sp.next === "string" && sp.next.startsWith("/") ? sp.next : "/app/quests";
  const me = await getParticipant();

  if (!me)
    return (
      <div className="px-5 pt-[max(env(safe-area-inset-top),1.5rem)]">
        <h1 className="font-display text-5xl">Gașca</h1>
        <div className="mt-4">
          <QuestsNav />
        </div>
        <div className="card mt-6 rounded-3xl p-6 text-center">
          <div className="text-5xl">🤝</div>
          <p className="mt-3 text-sm text-muted">Intră în joc, fă-ți gașca și apropiați telefoanele ca să vă adăugați.</p>
          <Link href="/app/join?next=/app/quests/crew" className="glow mt-5 inline-block rounded-2xl bg-brand px-6 py-3.5 font-extrabold text-black">
            Intră în joc
          </Link>
        </div>
      </div>
    );

  const [crews, friends] = await Promise.all([getCrews(), getFriends(me.id)]);
  const crew = crews.find((c) => c.id === me.crew_id) ?? null;
  const clips = crew ? (await getClips({ crewId: crew.id, limit: 24 })).filter((c) => c.status !== "rejected").slice(0, 12) : [];
  const crewFires = clips.reduce((a, c) => a + c.fires, 0);
  const memberIds = new Set(crew?.members.map((m) => m.id));

  return (
    <div>
      <header className="px-5 pb-4 pt-[max(env(safe-area-inset-top),1.5rem)]">
        {welcome ? (
          <>
            <div className="flex items-center justify-between">
              <div className="caps text-[10px] text-brand">Bun venit, {me.name}</div>
              <Link href={next} className="text-xs font-bold text-muted">
                {crew ? "Gata →" : "Sari peste"}
              </Link>
            </div>
            <h1 className="font-display mt-3 text-5xl leading-[0.9]">{crew ? "Gașca e gata" : "Ai venit cu gașca?"}</h1>
            <p className="mt-2 text-sm text-muted">
              {crew
                ? "Adaugă-ți prietenii: apropiați telefoanele sau trimite-le codul. Fiecare om în plus deblochează quest-uri mai mari."
                : "Cu gașca deblocați quest-urile mari, iar punctele ajung la toți cei din clip."}
            </p>
          </>
        ) : (
          <>
            <h1 className="font-display text-5xl">Gașca</h1>
            <div className="mt-4">
              <QuestsNav />
            </div>
          </>
        )}
      </header>

      <div className="space-y-4 px-5">
        {crew ? (
          <>
            <div className="relative overflow-hidden rounded-[28px] p-5" style={{ background: `linear-gradient(150deg, ${crew.color}33, #0c0d0c 70%)` }}>
              <div className="flex items-center gap-4">
                <span className="grid h-16 w-16 place-items-center rounded-2xl bg-black/30 text-4xl">{crew.emoji}</span>
                <div className="min-w-0">
                  <div className="font-display text-4xl leading-none">{crew.name}</div>
                  <div className="mt-1.5 text-xs text-text/75">
                    locul {crew.rank} din {crews.length} · {crew.points} pct · {crewFires} 🔥
                  </div>
                </div>
              </div>
              <div className="mt-5 grid grid-cols-4 gap-2">
                {crew.members.map((m) => (
                  <Link key={m.id} href={m.id === me.id ? "/app/me" : `/app/u/${m.code}`} className="flex flex-col items-center gap-1">
                    <span className="font-display grid h-14 w-14 place-items-center rounded-full text-2xl text-black" style={{ background: m.color }}>
                      {m.name[0]}
                    </span>
                    <span className="w-full truncate text-center text-[11px] font-semibold">{m.id === me.id ? "Tu" : m.name}</span>
                  </Link>
                ))}
                <Link href="/app/quests/crew/connect" className="flex flex-col items-center gap-1">
                  <span className="grid h-14 w-14 place-items-center rounded-full border-2 border-dashed border-white/30 text-white/80">
                    <Plus size={22} />
                  </span>
                  <span className="text-[11px] font-semibold text-muted">Adaugă</span>
                </Link>
              </div>
            </div>
            {welcome && (
              <Link href={next} className="glow block rounded-2xl bg-brand py-4 text-center font-extrabold text-black">
                Gata, la misiuni
              </Link>
            )}
            <AiPick size={crew.members.length} />
            <CrewInvite code={crew.code} name={crew.name} />
          </>
        ) : (
          <>
            <Link href="/app/quests/crew/connect" className="flex items-center gap-4 rounded-[28px] bg-brand p-5 text-black">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-black/15">
                <Smartphone size={26} />
              </span>
              <span className="flex-1">
                <span className="font-display block text-3xl leading-none">Apropie telefoanele</span>
                <span className="mt-1 block text-[13px] font-semibold opacity-75">Intri în gașca prietenului, sau îl adaugi în a ta</span>
              </span>
              <ChevronRight />
            </Link>
            <div className="caps pt-2 text-center text-[10px] text-muted">sau fă una nouă</div>
            <CrewSetup />
            {welcome && (
              <Link href={next} className="block py-3 text-center text-sm font-semibold text-muted">
                Mai târziu, merg singur →
              </Link>
            )}
          </>
        )}

        {clips.length > 0 && (
          <section className="pt-2">
            <h2 className="font-heavy mb-3 text-sm">Clipurile gaștii</h2>
            <div className="grid grid-cols-3 gap-2">
              {clips.map((c) => (
                <Link key={c.id} href={`/app/quests/feed?clip=${c.id}`} className="relative aspect-[9/16] overflow-hidden rounded-2xl bg-surface-2">
                  {c.poster && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.poster} alt="" className="h-full w-full object-cover" />
                  )}
                  {c.status === "pending" && <span className="caps absolute left-1.5 top-1.5 rounded-full bg-black/60 px-1.5 py-0.5 text-[8px] text-wait">în verificare</span>}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 p-1.5 text-[10px] font-bold">
                    <span className="flex items-center gap-1">
                      <Flame size={10} className="text-[#ff7a00]" /> {c.fires} · {c.questEmoji}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className="pt-2">
          <div className="mb-3 flex items-end justify-between">
            <h2 className="font-heavy text-sm">Prieteni de la festival</h2>
            <Link href="/app/quests/crew/connect" className="caps text-[10px] text-brand">
              + Prieten
            </Link>
          </div>
          {friends.length ? (
            <ul className="card divide-y divide-line rounded-3xl">
              {friends.map((f) => (
                <li key={f.id} className="flex items-center gap-3 px-4 py-3">
                  <Link href={`/app/u/${f.code}`} className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="grid h-9 w-9 place-items-center rounded-full text-sm font-black text-black" style={{ background: f.color }}>
                      {f.name[0]}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{f.name}</span>
                      <span className="text-[11px] text-muted">
                        {memberIds.has(f.id) ? "în gașca ta" : f.how === "tap" ? "v-ați apropiat telefoanele" : f.how === "qr" ? "prin cod" : "din gașcă"}
                      </span>
                    </span>
                  </Link>
                  {crew && !f.crew_id && <AddToCrew friendId={f.id} />}
                </li>
              ))}
            </ul>
          ) : (
            <Link href="/app/quests/crew/connect" className="card block rounded-3xl p-5 text-center text-sm text-muted">
              Încă niciun prieten nou. Apropie telefonul de al cuiva →
            </Link>
          )}
        </section>

        {crew && <LeaveCrew />}
      </div>
    </div>
  );
}
