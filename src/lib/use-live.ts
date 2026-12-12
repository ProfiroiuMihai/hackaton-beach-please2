"use client";

import { useEffect, useState } from "react";

export type LiveData = {
  leaderboard: { id: string; name: string; color: string; points: number; clips: number; code?: string; crew?: string | null }[];
  totals: { participants: number; submitted: number; approved: number; pending: number; rejected: number; fires?: number; offline?: number };
  variants: { id: string; label: string; likes: number; views: number; avgWatch: number; score: number }[];
  at: number;
};

// Polls /api/live so leaderboards and vote counts move on screen during the demo.
export function useLive(brand?: string, everyMs = 2500, initial?: LiveData | null) {
  const [data, setData] = useState<LiveData | null>(initial ?? null);
  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch(`/api/live${brand ? `?brand=${brand}` : ""}`, { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => alive && setData(d))
        .catch(() => {});
    load();
    const id = window.setInterval(load, everyMs);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, [brand, everyMs]);
  return data;
}
