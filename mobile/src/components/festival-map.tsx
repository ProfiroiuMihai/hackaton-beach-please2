import { Image } from "expo-image";
import { router } from "expo-router";
import {
  Anchor,
  ChevronRight,
  Clock,
  Crown,
  DoorOpen,
  MapPin,
  Music,
  Sparkles,
  Tent,
  Trophy,
  UtensilsCrossed,
  Waves,
  X,
  type LucideIcon,
} from "lucide-react-native";
import { useEffect } from "react";
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  useAnimatedValue,
  useWindowDimensions,
  View,
  type DimensionValue,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { media } from "@/lib/api";
import { artistOf, questCover, type Slot } from "@/lib/festival";
import { plural } from "@/lib/format";
import type { QuestCard } from "@/lib/types";
import { VENUE, type Zone } from "@/lib/venue";
import { infoOf, liveStageZone, stageTonight } from "@/lib/zones-info";
import { C } from "@/theme";
import { GroundsFrame, KIND_COLOR } from "./night-map";
import { Sheet } from "./profile-controls";
import { HList, LiveDot, Pill, T, Tap } from "./ui";

// ---------- Layers ----------

// What the chips above the map turn on and off. A place shows when any of its layers is on,
// or when it has live challenges and "Provocări" is on.
export type LayerId = "scene" | "activari" | "altele";
export type MapFilter = Record<LayerId, boolean> & { quests: boolean };
export const ALL_ON: MapFilter = { scene: true, activari: true, quests: true, altele: true };

// Stages are "Scene"; sponsor stands and any place with a brand stand are "Activări";
// everything else (food, beach, camping, gate, VIP, the shipwreck) is "Mâncare & altele".
export function layersOf(zone: Zone): LayerId[] {
  const own: LayerId = zone.kind === "stage" ? "scene" : zone.kind === "sponsor" ? "activari" : "altele";
  return own !== "activari" && infoOf(zone).stands?.length ? [own, "activari"] : [own];
}

const CHIPS: { key: keyof MapFilter; label: string; color: string }[] = [
  { key: "scene", label: "Scene", color: KIND_COLOR.stage },
  { key: "activari", label: "Activări", color: KIND_COLOR.sponsor },
  { key: "quests", label: "Provocări", color: C.brand },
  { key: "altele", label: "Mâncare & altele", color: KIND_COLOR.food },
];

export function LayerChips({ value, onChange, questCount }: { value: MapFilter; onChange: (v: MapFilter) => void; questCount: number }) {
  return (
    <HList gap={8}>
      {CHIPS.map(({ key, label, color }) => {
        const on = value[key];
        // "Provocări" is a switch for the challenge markers, so it fills in green when on.
        const quests = key === "quests";
        return (
          <Pressable
            key={key}
            onPress={() => onChange({ ...value, [key]: !on })}
            accessibilityRole="switch"
            accessibilityState={{ checked: on }}
            accessibilityLabel={label}
            style={({ pressed }) => [
              s.chip,
              on && (quests ? { backgroundColor: C.brand, borderColor: C.brand } : { backgroundColor: "rgba(255,255,255,0.08)", borderColor: color }),
              pressed && { opacity: 0.8 },
            ]}
          >
            {quests ? (
              <Trophy size={13} color={on ? "#000" : C.muted} />
            ) : (
              <View style={[s.chipDot, { borderColor: color, backgroundColor: on ? color : "transparent" }]} />
            )}
            <T v="bold" size={12} color={on ? (quests ? "#000" : C.text) : C.muted}>
              {label}
            </T>
            {quests && questCount > 0 ? (
              <T v="heavy" size={11} color={on ? "#000" : C.muted}>
                {questCount}
              </T>
            ) : null}
          </Pressable>
        );
      })}
    </HList>
  );
}

// ---------- Map ----------

const KIND_ICON: Record<string, LucideIcon> = {
  stage: Music,
  sponsor: Sparkles,
  food: UtensilsCrossed,
  beach: Waves,
  camp: Tent,
  gate: DoorOpen,
  vip: Crown,
  landmark: Anchor,
};

const pct = (n: number): DimensionValue => `${n}%`;

// The grounds with a pin per place: coloured by kind, the stage on now pulses, and places with
// live challenges carry their count while "Provocări" is on. Places whose layers are off fade out.
export function FestivalMap({
  filter,
  questsAt,
  selected,
  onSelect,
  style,
}: {
  filter: MapFilter;
  questsAt: ReadonlyMap<string, QuestCard[]>;
  selected?: string | null;
  onSelect: (zone: Zone) => void;
  style?: StyleProp<ViewStyle>;
}) {
  const count = (z: Zone) => (filter.quests ? (questsAt.get(z.id)?.length ?? 0) : 0);
  const shown = VENUE.zones.filter((z) => layersOf(z).some((l) => filter[l]) || count(z) > 0);
  const faded = new Set(VENUE.zones.filter((z) => !shown.includes(z)).map((z) => z.id));
  return (
    <GroundsFrame
      label="Harta festivalului"
      faded={faded}
      style={style}
      overlay={shown.map((z) => (
        <Pin key={z.id} zone={z} count={count(z)} live={z.id === liveStageZone} selected={z.id === selected} onPress={() => onSelect(z)} />
      ))}
    />
  );
}

function Pin({ zone, count, live, selected, onPress }: { zone: Zone; count: number; live: boolean; selected: boolean; onPress: () => void }) {
  const { w, h } = VENUE.size;
  const color = KIND_COLOR[zone.kind] ?? C.text;
  const Icon = KIND_ICON[zone.kind] ?? MapPin;
  const size = zone.kind === "stage" ? 40 : 30;
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={`${zone.name}, ${infoOf(zone).label}${count ? `, ${plural(count, "provocare", "provocări")}` : ""}${live ? ", cântă acum" : ""}`}
      style={({ pressed }) => [
        { position: "absolute", left: pct((zone.x / w) * 100), top: pct((zone.y / h) * 100), width: size, height: size, marginLeft: -size / 2, marginTop: -size / 2 },
        pressed && { transform: [{ scale: 0.9 }] },
      ]}
    >
      {live ? <Pulse size={size} color={color} /> : null}
      <View style={[s.pin, { borderRadius: size / 2, backgroundColor: color, shadowColor: color, borderColor: selected ? "#fff" : "rgba(0,0,0,0.55)" }]}>
        <Icon size={Math.round(size * 0.48)} color="#000" strokeWidth={2.4} />
      </View>
      {count > 0 ? (
        <View style={s.badge}>
          <T v="heavy" size={10} color="#000">
            {count}
          </T>
        </View>
      ) : null}
    </Pressable>
  );
}

// A ring that grows and fades around the stage playing now.
function Pulse({ size, color }: { size: number; color: string }) {
  const a = useAnimatedValue(0);
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(a, { toValue: 1, duration: 1600, easing: Easing.out(Easing.ease), useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [a]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        {
          borderRadius: size / 2,
          borderWidth: 2,
          borderColor: color,
          opacity: a.interpolate({ inputRange: [0, 1], outputRange: [0.9, 0] }),
          transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [1, 2.6] }) }],
        },
      ]}
    />
  );
}

// ---------- Rows ----------

// One set: artist photo, name, then time, stage (optional) and genre.
export function SetRow({ slot, live, showStage, onPress }: { slot: Slot; live?: boolean; showStage?: boolean; onPress?: () => void }) {
  const artist = artistOf(slot.artist);
  const meta = [slot.time, showStage ? slot.stage : null, artist?.genre].filter(Boolean).join(" · ");
  const row = (
    <View style={s.row}>
      <Image
        source={{ uri: media(slot.photo ?? artist?.photo) }}
        style={[s.photo, live && { borderWidth: 2, borderColor: C.brand }]}
        contentFit="cover"
        contentPosition="top"
      />
      <View style={{ flex: 1 }}>
        {live ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <LiveDot size={6} />
            <T v="caps" size={9} color={C.brand}>
              Acum
            </T>
          </View>
        ) : null}
        <T v="semibold" size={15} numberOfLines={1}>
          {slot.artist}
        </T>
        <T size={12} color={C.muted} numberOfLines={1}>
          {meta}
        </T>
      </View>
      {onPress ? <ChevronRight size={16} color={C.muted} /> : null}
    </View>
  );
  return onPress ? <Tap onPress={onPress}>{row}</Tap> : row;
}

// One live challenge: its photo, title, brand (and where, if given), points or "done".
export function QuestRow({ q, sub, done, onPress }: { q: QuestCard; sub?: string; done?: boolean; onPress: () => void }) {
  return (
    <Tap onPress={onPress}>
      <View style={s.row}>
        <Image source={{ uri: media(questCover(q)) }} style={[s.questIcon, { borderWidth: 2, borderColor: q.brand?.color ?? C.surface3 }]} contentFit="cover" />
        <View style={{ flex: 1 }}>
          <T v="semibold" size={14} numberOfLines={1}>
            {q.title}
          </T>
          <T size={12} color={C.muted} numberOfLines={1}>
            {[q.brand?.name, sub].filter(Boolean).join(" · ")}
          </T>
        </View>
        {done ? (
          <Pill bg="rgba(0,255,0,0.15)" color={C.brand}>
            Făcută
          </Pill>
        ) : (
          <T v="heavy" size={13} color={C.brand}>
            +{q.points}
          </T>
        )}
        <ChevronRight size={16} color={C.muted} />
      </View>
    </Tap>
  );
}

// ---------- Info sheet ----------

// What a place is, when it is open, what plays there (stages), the brand stands and the live
// challenges there. Keeps showing `zone` while it fades out, so the caller only flips `open`.
export function ZoneSheet({
  zone,
  open,
  onClose,
  quests,
  done,
}: {
  zone: Zone | null;
  open: boolean;
  onClose: () => void;
  quests: QuestCard[];
  done: ReadonlySet<string>;
}) {
  const { height } = useWindowDimensions();
  return (
    <Sheet open={open} onClose={onClose}>
      {zone ? (
        <ScrollView style={{ maxHeight: height * 0.72 }} showsVerticalScrollIndicator={false}>
          <ZoneDetails zone={zone} quests={quests} done={done} onClose={onClose} />
        </ScrollView>
      ) : null}
    </Sheet>
  );
}

function ZoneDetails({ zone, quests, done, onClose }: { zone: Zone; quests: QuestCard[]; done: ReadonlySet<string>; onClose: () => void }) {
  const info = infoOf(zone);
  const color = KIND_COLOR[zone.kind] ?? C.text;
  const Icon = KIND_ICON[zone.kind] ?? MapPin;
  const stage = zone.kind === "stage" ? stageTonight(zone.id) : null;
  const openQuest = (q: QuestCard) => {
    onClose();
    router.push(`/quests/${q.id}`);
  };

  return (
    <View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <View style={[s.kindIcon, { backgroundColor: color }]}>
          <Icon size={16} color="#000" strokeWidth={2.4} />
        </View>
        <T v="caps" size={10} color={color} style={{ flex: 1 }}>
          {info.label}
        </T>
        <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Închide" style={s.close}>
          <X size={18} color={C.text} />
        </Pressable>
      </View>
      <T v="display" size={40} style={{ marginTop: 10 }}>
        {zone.name}
      </T>
      {info.hours ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 }}>
          <Clock size={13} color={C.brand} />
          <T v="semibold" size={13} color={C.brand}>
            Deschis {info.hours}
          </T>
        </View>
      ) : null}
      {info.about ? (
        <T size={14} color={C.muted} style={{ marginTop: 8, lineHeight: 20 }}>
          {info.about}
        </T>
      ) : null}

      {stage ? (
        <Section title="Acum pe scenă">
          {stage.now ? (
            <SetRow slot={stage.now} live />
          ) : (
            <T size={13} color={C.muted}>
              {stage.next[0] ? `Pauză acum. Următorul set începe la ${stage.next[0].time}.` : "Gata pe seara asta."}
            </T>
          )}
        </Section>
      ) : null}
      {stage && stage.next.length > 0 ? (
        <Section title="Urmează">
          {stage.next.map((slot) => (
            <SetRow key={`${slot.time}-${slot.artist}`} slot={slot} />
          ))}
        </Section>
      ) : null}

      {info.stands?.length ? (
        <Section title="Activări aici">
          {info.stands.map((st) => (
            <View key={st.brand} style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Sparkles size={14} color={KIND_COLOR.sponsor} />
              <T size={13} style={{ flex: 1 }}>
                <T v="bold" size={13}>
                  {st.brand}
                </T>
                {`  ${st.what}`}
              </T>
            </View>
          ))}
        </Section>
      ) : null}

      <Section title={quests.length ? `Provocări aici · ${quests.length}` : "Provocări aici"}>
        {quests.length ? (
          quests.map((q) => <QuestRow key={q.id} q={q} done={done.has(q.id)} onPress={() => openQuest(q)} />)
        ) : (
          <T size={13} color={C.muted}>
            Nicio provocare aici acum.
          </T>
        )}
      </Section>
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: 22 }}>
      <T v="caps" size={10} color={C.muted} style={{ marginBottom: 10 }}>
        {title}
      </T>
      <View style={{ gap: 12 }}>{children}</View>
    </View>
  );
}

const s = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.line,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipDot: { width: 10, height: 10, borderRadius: 5, borderWidth: 2 },
  pin: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    shadowOpacity: 0.8,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
    elevation: 4,
  },
  badge: {
    position: "absolute",
    top: -6,
    right: -8,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.brand,
    borderWidth: 2,
    borderColor: C.bg,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  photo: { width: 48, height: 48, borderRadius: 14, backgroundColor: C.surface3 },
  questIcon: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  kindIcon: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  close: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.08)" },
});
