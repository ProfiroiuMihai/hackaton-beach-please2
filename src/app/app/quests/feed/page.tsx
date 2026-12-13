import Link from "next/link";
import { FeedList } from "@/components/feed-list";
import { QuestsNav } from "@/components/quests-nav";
import { getClips, getFeed, getQuest } from "@/lib/data";
import { getParticipant } from "@/lib/session";

// The festival feed: clips people filmed for quests, most 🔥 first.
export default async function FeedPage({ searchParams }: PageProps<"/app/quests/feed">) {
  const sp = await searchParams;
  const sort = sp.sort === "new" ? "new" : "top";
  const questId = typeof sp.quest === "string" ? sp.quest : undefined;
  const clipId = typeof sp.clip === "string" ? sp.clip : undefined;
  const me = await getParticipant();
  const [clips, quest] = await Promise.all([getFeed({ sort, questId, meId: me?.id, limit: 40 }), questId ? getQuest(questId) : null]);
  // Opened from a thumbnail: start at that clip, even if it isn't in the public feed yet.
  const start = clipId ? clips.findIndex((c) => c.id === clipId) : -1;
  let items = start > 0 ? [...clips.slice(start), ...clips.slice(0, start)] : clips;
  if (clipId && start < 0) {
    const [extra] = await getClips({ ids: [clipId], meId: me?.id });
    // Hidden-from-feed clips open only for the people in them and their crew.
    const mine = me && (extra?.participantId === me.id || extra?.people.includes(me.id) || (me.crew_id && extra?.crewId === me.crew_id));
    if (extra && extra.status !== "rejected" && (extra.inFeed || mine)) items = [extra, ...clips];
  }
  const base = questId ? `/app/quests/feed?quest=${questId}&` : "/app/quests/feed?";

  return (
    <div className="absolute inset-0 z-10 bg-black unframed:fixed">
      <FeedList items={items} signedIn={Boolean(me)} meId={me?.id} />
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 px-4 pt-[max(env(safe-area-inset-top),0.75rem)]">
        <div className="pointer-events-auto">
          <QuestsNav floating />
        </div>
        <div className="pointer-events-auto mt-2 flex items-center justify-center gap-4 text-[13px] font-bold">
          <Link href={`${base}sort=top`} className={sort === "top" ? "text-white" : "text-white/55"}>
            🔥 Top azi
          </Link>
          <span className="h-3 w-px bg-white/30" />
          <Link href={`${base}sort=new`} className={sort === "new" ? "text-white" : "text-white/55"}>
            Cele mai noi
          </Link>
          {quest && (
            <Link href="/app/quests/feed" className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] backdrop-blur">
              {quest.emoji} {quest.title} ×
            </Link>
          )}
        </div>
      </div>
      {items.length === 0 && (
        <div className="absolute inset-0 grid place-items-center px-10 text-center text-sm text-muted">Încă niciun clip aici.</div>
      )}
    </div>
  );
}
