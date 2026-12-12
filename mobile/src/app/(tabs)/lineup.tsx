import { Image } from "expo-image";
import { ArrowRight, ChevronDown, Heart, MapPin, Music2 } from "lucide-react-native";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, View, useWindowDimensions, type ScrollViewInstance } from "react-native";
import { Btn, Card, Fade, HList, Pill, Screen, T, Tap } from "@/components/ui";
import { media, useApi } from "@/lib/api";
import { DAYS, FESTIVAL, TONIGHT, artistOf, headliners, program, type Slot } from "@/lib/festival";
import { useSession } from "@/lib/session";
import type { QuestCard } from "@/lib/types";
import { C } from "@/theme";

const STAGE_COLOR: Record<string, string> = { "Main Stage": C.brand, "Beach Stage": C.brand2 };

// Line-up as in the Beach, Please! app: big caps header, the headliner poster, then the five days
// with every set. Tapping a set opens the artist (who, from where, what to expect) and the
// challenge tied to that artist, if there is one.
export default function Lineup() {
  const { width } = useWindowDimensions();
  const half = (width - 40 - 12) / 2;
  const { me } = useSession();
  const { data } = useApi<{ quests: QuestCard[] }>("home");
  const [day, setDay] = useState(TONIGHT);
  const [open, setOpen] = useState<string | null>(null);

  // Opened from a concert chip (profile, night map): jump to that artist's day and open the set.
  const { artist } = useLocalSearchParams<{ artist?: string }>();
  const scroll = useRef<ScrollViewInstance>(null);
  const programY = useRef(0);
  const [jumped, setJumped] = useState<string | undefined>();
  if (artist !== jumped) {
    setJumped(artist);
    const slot = artist ? program.find((p) => p.artist === artist) : undefined;
    if (slot) {
      setDay(slot.day);
      setOpen(slot.artist);
    }
  }
  useEffect(() => {
    if (!artist) return;
    const t = setTimeout(() => scroll.current?.scrollTo({ y: programY.current, animated: true }), 250);
    return () => clearTimeout(t);
  }, [artist]);

  const liked = useMemo(() => new Set([...(me?.fav_artists ?? []), ...(me?.going ?? [])]), [me]);
  const questFor = useMemo(() => {
    const m = new Map<string, QuestCard>();
    for (const q of data?.quests ?? []) if (q.target?.artist) m.set(q.target.artist, q);
    return m;
  }, [data]);
  const sets = program.filter((s) => s.day === day);
  const d = DAYS.find((x) => x.day === day)!;

  return (
    <Screen scrollRef={scroll}>
      {/* Header, as in the festival app */}
      <View style={{ paddingHorizontal: 20, alignItems: "center", paddingTop: 8 }}>
        <T v="heavy" size={40} style={{ fontFamily: "Montserrat_900Black", letterSpacing: 0.5 }}>
          Line-up
        </T>
        <T v="heavy" size={15} color={C.brand} style={{ marginTop: 2, letterSpacing: 3 }}>
          2027 · {program.length} concerte
        </T>
        <T v="heavy" size={13} color={C.brand2} style={{ marginTop: 10 }}>
          {FESTIVAL.dates}
        </T>
        <T v="caps" size={10} color={C.muted} style={{ marginTop: 4 }}>
          {FESTIVAL.place}, pe malul Mării Negre
        </T>
      </View>

      {/* Headliners: the four real 2027 names */}
      <View style={{ marginTop: 24, paddingHorizontal: 20, flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
        {headliners.map((h, i) => {
          const slot = program.find((p) => p.artist === h.artist);
          return (
            <Pressable
              key={h.artist}
              onPress={() => {
                if (slot) {
                  setDay(slot.day);
                  setOpen(h.artist);
                }
              }}
              style={i === 0 ? { width: "100%", aspectRatio: 4 / 3 } : { width: i === 3 ? "100%" : half, aspectRatio: i === 3 ? 2 : 3 / 4 }}
            >
              <Card style={{ flex: 1 }}>
                <Image source={{ uri: media(h.photo) }} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={h.artist} />
                <Fade colors={["transparent", "rgba(0,0,0,0.1)", "rgba(0,0,0,0.9)"]} />
                {liked.has(h.artist) && (
                  <Pill bg={C.brand2} color="#000" style={{ position: "absolute", top: 12, left: 12 }}>
                    Îți place
                  </Pill>
                )}
                <View style={{ position: "absolute", left: 14, right: 14, bottom: 12 }}>
                  {slot && (
                    <T v="caps" size={9} color={C.brand}>
                      {DAYS[slot.day - 1].label} · {slot.time}
                      {i === 0 || i === 3 ? ` · ${slot.stage}` : ""}
                    </T>
                  )}
                  <T v="display" size={i === 0 ? 48 : 30}>
                    {h.artist}
                  </T>
                </View>
              </Card>
            </Pressable>
          );
        })}
      </View>

      {/* Days */}
      <View style={{ marginTop: 32, paddingHorizontal: 20 }} onLayout={(e) => (programY.current = e.nativeEvent.layout.y)}>
        <T v="heavy" size={24} style={{ fontFamily: "Montserrat_900Black" }}>
          Program pe zile
        </T>
        <T size={13} color={C.muted} style={{ marginTop: 4 }}>
          Apasă pe un artist: afli cine e și ce provocare are.
        </T>
      </View>
      <HList gap={8} style={{ marginTop: 14 }}>
        {DAYS.map((x) => {
          const on = x.day === day;
          return (
            <Pressable
              key={x.day}
              onPress={() => {
                setDay(x.day);
                setOpen(null);
              }}
              style={[s.day, on ? { backgroundColor: C.brand, borderColor: C.brand } : null]}
            >
              <T v="caps" size={10} color={on ? "#000" : C.muted}>
                {x.label}
              </T>
              <T v="display" size={22} color={on ? "#000" : C.text}>
                {x.date.split(" ")[0]}
              </T>
              {x.day === TONIGHT && <View style={[s.tonight, { backgroundColor: on ? "#000" : C.brand }]} />}
            </Pressable>
          );
        })}
      </HList>

      <View style={{ marginTop: 16, paddingHorizontal: 20, gap: 10 }}>
        <T v="caps" size={10} color={C.muted}>
          {d.label}, {d.date}
          {day === TONIGHT ? " · în seara asta" : ""}
        </T>
        {sets.map((slot) => (
          <SetRow
            key={slot.artist + slot.time}
            slot={slot}
            open={open === slot.artist}
            fan={liked.has(slot.artist)}
            quest={questFor.get(slot.artist)}
            onPress={() => setOpen(open === slot.artist ? null : slot.artist)}
          />
        ))}
      </View>

      <View style={{ marginTop: 24, marginHorizontal: 20 }}>
        <Card style={{ flexDirection: "row", alignItems: "center", gap: 16, padding: 16 }}>
          <View style={s.mystery}>
            <T v="display" size={30} color={C.brand}>
              ?
            </T>
          </View>
          <View style={{ flex: 1 }}>
            <T v="heavy" size={14}>
              Mai urmează nume
            </T>
            <T size={12} color={C.muted} style={{ marginTop: 2 }}>
              Următorul anunț vine în aplicație, cu provocare nouă pentru fani.
            </T>
          </View>
        </Card>
      </View>
    </Screen>
  );
}

function SetRow({ slot, open, fan, quest, onPress }: { slot: Slot; open: boolean; fan: boolean; quest?: QuestCard; onPress: () => void }) {
  const a = artistOf(slot.artist);
  const color = STAGE_COLOR[slot.stage] ?? C.brand;
  return (
    <Card style={[s.slot, open && { borderColor: color }]}>
      <Pressable onPress={onPress} style={s.slotTop} accessibilityLabel={`${slot.artist}, ${slot.time}`}>
        {slot.photo ? (
          <Image source={{ uri: media(slot.photo) }} style={s.thumb} contentFit="cover" />
        ) : (
          <View style={[s.thumb, { backgroundColor: C.surface3 }]} />
        )}
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <T v="caps" size={9} color={color}>
              {slot.stage}
            </T>
            {fan && <Heart size={11} color={C.brand2} fill={C.brand2} />}
            {quest && (
              <Pill bg="rgba(0,255,0,0.15)" color={C.brand}>
                Provocare
              </Pill>
            )}
          </View>
          <T v="display" size={24} numberOfLines={1}>
            {slot.artist}
          </T>
          {a && (
            <T size={11} color={C.muted} numberOfLines={1}>
              {a.genre} · {a.from}
            </T>
          )}
        </View>
        <View style={{ alignItems: "flex-end", gap: 4 }}>
          <T v="display" size={24}>
            {slot.time}
          </T>
          <ChevronDown size={16} color={C.muted} style={{ transform: [{ rotate: open ? "180deg" : "0deg" }] }} />
        </View>
      </Pressable>

      {open && (
        <View style={s.more}>
          {slot.photo && (
            <View style={s.hero}>
              <Image source={{ uri: media(slot.photo) }} style={StyleSheet.absoluteFill} contentFit="cover" />
              <Fade colors={["transparent", "rgba(0,0,0,0.85)"]} />
            </View>
          )}
          {a && (
            <T size={14} style={{ lineHeight: 20 }}>
              {a.bio}
            </T>
          )}
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
            <Info icon={<MapPin size={13} color={color} />} text={slot.stage} />
            <Info icon={<Music2 size={13} color={color} />} text={a?.genre ?? ""} />
          </View>
          {quest ? (
            <Tap href={{ pathname: "/quests/[id]", params: { id: quest.id } }}>
              <View style={s.quest}>
                <View style={{ flex: 1 }}>
                  <T v="caps" size={9} color="#000">
                    Provocare cu {slot.artist} · +{quest.points} pct
                  </T>
                  <T v="heavy" size={15} color="#000" style={{ marginTop: 2 }}>
                    {quest.title}
                  </T>
                </View>
                <ArrowRight size={18} color="#000" />
              </View>
            </Tap>
          ) : (
            <Btn kind="ghost" title="Vezi provocările din seara asta" href="/quests" size={13} style={{ paddingVertical: 10, borderRadius: 999 }} />
          )}
        </View>
      )}
    </Card>
  );
}

function Info({ icon, text }: { icon: React.ReactNode; text: string }) {
  if (!text) return null;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      {icon}
      <T size={12} color={C.muted}>
        {text}
      </T>
    </View>
  );
}

const s = StyleSheet.create({
  day: {
    width: 68,
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: 18,
    backgroundColor: C.surface2,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  tonight: { position: "absolute", top: 8, right: 10, width: 6, height: 6, borderRadius: 3 },
  mystery: { width: 56, height: 56, borderRadius: 16, backgroundColor: C.surface3, alignItems: "center", justifyContent: "center" },
  slot: { padding: 0, borderRadius: 18, borderWidth: 1, borderColor: "transparent" },
  slotTop: { flexDirection: "row", alignItems: "center", gap: 12, padding: 10, paddingRight: 16 },
  thumb: { width: 60, height: 60, borderRadius: 12 },
  more: { paddingHorizontal: 12, paddingBottom: 14, gap: 12 },
  hero: { height: 180, borderRadius: 14, overflow: "hidden" },
  quest: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 16, padding: 14, backgroundColor: C.brand },
});
