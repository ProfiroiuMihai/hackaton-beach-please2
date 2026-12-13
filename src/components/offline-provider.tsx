"use client";

import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, CloudOff, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { addTrailAction, submitClip } from "@/app/actions";
import { outbox, trailQueue, type OutboxItem } from "@/lib/outbox";
import { uploadClip } from "@/lib/upload";

type Queued = Omit<OutboxItem, "video" | "frames"> & { poster?: string };

type Net = {
  online: boolean;
  simulated: boolean;
  setSimulated: (on: boolean) => void;
  queue: Queued[];
  syncing: { done: number; total: number } | null;
  enqueue: (item: OutboxItem) => Promise<void>;
  flush: () => void;
};

const Ctx = createContext<Net | null>(null);
export const useNet = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error("useNet outside OfflineProvider");
  return v;
};

const SIM = "fq_sim_offline";
const simEvent = "fq-sim";

function subscribeOnline(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  window.addEventListener(simEvent, cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
    window.removeEventListener(simEvent, cb);
  };
}

export function OfflineProvider({ children, tracking, signedIn }: { children: React.ReactNode; tracking: boolean; signedIn: boolean }) {
  const router = useRouter();
  const realOnline = useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);
  const simulated = useSyncExternalStore(subscribeOnline, () => localStorage.getItem(SIM) === "1", () => false);
  const online = realOnline && !simulated;
  const [queue, setQueue] = useState<Queued[]>([]);
  const [syncing, setSyncing] = useState<{ done: number; total: number } | null>(null);
  const [synced, setSynced] = useState<{ count: number; points: number } | null>(null);
  const busy = useRef(false);

  const reload = useCallback(async () => {
    try {
      const items = await outbox.all();
      setQueue(items.map(({ video: _v, frames, ...rest }) => ({ ...rest, poster: frames[1] || frames[0] ? URL.createObjectURL(frames[1] ?? frames[0]) : undefined })));
    } catch {
      setQueue([]);
    }
  }, []);

  const setSimulated = useCallback((on: boolean) => {
    if (on) localStorage.setItem(SIM, "1");
    else localStorage.removeItem(SIM);
    window.dispatchEvent(new Event(simEvent));
  }, []);

  const flush = useCallback(async () => {
    if (busy.current || !signedIn) return;
    if (!navigator.onLine || localStorage.getItem(SIM) === "1") return;
    const items = await outbox.all().catch(() => [] as OutboxItem[]);
    if (items.length) {
      busy.current = true;
      setSyncing({ done: 0, total: items.length });
      let count = 0;
      let points = 0;
      for (const item of items) {
        try {
          const { videoPath, framePaths } = await uploadClip({ video: item.video, ext: item.ext, frames: item.frames });
          await submitClip({ questId: item.questId, videoPath, framePaths, duration: item.duration, people: item.people, others: item.others, offline: true });
          await outbox.remove(item.id);
          count++;
          points += item.points;
          setSyncing({ done: count, total: items.length });
        } catch {
          break; // signal dropped again; the rest waits
        }
      }
      busy.current = false;
      setSyncing(null);
      await reload();
      if (count) {
        setSynced({ count, points });
        router.refresh();
        setTimeout(() => setSynced(null), 5000);
      }
    }
    const pts = trailQueue.all();
    if (pts.length) {
      try {
        await addTrailAction(pts);
        trailQueue.clear();
      } catch {}
    }
  }, [reload, router, signedIn]);

  const enqueue = useCallback(
    async (item: OutboxItem) => {
      await outbox.add(item);
      await reload();
    },
    [reload],
  );

  // Load the queue, register the service worker.
  useEffect(() => {
    const t = window.setTimeout(reload, 0);
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    return () => window.clearTimeout(t);
  }, [reload]);

  // Upload whatever waits as soon as there is signal, and every minute after.
  useEffect(() => {
    if (!online) return;
    const first = window.setTimeout(flush, 0);
    const id = window.setInterval(flush, 60_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [online, flush]);

  // Night map: a point when someone moved ~25 m or a minute passed.
  useEffect(() => {
    if (!tracking || !signedIn || !("geolocation" in navigator)) return;
    let last: { lat: number; lng: number; t: number } | null = null;
    const id = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        const t = Date.now();
        const moved = last ? Math.hypot((lat - last.lat) * 111_000, (lng - last.lng) * 80_000) : Infinity;
        if (last && moved < 25 && t - last.t < 60_000) return;
        last = { lat, lng, t };
        trailQueue.push({ lat, lng, at: new Date(t).toISOString() });
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 30_000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [tracking, signedIn]);

  const value: Net = { online, simulated, setSimulated, queue, syncing, enqueue, flush };

  return (
    <Ctx.Provider value={value}>
      <NetBar online={online} queued={queue.length} syncing={syncing} synced={synced} />
      {children}
    </Ctx.Provider>
  );
}

function NetBar({
  online,
  queued,
  syncing,
  synced,
}: {
  online: boolean;
  queued: number;
  syncing: { done: number; total: number } | null;
  synced: { count: number; points: number } | null;
}) {
  let body: React.ReactNode = null;
  let key = "";
  if (!online) {
    key = "off";
    body = (
      <Link href="/app/me#pe-telefon" className="flex items-center gap-2 rounded-full bg-[#2a2206] px-3.5 py-2 text-[12px] font-semibold text-wait ring-1 ring-wait/30">
        <CloudOff size={14} />
        <span>Fără semnal · {queued ? `${queued} ${queued === 1 ? "clip așteaptă" : "clipuri așteaptă"} pe telefon` : "merge și așa"}</span>
      </Link>
    );
  } else if (syncing) {
    key = "sync";
    body = (
      <div className="flex items-center gap-2 rounded-full bg-[#06260a] px-3.5 py-2 text-[12px] font-semibold text-brand ring-1 ring-brand/30">
        <Loader2 size={14} className="animate-spin" /> Ai semnal. Urcăm clipurile: {syncing.done} din {syncing.total}
      </div>
    );
  } else if (synced) {
    key = "done";
    body = (
      <div className="flex items-center gap-2 rounded-full bg-brand px-3.5 py-2 text-[12px] font-bold text-black">
        <CheckCircle2 size={14} /> {synced.count} {synced.count === 1 ? "clip urcat" : "clipuri urcate"} · +{synced.points} puncte
      </div>
    );
  }
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-40 flex justify-center pt-[max(env(safe-area-inset-top),0.5rem)] unframed:fixed">
      <AnimatePresence>
        {body && (
          <motion.div key={key} initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -40, opacity: 0 }} className="pointer-events-auto">
            {body}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Keeps a copy of the pages someone may need without signal.
export function WarmCache({ urls }: { urls: string[] }) {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const send = () => navigator.serviceWorker.controller?.postMessage({ type: "warm", urls });
    navigator.serviceWorker.ready.then(send).catch(() => {});
  }, [urls]);
  return null;
}
