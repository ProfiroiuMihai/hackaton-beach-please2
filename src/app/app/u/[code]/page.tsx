import { ArrowLeft, Flame, Lock } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { NightMap } from "@/components/night-map";
import { getClips, getFriends, getMyCrew, getParticipantByCode, getParticipantStats, getTrail } from "@/lib/data";
import { getParticipant } from "@/lib/session";
import { STATUS_LABEL } from "@/lib/ui";
import { concertsSeen, project, stops } from "@/lib/venue";

// Someone's public Beach, Please! profile: what they chose to show.
export default async function ProfilePage({ params }: PageProps<"/app/u/[code]">) {
  const { code } = await params;
  const [p, me] = await Promise.all([getParticipantByCode(code), getParticipant()]);
  const mine = new Set([...(me?.going ?? []), ...(me?.fav_artists ?? [])]);
  const common = new Set(me && p && me.id !== p.id ? p.going.filter((a) => mine.has(a)) : []);
  if (!p) notFound();
  const [crew, stats, clips, friends, trail] = await Promise.all([
    getMyCrew(p.crew_id),
    getParticipantStats(p.id),
    getClips({ participantId: p.id, profile: true, meId: me?.id }),
    getFriends(p.id),
    getTrail(p.id),
  ]);
  const isMe = me?.id === p.id;
  const isFriend = isMe || friends.some((f) => f.id === me?.id);
  const mapped = project(trail);
  const st = stops(mapped);
  const seen = concertsSeen(st);
  const status = p.status ? STATUS_LABEL[p.status] : null;
  const shown = clips.filter((c) => c.participantId === p.id);

  return (
    <div className="px-5 pt-[max(env(safe-area-inset-top),1rem)]">
      <Link href={isMe ? "/app/me" : "/app/quests/feed"} aria-label="Înapoi" className="grid h-10 w-10 place-items-center rounded-full bg-white/10">
        <ArrowLeft size={18} />
      </Link>
      <div className="mt-4 flex flex-col items-center text-center">
        <div className="font-display grid h-24 w-24 place-items-center rounded-full text-5xl text-black" style={{ background: p.avatar_color }}>
          {p.name[0]}
        </div>
        <h1 className="font-display mt-3 text-5xl leading-none">{p.name}</h1>
        <div className="mt-3 flex flex-wrap justify-center gap-1.5 text-xs font-semibold">
          {crew && (
            <span className="rounded-full bg-white/10 px-3 py-1">
              {crew.emoji} {crew.name}
            </span>
          )}
          {status && (
            <span className="rounded-full bg-white/10 px-3 py-1">
              {status.emoji} {status.text}
            </span>
          )}
        </div>
        <div className="mt-5 grid w-full grid-cols-3 gap-2">
          <Stat v={stats.confirmed + stats.provisional} l="puncte" />
          <Stat v={stats.fires} l="🔥 primite" />
          <Stat v={friends.length} l="prieteni" />
        </div>
        {!isMe && !isFriend && me && (
          <Link href={`/app/friend/${p.code}`} className="glow mt-4 w-full rounded-2xl bg-brand py-3.5 font-extrabold text-black">
            Devenim prieteni
          </Link>
        )}
        {!isMe && isFriend && <div className="mt-4 w-full rounded-2xl bg-brand/10 py-3 text-sm font-bold text-brand">Sunteți prieteni ✓</div>}
      </div>

      {(p.going.length > 0 || p.fav_artists.length > 0) && (
        <section className="mt-6 space-y-3">
          {p.going.length > 0 && (
            <div className="card rounded-3xl p-4">
              <div className="caps mb-2 text-[10px] text-muted">Merge la</div>
              <div className="flex flex-wrap gap-1.5">
                {p.going.map((a) => (
                  <span
                    key={a}
                    className={`rounded-full px-3 py-1.5 text-[13px] font-semibold ${common.has(a) ? "bg-brand text-black" : "bg-white/[0.08]"}`}
                  >
                    {common.has(a) && "🤝 "}
                    {a}
                  </span>
                ))}
              </div>
              {common.size > 0 && (
                <p className="mt-2.5 text-[12px] text-muted">
                  <b className="text-brand">Și tu</b> ai {[...common].join(", ")} pe listă. Vă vedeți acolo?
                </p>
              )}
            </div>
          )}
          {p.fav_artists.length > 0 && (
            <div className="card rounded-3xl p-4">
              <div className="caps mb-2 text-[10px] text-muted">Artiști preferați</div>
              <div className="flex flex-wrap gap-1.5">
                {p.fav_artists.map((a) => (
                  <span key={a} className="rounded-full bg-brand-2/15 px-3 py-1.5 text-[13px] font-semibold text-brand-2">
                    {a}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {seen.length > 0 && (
        <section className="mt-6">
          <h2 className="font-heavy mb-3 text-sm">A fost aseară la</h2>
          <div className="flex flex-wrap gap-1.5">
            {seen.map((c) => (
              <span key={c.artist} className="rounded-full bg-brand-2/20 px-3 py-1 text-xs font-bold text-brand-2">
                🎤 {c.artist} · {c.time}
              </span>
            ))}
          </div>
          {isFriend && mapped.length > 1 ? (
            <NightMap points={mapped} stops={st} className="mt-3 aspect-[360/520]" />
          ) : (
            <div className="card mt-3 flex items-center gap-2 rounded-2xl p-3 text-xs text-muted">
              <Lock size={13} /> Traseul nopții îl văd doar prietenii.
            </div>
          )}
        </section>
      )}

      <section className="mt-6">
        <h2 className="font-heavy mb-3 text-sm">Clipuri</h2>
        {shown.length ? (
          <div className="grid grid-cols-3 gap-2">
            {shown.map((c) => (
              <Link key={c.id} href={`/app/quests/feed?clip=${c.id}`} className="relative aspect-[9/16] overflow-hidden rounded-2xl bg-surface-2">
                {c.poster && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.poster} alt="" className="h-full w-full object-cover" />
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 p-1.5 text-[10px] font-bold">
                  <span className="flex items-center gap-1">
                    <Flame size={10} className="text-[#ff7a00]" /> {c.fires} · {c.questEmoji}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="card rounded-3xl p-5 text-center text-sm text-muted">
            {isMe ? (
              <>
                Alege din <Link href="/app/me" className="text-brand">profil</Link> ce clipuri apar aici: „Pe profil”.
              </>
            ) : stats.clips.length ? (
              `${p.name} n-a pus încă clipuri pe profil. Le găsești în feed.`
            ) : (
              `${p.name} n-a filmat încă nimic.`
            )}
          </div>
        )}
      </section>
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
