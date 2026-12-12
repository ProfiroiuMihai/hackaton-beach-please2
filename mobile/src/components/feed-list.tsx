import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useIsFocused } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import { Eye, Flame, Share2, Sparkles, Trophy, Volume2, VolumeX } from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, FlatList, Pressable, Share, StyleSheet, View, type GestureResponderEvent, type ListViewToken } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { act, API_URL, media } from "@/lib/api";
import { clipCover } from "@/lib/festival";
import { compact } from "@/lib/format";
import type { Clip } from "@/lib/types";
import { C, TAB_SPACE } from "@/theme";
import { Burst, buzz } from "./burst";
import { Avatar, Btn, T, Tap } from "./ui";
import { setPlayer } from "@/lib/video";

type Item = Pick<
  Clip,
  | "id"
  | "url"
  | "poster"
  | "questId"
  | "questTitle"
  | "questEmoji"
  | "questCover"
  | "questCode"
  | "questPoints"
  | "crewMin"
  | "participantName"
  | "participantColor"
  | "participantCode"
  | "participantPhoto"
  | "crew"
  | "people"
  | "status"
  | "summary"
  | "fires"
  | "views"
  | "wonBy"
  | "fired"
  | "precheck"
  | "inFeed"
>;

const END = "__end";

// Full-screen vertical feed: one clip per screen, double tap for 🔥. Only the clip on screen plays.
export function FeedList({ items, signedIn, meId }: { items: Item[]; signedIn: boolean; meId?: string }) {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const [h, setH] = useState(0);
  const [active, setActive] = useState(0);
  const [muted, setMuted] = useState(true);
  const [nudge, setNudge] = useState(false);
  const bottom = TAB_SPACE + insets.bottom;

  // FlatList needs the same callback for its whole life.
  const [onViewable] = useState(() => ({ viewableItems }: { viewableItems: ListViewToken[] }) => {
    const first = viewableItems.find((v) => v.isViewable);
    if (first?.index != null) setActive(first.index);
  });

  const data = [...items.map((c) => c.id), END];

  return (
    <View style={{ flex: 1, backgroundColor: "#000" }} onLayout={(e) => setH(e.nativeEvent.layout.height)}>
      {h > 0 && (
        <FlatList
          data={data}
          keyExtractor={(id) => id}
          pagingEnabled
          snapToInterval={h}
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          getItemLayout={(_, index) => ({ length: h, offset: h * index, index })}
          onViewableItemsChanged={onViewable}
          viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
          windowSize={3}
          initialNumToRender={2}
          maxToRenderPerBatch={2}
          renderItem={({ item: id, index }) => {
            if (id === END)
              return (
                <View style={{ height: h, alignItems: "center", justifyContent: "center", gap: 16, paddingHorizontal: 40, paddingBottom: bottom / 2 }}>
                  <T size={48}>🎬</T>
                  <T v="display" size={36}>
                    Ai văzut tot
                  </T>
                  <T size={14} color={C.muted} style={{ textAlign: "center" }}>
                    Următorul clip din feed poate fi al tău.
                  </T>
                  <Btn title="Alege o misiune" href="/quests" />
                </View>
              );
            const clip = items[index];
            return (
              <FeedItem
                clip={clip}
                h={h}
                bottom={bottom}
                active={focused && index === active}
                near={Math.abs(index - active) <= 1}
                mine={Boolean(meId && clip.people.includes(meId))}
                muted={muted}
                onToggleSound={() => setMuted((m) => !m)}
                signedIn={signedIn}
                onNeedLogin={() => setNudge(true)}
              />
            );
          }}
        />
      )}
      {nudge && (
        <View
          style={{
            position: "absolute",
            left: 16,
            right: 16,
            bottom: bottom,
            zIndex: 40,
            flexDirection: "row",
            alignItems: "center",
            gap: 12,
            borderRadius: 16,
            backgroundColor: "#fff",
            padding: 12,
          }}
        >
          <T v="semibold" size={14} color="#000" style={{ flex: 1 }}>
            Intră în joc ca să dai 🔥 și să filmezi și tu.
          </T>
          <Pressable
            onPress={() => router.push({ pathname: "/join", params: { next: "/quests/feed" } })}
            style={{ borderRadius: 12, backgroundColor: "#000", paddingHorizontal: 12, paddingVertical: 8 }}
          >
            <T v="bold" size={12}>
              Intră
            </T>
          </Pressable>
          <Pressable onPress={() => setNudge(false)} accessibilityLabel="Închide" hitSlop={10} style={{ paddingHorizontal: 4 }}>
            <T size={18} color="#000">
              ×
            </T>
          </Pressable>
        </View>
      )}
    </View>
  );
}

function FeedItem({
  clip,
  h,
  bottom,
  active,
  near,
  mine,
  muted,
  onToggleSound,
  signedIn,
  onNeedLogin,
}: {
  clip: Item;
  h: number;
  bottom: number;
  active: boolean;
  near: boolean;
  mine: boolean;
  muted: boolean;
  onToggleSound: () => void;
  signedIn: boolean;
  onNeedLogin: () => void;
}) {
  const lastTap = useRef(0);
  const [fired, setFired] = useState(clip.fired);
  const [fires, setFires] = useState(clip.fires);
  const [bursts, setBursts] = useState<{ id: number; x: number; y: number }[]>([]);

  // Watching a clip for a second and a half counts as one view (once per person, never your own).
  const counted = useRef(false);
  useEffect(() => {
    if (!active || mine || !signedIn || counted.current) return;
    const t = setTimeout(() => {
      counted.current = true;
      act("view", { id: clip.id }).catch(() => {});
    }, 1500);
    return () => clearTimeout(t);
  }, [active, mine, signedIn, clip.id]);

  const fire = async (on: boolean) => {
    if (!signedIn) return onNeedLogin();
    setFired(on);
    setFires((n) => n + (on ? 1 : -1));
    if (on) buzz();
    try {
      setFires(await act<number>("react", { id: clip.id, on }));
    } catch {
      setFired(!on);
      setFires((n) => n + (on ? -1 : 1));
    }
  };

  const onTap = (e: GestureResponderEvent) => {
    const now = Date.now();
    if (now - lastTap.current < 300) {
      const { locationX: x, locationY: y } = e.nativeEvent;
      setBursts((b) => [...b, { id: now, x, y }]);
      setTimeout(() => setBursts((b) => b.filter((p) => p.id !== now)), 1000);
      if (!fired) fire(true);
      else buzz();
    }
    lastTap.current = now;
  };

  const share = async () => {
    const url = `${API_URL}/app/quests/feed?clip=${clip.id}`;
    try {
      await Share.share({ message: `${clip.questTitle} · Beach, Please!\n${url}`, url });
    } catch {}
  };

  const fresh = clip.status === "pending" && clip.precheck?.ok;
  const waiting = clip.status === "pending" && !clip.precheck?.ok;

  return (
    <View style={{ height: h, backgroundColor: "#000", overflow: "hidden" }}>
      <Pressable onPress={onTap} style={StyleSheet.absoluteFill}>
        {near ? (
          <ClipVideo url={clip.url} poster={clip.poster} active={active} muted={muted} />
        ) : clip.poster ? (
          <Image source={{ uri: clip.poster }} style={StyleSheet.absoluteFill} contentFit="cover" />
        ) : null}
        <LinearGradient pointerEvents="none" colors={["rgba(0,0,0,0.7)", "transparent"]} style={{ position: "absolute", left: 0, right: 0, top: 0, height: 160 }} />
        <LinearGradient
          pointerEvents="none"
          colors={["transparent", "rgba(0,0,0,0.6)", "#000"]}
          style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "55%" }}
        />
        {bursts.map((b) => (
          <BigFire key={b.id} x={b.x} y={b.y} />
        ))}
      </Pressable>

      {/* Right rail */}
      <View style={{ position: "absolute", right: 12, bottom: bottom + 136, zIndex: 10, alignItems: "center", gap: 16 }}>
        <Pressable onPress={() => fire(!fired)} accessibilityLabel={fired ? "Retrage 🔥" : "Dă 🔥"} style={{ alignItems: "center", gap: 4 }}>
          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: fired ? C.fire : "rgba(255,255,255,0.15)",
            }}
          >
            <Flame size={24} color="#fff" fill={fired ? "#fff" : "none"} />
            {fired && <Burst emoji="🔥" count={8} spread={60} />}
          </View>
          <T v="extrabold" size={12}>
            {fires}
          </T>
        </Pressable>
        <View accessibilityLabel={`${clip.views} vizualizări`} style={{ alignItems: "center", gap: 4 }}>
          <View style={rail}>
            <Eye size={20} color="#fff" />
          </View>
          <T v="bold" size={10}>
            {compact(clip.views)}
          </T>
        </View>
        <Pressable onPress={share} accessibilityLabel="Trimite" style={{ alignItems: "center", gap: 4 }}>
          <View style={rail}>
            <Share2 size={20} color="#fff" />
          </View>
          <T v="bold" size={10}>
            Trimite
          </T>
        </Pressable>
        <Pressable
          onPress={onToggleSound}
          accessibilityLabel={muted ? "Pornește sunetul" : "Oprește sunetul"}
          style={[rail, { width: 40, height: 40, borderRadius: 20 }]}
        >
          {muted ? <VolumeX size={17} color="#fff" /> : <Volume2 size={17} color="#fff" />}
        </Pressable>
      </View>

      {/* Who and what */}
      <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, zIndex: 10, paddingHorizontal: 16, paddingBottom: bottom }}>
        <View style={{ paddingRight: 64 }}>
          <Tap href={{ pathname: "/u/[code]", params: { code: clip.participantCode } }} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Avatar name={clip.participantName} color={clip.participantColor} size={36} ring="rgba(255,255,255,0.8)" photo={clip.participantPhoto} />
            <T v="bold" size={15}>
              {clip.participantName}
            </T>
            {clip.crew && (
              <View style={{ flexShrink: 1, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.15)", paddingHorizontal: 8, paddingVertical: 2 }}>
                <T v="semibold" size={11} numberOfLines={1}>
                  {clip.crew.name}
                  {clip.people.length > 1 ? ` · ${clip.people.length}` : ""}
                </T>
              </View>
            )}
          </Tap>
          {clip.summary && (
            <T size={13} color="rgba(255,255,255,0.85)" numberOfLines={2} style={{ marginTop: 8, lineHeight: 17 }}>
              {clip.summary}
            </T>
          )}
          {clip.wonBy && (
            <View style={[tag, { backgroundColor: C.wait }]}>
              <Trophy size={10} color="#000" />
              <T v="bold" size={10} color="#000">
                Ales de {clip.wonBy} · marele premiu
              </T>
            </View>
          )}
          {fresh && (
            <View style={[tag, { backgroundColor: "rgba(0,255,0,0.15)" }]}>
              <Sparkles size={10} color={C.brand} />
              <T v="bold" size={10} color={C.brand}>
                Proaspăt · trecut de AI pe loc
              </T>
            </View>
          )}
          {(waiting || !clip.inFeed) && (
            <View style={[tag, { backgroundColor: "rgba(255,255,255,0.15)" }]}>
              <T v="bold" size={10} color="rgba(255,255,255,0.85)">
                {!clip.inFeed ? "Ascuns din feed · doar tu și gașca îl vedeți" : "În verificare · apare în feed după ce trece de AI"}
              </T>
            </View>
          )}
        </View>
        <Tap
          href={{ pathname: "/quests/[id]", params: { id: clip.questId } }}
          style={{ marginTop: 12, flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.12)", padding: 10, paddingRight: 12 }}
        >
          <Image source={{ uri: media(clipCover(clip)) }} style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: "rgba(0,0,0,0.4)" }} contentFit="cover" />
          <View style={{ flex: 1, minWidth: 0 }}>
            <T v="bold" size={14} numberOfLines={1}>
              {clip.questTitle}
            </T>
            <T size={11} color="rgba(255,255,255,0.7)">
              +{clip.questPoints} pct{clip.crewMin > 1 ? ` · minim ${clip.crewMin} oameni` : ""}
            </T>
          </View>
          <View style={{ borderRadius: 12, backgroundColor: C.brand, paddingHorizontal: 12, paddingVertical: 8 }}>
            <T v="extrabold" size={12} color="#000">
              {mine ? "Refă" : "Fă și tu"}
            </T>
          </View>
        </Tap>
      </View>
    </View>
  );
}

// The clip itself; mounted only for the clip on screen and its neighbours.
function ClipVideo({ url, poster, active, muted }: { url: string; poster: string | null; active: boolean; muted: boolean }) {
  const player = useVideoPlayer(url, (p) => {
    p.loop = true;
    p.muted = true;
  });
  const [shown, setShown] = useState(false);

  useEffect(() => {
    setPlayer(player, { muted });
  }, [muted, player]);

  useEffect(() => {
    if (active) player.play();
    else {
      player.pause();
      setPlayer(player, { currentTime: 0 });
    }
  }, [active, player]);

  const onFirstFrame = useCallback(() => setShown(true), []);

  return (
    <>
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        nativeControls={false}
        surfaceType="textureView"
        onFirstFrameRender={onFirstFrame}
      />
      {!shown && poster ? <Image source={{ uri: poster }} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
    </>
  );
}

// The big 🔥 that pops where you double-tapped.
function BigFire({ x, y }: { x: number; y: number }) {
  const t = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    Animated.timing(t, { toValue: 1, duration: 700, useNativeDriver: true }).start();
  }, [t]);
  return (
    <Animated.Text
      pointerEvents="none"
      style={{
        position: "absolute",
        left: x - 40,
        top: y - 45,
        width: 80,
        textAlign: "center",
        fontSize: 72,
        opacity: t.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
        transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.6] }) }],
      }}
    >
      🔥
    </Animated.Text>
  );
}

const rail = {
  width: 48,
  height: 48,
  borderRadius: 24,
  alignItems: "center" as const,
  justifyContent: "center" as const,
  backgroundColor: "rgba(255,255,255,0.15)",
};

const tag = {
  marginTop: 8,
  alignSelf: "flex-start" as const,
  flexDirection: "row" as const,
  alignItems: "center" as const,
  gap: 4,
  borderRadius: 999,
  paddingHorizontal: 8,
  paddingVertical: 2,
};
