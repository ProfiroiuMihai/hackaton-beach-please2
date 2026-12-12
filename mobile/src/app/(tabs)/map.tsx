import { router, useLocalSearchParams, type Href } from "expo-router";
import { Route } from "lucide-react-native";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { ALL_ON, FestivalMap, LayerChips, QuestRow, SetRow, ZoneSheet, type MapFilter } from "@/components/festival-map";
import { NightReplay } from "@/components/night-replay";
import { Btn, Card, ErrorView, Loading, Screen, T } from "@/components/ui";
import { act, useApi } from "@/lib/api";
import { DAYS, FESTIVAL, nowPlaying, TONIGHT, type Slot } from "@/lib/festival";
import { useSession } from "@/lib/session";
import type { Participant, QuestCard } from "@/lib/types";
import type { TrailPoint, Zone } from "@/lib/venue";
import { comingUp, STAGE_ZONE, zoneById, zoneOfTarget } from "@/lib/zones-info";
import { C } from "@/theme";

type QuestsData = { quests: QuestCard[]; done?: string[] };
type ProfileData = { me: Participant | null; trail?: TrailPoint[] };
type Mode = "map" | "night";

const MODES: { id: Mode; label: string }[] = [
  { id: "map", label: "Harta" },
  { id: "night", label: "Noaptea ta" },
];

// The Map tab: the grounds with what is where ("Harta"), and last night played back ("Noaptea ta").
// /map?view=night opens straight on the replay (the join screen comes back here that way).
export default function MapScreen() {
  const session = useSession();
  const { view } = useLocalSearchParams<{ view?: string }>();
  const [mode, setMode] = useState<Mode>(view === "night" ? "night" : "map");
  // The tab stays mounted, so follow a later ?view= too.
  const [seenView, setSeenView] = useState(view);
  if (view !== seenView) {
    setSeenView(view);
    if (view === "night" || view === "map") setMode(view);
  }

  const quests = useApi<QuestsData>("quests");
  // Only fetched once someone opens "Noaptea ta".
  const profile = useApi<ProfileData>(session.me && mode === "night" ? "profile" : null);

  const [pulling, setPulling] = useState(false);
  const pull = async () => {
    setPulling(true);
    await Promise.all([quests.reload(), profile.reload()]);
    setPulling(false);
  };

  return (
    <Screen onRefresh={pull} refreshing={pulling}>
      <View style={s.modes} accessibilityRole="tablist">
        {MODES.map((m) => {
          const on = m.id === mode;
          return (
            <Pressable key={m.id} onPress={() => setMode(m.id)} accessibilityRole="tab" accessibilityState={{ selected: on }}>
              <T v="display" size={36} color={on ? C.text : "rgba(255,255,255,0.28)"}>
                {m.label}
              </T>
              <View style={[s.underline, on && { backgroundColor: C.brand }]} />
            </Pressable>
          );
        })}
      </View>
      <T v="caps" size={10} color={C.brand} style={{ marginTop: 8, paddingHorizontal: 20 }}>
        {mode === "map" ? `${FESTIVAL.place} · ${DAYS[TONIGHT - 1]?.label ?? ""} seara` : "Aseară, pas cu pas"}
      </T>

      {mode === "map" ? (
        <GroundsTab data={quests.data} failed={Boolean(quests.error)} />
      ) : (
        <View style={{ paddingHorizontal: 20, marginTop: 16 }}>
          <NightTab signedIn={Boolean(session.me)} data={profile.data} error={profile.error} reload={profile.reload} />
        </View>
      )}
    </Screen>
  );
}

// Live challenges by the place they happen; the ones with no fixed place go in `anywhere`.
function groupQuests(quests: QuestCard[]) {
  const at = new Map<string, QuestCard[]>();
  const anywhere: QuestCard[] = [];
  for (const q of quests) {
    if (q.status !== "live") continue;
    const zone = zoneOfTarget(q.target);
    if (zone) at.set(zone.id, [...(at.get(zone.id) ?? []), q]);
    else anywhere.push(q);
  }
  return { at, anywhere, live: quests.filter((q) => q.status === "live").length };
}

const stageZone = (slot: Slot) => zoneById(STAGE_ZONE[slot.stage]);

function GroundsTab({ data, failed }: { data: QuestsData | null; failed: boolean }) {
  const [filter, setFilter] = useState<MapFilter>(ALL_ON);
  // The sheet keeps its place while it fades out, so closing only flips `open`.
  const [sheet, setSheet] = useState<{ zone: Zone | null; open: boolean }>({ zone: null, open: false });
  const { at, anywhere, live } = useMemo(() => groupQuests(data?.quests ?? []), [data]);
  const done = useMemo(() => new Set(data?.done ?? []), [data]);

  const show = (zone: Zone | null) => {
    if (zone) setSheet({ zone, open: true });
  };

  return (
    <>
      <View style={{ marginTop: 16 }}>
        <LayerChips value={filter} onChange={setFilter} questCount={live} />
      </View>
      <View style={{ paddingHorizontal: 20, marginTop: 14 }}>
        <FestivalMap filter={filter} questsAt={at} selected={sheet.open ? sheet.zone?.id : null} onSelect={show} />
        <T size={12} color={C.muted} style={{ marginTop: 10 }}>
          {failed ? "Provocările nu s-au încărcat. Trage în jos ca să încerci din nou." : "Atinge un loc ca să vezi ce e acolo."}
        </T>
      </View>

      <View style={{ paddingHorizontal: 20, marginTop: 28 }}>
        <T v="heavy" size={22}>
          Acum și în curând
        </T>
        <Card style={s.list}>
          <SetRow slot={nowPlaying} live showStage onPress={() => show(stageZone(nowPlaying))} />
          {comingUp.map((slot) => (
            <SetRow key={`${slot.time}-${slot.artist}`} slot={slot} showStage onPress={() => show(stageZone(slot))} />
          ))}
        </Card>
      </View>

      {filter.quests && anywhere.length > 0 ? (
        <View style={{ paddingHorizontal: 20, marginTop: 28 }}>
          <T v="heavy" size={22}>
            Provocări oriunde
          </T>
          <T size={12} color={C.muted} style={{ marginTop: 4 }}>
            N-au un loc fix pe hartă: le faci pe unde ești.
          </T>
          <Card style={s.list}>
            {anywhere.map((q) => (
              <QuestRow key={q.id} q={q} sub={q.target?.zone} done={done.has(q.id)} onPress={() => router.push(`/quests/${q.id}`)} />
            ))}
          </Card>
        </View>
      ) : null}

      <ZoneSheet
        zone={sheet.zone}
        open={sheet.open}
        onClose={() => setSheet((cur) => ({ ...cur, open: false }))}
        quests={sheet.zone ? (at.get(sheet.zone.id) ?? []) : []}
        done={done}
      />
    </>
  );
}

// "Noaptea ta": the replay, or what to do when there is nothing to replay yet.
function NightTab({
  signedIn,
  data,
  error,
  reload,
}: {
  signedIn: boolean;
  data: ProfileData | null;
  error: Error | null;
  reload: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  if (!signedIn || (data && !data.me))
    return (
      <Card style={s.empty}>
        <T size={14} color={C.muted} style={{ lineHeight: 20 }}>
          Intră în joc și îți arătăm pe hartă pe unde ai umblat aseară: scene, standuri, concerte.
        </T>
        <Btn title="Intră în joc" href={`/join?next=${encodeURIComponent("/map?view=night")}` as Href} style={{ alignSelf: "flex-start" }} />
      </Card>
    );
  if (!data) return error ? <ErrorView error={error} onRetry={reload} /> : <Loading />;

  const trail = data.trail ?? [];
  if (trail.length < 2) {
    const demo = async () => {
      setBusy(true);
      setErr("");
      try {
        await act("demoNight");
        await reload();
      } catch (e) {
        setErr(e instanceof Error ? e.message : "Ceva n-a mers");
      } finally {
        setBusy(false);
      }
    };
    return (
      <Card style={s.empty}>
        <Route size={28} color={C.brand} />
        <T size={14} color={C.muted} style={{ lineHeight: 20 }}>
          Nu avem încă traseul tău de aseară. Pornește harta nopții din Profil, sau vezi cum arată cu o noapte demo.
        </T>
        <Btn title="Arată o noapte demo" onPress={demo} loading={busy} style={{ alignSelf: "flex-start" }} />
        {err ? (
          <T size={12} color={C.bad}>
            {err}
          </T>
        ) : null}
      </Card>
    );
  }

  // A new key when the trail changes (demo night, new tracking) restarts the replay; a reload with
  // the same trail keeps it where it is.
  return <NightReplay key={`${trail.length}-${trail[0].at}-${trail[trail.length - 1].at}`} trail={trail} />;
}

const s = StyleSheet.create({
  modes: { flexDirection: "row", alignItems: "flex-end", gap: 18, paddingHorizontal: 20 },
  underline: { height: 3, borderRadius: 2, marginTop: 2, backgroundColor: "transparent" },
  list: { marginTop: 12, padding: 14, gap: 14 },
  empty: { padding: 20, gap: 14 },
});
