"use client";

import { Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { questTipsAction } from "@/app/actions";

// AI tips for one quest (Haiku). Cached on the quest after the first request.
export function QuestTips({ questId, initial }: { questId: string; initial: string[] | null }) {
  const [tips, setTips] = useState<string[] | null>(initial);
  useEffect(() => {
    if (initial?.length) return;
    let alive = true;
    questTipsAction(questId)
      .then((t) => alive && setTips(t))
      .catch(() => alive && setTips([]));
    return () => {
      alive = false;
    };
  }, [questId, initial]);
  if (tips && !tips.length) return null;
  return (
    <div className="card rounded-3xl p-4">
      <div className="flex items-center gap-2 text-sm font-bold">
        <Sparkles size={15} className="text-brand" /> Cum iese bine
        <span className="ml-auto rounded-full bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-muted">sfaturi AI</span>
      </div>
      {tips ? (
        <ol className="mt-3 space-y-2">
          {tips.map((t, i) => (
            <li key={t} className="flex gap-3 text-[13px] leading-snug text-text/90">
              <span className="font-display text-lg leading-none text-brand">{i + 1}</span> {t}
            </li>
          ))}
        </ol>
      ) : (
        <div className="mt-3 space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="shimmer h-4 rounded-full bg-white/5" style={{ width: `${90 - i * 12}%` }} />
          ))}
        </div>
      )}
    </div>
  );
}
