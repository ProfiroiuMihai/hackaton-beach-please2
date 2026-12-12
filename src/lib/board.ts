import "server-only";
import { clipFacts, countLanes, type ClipFacts } from "./clip-facts";
import { getClips, getQuests, type Clip, type QuestCard } from "./data";
import { baseline, sumFunnels, withReal, type Funnel } from "./reach";
import { keyElements } from "./triage";
import { pathOf, readOf } from "./triage-cache";

export type BoardClip = Clip & { facts: ClipFacts };
export type QuestReach = { quest: QuestCard; total: Funnel };

// Everything the brand dashboard shows, from one read of the database: every clip with what the
// automatic check made of it, and each challenge's funnel (festival baseline + real activity).
export async function getBoard(brandId?: string) {
  const [quests, clips] = await Promise.all([getQuests({ brandId }), getClips({ brandId })]);
  const brandNeeded = new Map(quests.map((q) => [q.id, keyElements(q).some((e) => e.brand) || Boolean(q.verify_rules?.brand)]));
  const items: BoardClip[] = clips.map((c) => ({
    ...c,
    facts: clipFacts({
      id: c.id,
      status: c.status,
      score: c.score,
      reason: c.reason,
      summary: c.summary,
      checks: c.checks,
      read: readOf(pathOf(c.url)),
      brandNeeded: brandNeeded.get(c.questId) ?? false,
    }),
  }));
  const now = Date.now();
  const perQuest: QuestReach[] = quests.map((quest) => {
    const mine = items.filter((i) => i.questId === quest.id);
    const real = { people: new Set(mine.flatMap((i) => i.people)).size, clips: mine.length, lanes: countLanes(mine.map((i) => i.facts.lane)) };
    return { quest, total: withReal(baseline(quest, now), real) };
  });
  return { quests, items, perQuest, totals: sumFunnels(perQuest.map((p) => p.total)) };
}
