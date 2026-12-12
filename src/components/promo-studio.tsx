"use client";

import { motion } from "motion/react";
import { Crown, Eye, Flame, Loader2, Percent, Wand2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { generatePromosAction } from "@/app/actions";
import { useLive } from "@/lib/use-live";
import { MontagePlayer, type MontageClip } from "./montage-player";
import { num } from "@/lib/triage";
import { plural } from "@/lib/ui";

type V = {
  id: string;
  label: string;
  hook: string;
  caption: string | null;
  style: string;
  likes: number;
  views: number;
  rate: number;
  score: number;
  clips: MontageClip[];
};

export function PromoStudio({
  brandId,
  brandSlug,
  brandName,
  brandColor,
  approvedCount,
  variants,
}: {
  brandId: string;
  brandSlug: string;
  brandName: string;
  brandColor: string;
  approvedCount: number;
  variants: V[];
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const live = useLive(brandSlug, 2000);
  const stats = new Map((live?.variants ?? variants).map((v) => [v.id, v]));
  const merged = variants.map((v) => ({ ...v, ...(stats.get(v.id) ?? {}) }));
  const best = merged.reduce<V | null>((a, v) => (v.views > 0 && (!a || v.score > a.score) ? v : a), null);
  const totalViews = merged.reduce((a, v) => a + v.views, 0);

  const generate = () =>
    start(async () => {
      await generatePromosAction(brandId);
      router.refresh();
    });

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-4">
        <button onClick={generate} disabled={pending} className="flex items-center gap-2 rounded-full bg-brand px-5 py-3 text-sm font-bold text-black glow disabled:opacity-60">
          {pending ? <Loader2 size={16} className="animate-spin" /> : <Wand2 size={16} />}
          {pending ? "AI-ul montează…" : variants.length ? "Montează din nou" : "Montează 3 variante"}
        </button>
        <span className="text-sm text-muted">{plural(approvedCount, "clip aprobat disponibil", "clipuri aprobate disponibile")}</span>
        {totalViews > 0 && (
          <span className="ml-auto flex items-center gap-2 rounded-full bg-surface px-4 py-2 text-sm">
            <span className="h-2 w-2 animate-pulse rounded-full bg-bad" /> {num(totalViews)} vizionări în feed
          </span>
        )}
      </div>

      {variants.length === 0 && !pending && (
        <div className="mt-6 grid min-h-64 place-items-center rounded-3xl border border-dashed border-line text-sm text-muted">
          Apasă „Montează 3 variante”.
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {merged.map((v) => {
          const winner = best?.id === v.id;
          return (
            <motion.div layout key={v.id} className={`rounded-3xl bg-surface p-4 ${winner ? "ring-2 ring-brand-2" : ""}`}>
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <div className="font-display text-xl font-black">Varianta {v.label}</div>
                  <div className="text-xs capitalize text-muted">{v.style}</div>
                </div>
                {winner && (
                  <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="flex items-center gap-1 rounded-full bg-brand-2 px-3 py-1 text-xs font-bold text-black">
                    <Crown size={14} /> Câștigă
                  </motion.span>
                )}
              </div>
              <MontagePlayer className="aspect-[9/16] w-full" clips={v.clips} hook={v.hook} brandName={brandName} brandColor={brandColor} beatsPerCut={2} />
              {v.caption && <p className="mt-3 text-sm text-text/80">{v.caption}</p>}
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <Stat icon={<Flame size={14} />} value={v.likes} label="🔥 în feed" />
                <Stat icon={<Eye size={14} />} value={num(v.views)} label="vizionări" />
                <Stat icon={<Percent size={14} />} value={v.rate.toFixed(1).replace(".", ",")} label="🔥 la 100" />
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: number | string; label: string }) {
  return (
    <div className="rounded-xl bg-surface-2 py-2">
      <motion.div key={String(value)} initial={{ scale: 1.3 }} animate={{ scale: 1 }} className="flex items-center justify-center gap-1 font-display text-lg font-black">
        {icon} {value}
      </motion.div>
      <div className="text-[10px] text-muted">{label}</div>
    </div>
  );
}
