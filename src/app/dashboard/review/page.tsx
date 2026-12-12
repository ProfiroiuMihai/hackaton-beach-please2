import { BestPicks, type BestCandidate, type BestQuest } from "@/components/best-picks";
import { ClipGallery, type GalleryClip, type GalleryQuest } from "@/components/clip-gallery";
import { AI_MODEL_NAME } from "@/lib/ai";
import { getBoard } from "@/lib/board";
import { bestPrize } from "@/lib/festival";
import { getScope } from "@/lib/scope";
import { num } from "@/lib/triage";

export default async function ClipsPage() {
  const { role, brand, brandId } = await getScope();
  const { items, perQuest, totals } = await getBoard(brandId);

  const clips: GalleryClip[] = items.map((c) => ({
    id: c.id,
    url: c.url,
    poster: c.poster,
    frames: c.frames,
    questId: c.questId,
    questTitle: c.questTitle,
    questEmoji: c.questEmoji,
    participantName: c.participantName,
    people: c.people.length,
    duration: c.duration,
    isSeed: c.isSeed,
    facts: c.facts,
  }));
  // Brand challenges first, then the festival's own.
  const quests: GalleryQuest[] = [...perQuest]
    .sort((a, b) => Number(a.quest.brand.is_festival) - Number(b.quest.brand.is_festival))
    .map((p) => ({
      id: p.quest.id,
      title: p.quest.title,
      emoji: p.quest.emoji,
      lanes: p.total.lanes,
      sponsor: p.quest.brand.is_festival ? "Festivalul" : p.quest.brand.name,
    }));

  // Challenges whose grand prize the sponsor picks, and the accepted clips to pick from.
  const best: BestQuest[] = perQuest.flatMap(({ quest }) => {
    const b = bestPrize(quest);
    return b ? [{ id: quest.id, title: quest.title, emoji: quest.emoji, prize: b.prize, winners: b.winners, picked: b.picked, who: b.who }] : [];
  });
  const candidates: BestCandidate[] = items
    .filter((c) => c.status === "approved" && best.some((q) => q.id === c.questId))
    .map((c) => ({
      id: c.id,
      questId: c.questId,
      url: c.url,
      poster: c.poster,
      name: c.participantName,
      people: c.people.length,
      score: c.facts.score,
      quality: c.facts.quality.overall,
      summary: c.summary,
    }));

  return (
    <div className="space-y-6">
      <header>
        <div className="text-xs font-semibold uppercase tracking-widest text-muted">Clipuri · {role === "sponsor" ? brand?.name : "Organizator"}</div>
        <h1 className="font-display mt-1 text-3xl font-black">
          {num(totals.clips)} clipuri, <span className="text-ok">{num(totals.lanes.post)}</span> gata de postat
        </h1>
        <p className="mt-2 max-w-3xl text-muted">
          Fiecare clip e verificat automat de AI în câteva secunde, când ajunge: produsul în cadru, tema provocării, calitatea, siguranța. Primește un scor și
          locurile unde merge. Un om se uită doar la cele „de confirmat”: {num(totals.lanes.review)} acum, cam 5 secunde fiecare.
        </p>
      </header>
      <BestPicks quests={best} clips={candidates} />
      <ClipGallery clips={clips} quests={quests} model={AI_MODEL_NAME} bySponsor={role === "admin"} />
    </div>
  );
}
