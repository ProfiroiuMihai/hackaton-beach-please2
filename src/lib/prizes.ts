// Prize ladder logic, shared by server pages and client components.
// Points are never spent: each threshold you pass unlocks a prize you pick up at the sponsor's stand.
import type { Reward } from "./types";

export type Prize = Reward & { brand: { name: string; slug: string; color: string; is_festival: boolean } | null };

export function prizeState(catalog: Prize[], confirmed: number, provisional = 0) {
  const sorted = [...catalog].sort((a, b) => a.cost_points - b.cost_points);
  const unlocked = sorted.filter((p) => p.cost_points <= confirmed);
  const next = sorted.find((p) => p.cost_points > confirmed) ?? null;
  const prev = unlocked.at(-1)?.cost_points ?? 0;
  // Prizes that unlock as soon as the clips waiting for review pass.
  const afterReview = sorted.filter((p) => p.cost_points > confirmed && p.cost_points <= confirmed + provisional);
  return {
    unlocked,
    next,
    missing: next ? next.cost_points - confirmed : 0,
    progress: next ? Math.max(0, Math.min(1, (confirmed - prev) / (next.cost_points - prev))) : 1,
    afterReview,
  };
}

export const sponsorOf = (p: Prize) => (p.brand ? (p.brand.is_festival ? "Beach, Please!" : p.brand.name) : "Beach, Please!");
