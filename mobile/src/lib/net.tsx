import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import { useNetworkState } from "expo-network";
import { router } from "expo-router";
import { CheckCircle2, CloudOff } from "lucide-react-native";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Animated, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { T } from "@/components/ui";
import { C } from "@/theme";
import { act } from "./api";
import { outbox, trailQueue, type OutboxItem } from "./outbox";
import { useSession } from "./session";
import { uploadClip } from "./upload";

// Same job as the web app's OfflineProvider: clips filmed without signal wait on the phone and
// go up on their own once there is signal; the night map collects GPS points while tracking is on.

type Net = {
  online: boolean;
  simulated: boolean;
  setSimulated: (on: boolean) => void;
  queue: OutboxItem[];
  syncing: { done: number; total: number } | null;
  enqueue: (item: OutboxItem) => Promise<void>;
  flush: () => void;
  // bumps after clips were uploaded, so screens can reload
  synced: number;
};

const Ctx = createContext<Net | null>(null);
export const useNet = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error("useNet outside NetProvider");
  return v;
};

const SIM = "fq_sim_offline";

export function NetProvider({ children }: { children: React.ReactNode }) {
  const { me } = useSession();
  const signedIn = Boolean(me);
  const tracking = Boolean(me?.tracking);
  const net = useNetworkState();
  const [simulated, setSim] = useState(false);
  // Unknown counts as online; the upload itself fails if there is no signal.
  const realOnline = net.isConnected !== false && net.isInternetReachable !== false;
  const online = realOnline && !simulated;
  const [queue, setQueue] = useState<OutboxItem[]>([]);
  const [syncing, setSyncing] = useState<{ done: number; total: number } | null>(null);
  const [done, setDone] = useState<{ count: number; points: number } | null>(null);
  const [synced, setSynced] = useState(0);
  const busy = useRef(false);

  const reload = useCallback(async () => setQueue(await outbox.all().catch(() => [])), []);

  useEffect(() => {
    AsyncStorage.getItem(SIM).then((v) => setSim(v === "1"));
    outbox
      .all()
      .then(setQueue)
      .catch(() => {});
  }, []);

  const setSimulated = useCallback((on: boolean) => {
    setSim(on);
    if (on) AsyncStorage.setItem(SIM, "1");
    else AsyncStorage.removeItem(SIM);
  }, []);

  const flush = useCallback(async () => {
    if (busy.current || !signedIn || !online) return;
    const items = await outbox.all().catch(() => [] as OutboxItem[]);
    if (items.length) {
      busy.current = true;
      setSyncing({ done: 0, total: items.length });
      let count = 0;
      let points = 0;
      for (const item of items) {
        try {
          const { videoPath, framePaths } = await uploadClip({ videoUri: item.videoUri, ext: item.ext, frameUris: item.frameUris });
          await act("submit", { questId: item.questId, videoPath, framePaths, duration: item.duration, people: item.people, others: item.others, offline: true });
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
        setDone({ count, points });
        setSynced((n) => n + 1);
        setTimeout(() => setDone(null), 5000);
      }
    }
    const pts = await trailQueue.all();
    if (pts.length) {
      try {
        await act("addTrail", { points: pts });
        await trailQueue.clear();
      } catch {}
    }
  }, [online, reload, signedIn]);

  const enqueue = useCallback(
    async (item: OutboxItem) => {
      await outbox.add(item);
      await reload();
    },
    [reload],
  );

  // Upload whatever waits as soon as there is signal, and every minute after.
  useEffect(() => {
    if (!online) return;
    const first = setTimeout(flush, 0);
    const id = setInterval(flush, 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [online, flush]);

  // Night map: a point when someone moved ~25 m or a minute passed.
  useEffect(() => {
    if (!tracking || !signedIn) return;
    let sub: Location.LocationSubscription | null = null;
    let stopped = false;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted" || stopped) return;
      sub = await Location.watchPositionAsync({ accuracy: Location.Accuracy.High, distanceInterval: 25, timeInterval: 60_000 }, (pos) => {
        trailQueue.push({ lat: pos.coords.latitude, lng: pos.coords.longitude, at: new Date(pos.timestamp).toISOString() });
      });
      if (stopped) sub.remove();
    })();
    return () => {
      stopped = true;
      sub?.remove();
    };
  }, [tracking, signedIn]);

  return (
    <Ctx.Provider value={{ online, simulated, setSimulated, queue, syncing, enqueue, flush, synced }}>
      {children}
      <NetBar online={online} queued={queue.length} syncing={syncing} done={done} />
    </Ctx.Provider>
  );
}

function NetBar({
  online,
  queued,
  syncing,
  done,
}: {
  online: boolean;
  queued: number;
  syncing: { done: number; total: number } | null;
  done: { count: number; points: number } | null;
}) {
  const insets = useSafeAreaInsets();
  const y = useState(() => new Animated.Value(-80))[0];
  const show = !online || Boolean(syncing) || Boolean(done);
  useEffect(() => {
    Animated.spring(y, { toValue: show ? 0 : -80, useNativeDriver: true, damping: 18 }).start();
  }, [show, y]);

  let body: React.ReactNode = null;
  if (!online)
    body = (
      <Pressable onPress={() => router.navigate("/me")} style={[bar, { backgroundColor: "#2a2206", borderColor: "rgba(255,201,77,0.3)" }]}>
        <CloudOff size={14} color={C.wait} />
        <T v="semibold" size={12} color={C.wait}>
          Fără semnal · {queued ? `${queued} ${queued === 1 ? "clip așteaptă" : "clipuri așteaptă"} pe telefon` : "merge și așa"}
        </T>
      </Pressable>
    );
  else if (syncing)
    body = (
      <View style={[bar, { backgroundColor: "#06260a", borderColor: "rgba(0,255,0,0.3)" }]}>
        <ActivityIndicator size="small" color={C.brand} />
        <T v="semibold" size={12} color={C.brand}>
          Ai semnal. Urcăm clipurile: {syncing.done} din {syncing.total}
        </T>
      </View>
    );
  else if (done)
    body = (
      <View style={[bar, { backgroundColor: C.brand, borderColor: C.brand }]}>
        <CheckCircle2 size={14} color="#000" />
        <T v="bold" size={12} color="#000">
          {done.count} {done.count === 1 ? "clip urcat" : "clipuri urcate"} · +{done.points} puncte
        </T>
      </View>
    );

  return (
    <Animated.View
      pointerEvents="box-none"
      style={{ position: "absolute", left: 0, right: 0, top: Math.max(insets.top, 8), alignItems: "center", zIndex: 50, transform: [{ translateY: y }] }}
    >
      {body}
    </Animated.View>
  );
}

const bar = {
  flexDirection: "row" as const,
  alignItems: "center" as const,
  gap: 8,
  borderRadius: 999,
  paddingHorizontal: 14,
  paddingVertical: 8,
  borderWidth: 1,
};
