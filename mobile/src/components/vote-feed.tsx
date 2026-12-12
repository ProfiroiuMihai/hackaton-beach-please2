import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import { Heart, Music2, Pause, Play, X } from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { act } from "@/lib/api";
import { C } from "@/theme";
import { Avatar, Btn, T } from "./ui";
import { setPlayer } from "@/lib/video";

export type MontageClip = { id: string; url: string; poster?: string | null; label?: string; by?: string; photo?: string | null };

export type VoteItem = {
  id: string;
  label: string;
  hook: string;
  caption: string | null;
  brandName?: string;
  brandColor?: string;
  clips: MontageClip[];
};

// Same timing as the web montage: 124 BPM, a cut every two beats.
const BEAT_S = 60 / 124;

// TikTok-style test audience: each variant plays, we log watch time and the like.
export function VoteFeed({ items }: { items: VoteItem[] }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [i, setI] = useState(0);
  const [liked, setLiked] = useState(false);
  const [focused, setFocused] = useState(true);
  const shownAt = useRef(0);
  const slide = useState(() => new Animated.Value(0))[0];
  const heart = useState(() => new Animated.Value(0))[0];
  const pop = useState(() => new Animated.Value(0.5))[0];

  // The tab stays mounted; stop the videos while another screen is open.
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );

  useEffect(() => {
    shownAt.current = Date.now();
    slide.setValue(0);
    Animated.timing(slide, { toValue: 1, duration: 300, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [i, slide]);

  const done = i >= items.length;

  useEffect(() => {
    if (!done) return;
    pop.setValue(0.5);
    Animated.spring(pop, { toValue: 1, useNativeDriver: true }).start();
  }, [done, pop]);

  if (items.length === 0)
    return (
      <View style={s.center}>
        <T v="display" size={22}>
          Promo-urile nu sunt gata încă
        </T>
        <T size={14} color={C.muted} style={{ textAlign: "center" }}>
          Revino după ce AI-ul montează variantele.
        </T>
        <Btn kind="ghost" title="Înapoi la Quests" href="/quests" size={14} style={{ paddingVertical: 10, borderRadius: 999 }} />
      </View>
    );

  const item = items[Math.min(i, items.length - 1)];
  // Who filmed the clips in this cut, first names once each.
  const makers = [...new Map(item.clips.filter((c) => c.by).map((c) => [c.by!, c])).values()];

  const next = (like: boolean) => {
    act("vote", { variantId: item.id, liked: like, watchMs: Date.now() - shownAt.current }).catch(() => {});
    if (like) {
      setLiked(true);
      heart.setValue(0);
      Animated.timing(heart, { toValue: 1, duration: 350, easing: Easing.out(Easing.back(2)), useNativeDriver: true }).start();
    }
    setTimeout(
      () => {
        setLiked(false);
        setI((n) => n + 1);
      },
      like ? 450 : 0,
    );
  };

  if (done)
    return (
      <View style={s.center}>
        <Animated.Text style={{ fontSize: 60, transform: [{ scale: pop }] }}>🗳️</Animated.Text>
        <T v="display" size={26}>
          Mersi de vot!
        </T>
        <T size={14} color={C.muted} style={{ textAlign: "center", lineHeight: 20 }}>
          Mâine dimineață aflați care a câștigat. Ea rulează pe ecranele de lângă Main Stage și pe contul oficial al festivalului.
        </T>
        <View style={{ flexDirection: "row", gap: 12 }}>
          <Btn kind="ghost" title="Mai vezi o dată" onPress={() => setI(0)} size={14} style={{ paddingVertical: 10, borderRadius: 999 }} />
          <Btn kind="ghost" title="Quests" href="/quests" textColor="#000" size={14} style={{ paddingVertical: 10, borderRadius: 999, backgroundColor: "#fff" }} />
        </View>
      </View>
    );

  return (
    <View style={{ paddingHorizontal: 16, paddingTop: Math.max(insets.top, 16) }}>
      <View style={{ marginBottom: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <View style={{ flex: 1 }}>
          <T v="caps" size={10} color={C.brand}>
            Reclama {item.label} din {items.length} · {item.brandName ?? "festival"}
          </T>
          <T v="display" size={30} style={{ marginTop: 4, lineHeight: 32 }}>
            Ce reclamă rulează mâine?
          </T>
        </View>
        <T size={14} color={C.muted}>
          {i + 1}/{items.length}
        </T>
      </View>
      {i === 0 && (
        <T size={13} color={C.muted} style={{ marginTop: -4, marginBottom: 12, lineHeight: 18 }}>
          AI-ul a montat {items.length} reclame scurte din clipurile filmate azi de voi. Inimă dacă vrei s-o vezi mâine pe ecrane, X ca să treci la următoarea.
        </T>
      )}
      <Animated.View
        key={item.id}
        style={{ opacity: slide, transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] }}
      >
        <Montage
          height={Math.max(300, height - insets.top - (i === 0 ? 420 : 360))}
          clips={item.clips}
          hook={item.hook}
          brandName={item.brandName}
          brandColor={item.brandColor}
          active={focused}
        />
        {liked && (
          <Animated.View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              { alignItems: "center", justifyContent: "center", opacity: heart, transform: [{ scale: heart.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1.3] }) }] },
            ]}
          >
            <Heart size={120} color={C.brand} fill={C.brand} />
          </Animated.View>
        )}
      </Animated.View>
      {makers.length > 0 && (
        <View style={{ marginTop: 10, flexDirection: "row", alignItems: "center", gap: 8 }}>
          <View style={{ flexDirection: "row" }}>
            {makers.slice(0, 4).map((c, n) => (
              <View key={c.by} style={{ marginLeft: n ? -8 : 0, borderRadius: 14, borderWidth: 2, borderColor: C.bg }}>
                <Avatar name={c.by!} color={C.brand2} photo={c.photo} size={24} />
              </View>
            ))}
          </View>
          <T size={12} color="rgba(255,255,255,0.8)" numberOfLines={1} style={{ flex: 1 }}>
            Din clipurile lui {makers.slice(0, 2).map((c) => c.by!.split(" ")[0]).join(", ")}
            {makers.length > 2 ? ` și încă ${makers.length - 2}` : ""}
          </T>
        </View>
      )}
      <View style={{ marginTop: 12, flexDirection: "row", justifyContent: "center", gap: 24 }}>
        <Pressable onPress={() => next(false)} accessibilityLabel="Următoarea" style={[s.round, { backgroundColor: C.surface2 }]}>
          <X size={28} color={C.text} />
        </Pressable>
        <Pressable onPress={() => next(true)} accessibilityLabel="Îmi place" style={[s.round, s.glow]}>
          <Heart size={28} color="#000" fill="#fff" />
        </Pressable>
      </View>
    </View>
  );
}

// One clip of the cut. Every clip has its own player, so the next cut starts without a gap.
function Layer({ clip, on }: { clip: MontageClip; on: boolean }) {
  const player = useVideoPlayer(clip.url, (p) => {
    p.muted = true;
    p.loop = true;
  });
  useEffect(() => {
    if (on) {
      setPlayer(player, { currentTime: 0 });
      player.play();
    } else player.pause();
  }, [on, player]);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: on ? 1 : 0 }]}>
      <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} surfaceType="textureView" />
    </View>
  );
}

// Plays the clips back-to-back, cut on the beat, original audio muted (the web MontagePlayer, for votes).
function Montage({
  clips,
  hook,
  brandName,
  brandColor = C.brand2,
  height,
  active,
  beatsPerCut = 2,
}: {
  clips: MontageClip[];
  hook?: string;
  brandName?: string;
  brandColor?: string;
  height: number;
  active: boolean;
  beatsPerCut?: number;
}) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const progress = useState(() => new Animated.Value(0))[0];
  const cut = BEAT_S * beatsPerCut * 1000;
  const total = clips.length;
  const run = playing && active;

  // Advance on the beat, looping.
  useEffect(() => {
    if (!run || total === 0) return;
    progress.setValue(0);
    Animated.timing(progress, { toValue: 1, duration: cut, easing: Easing.linear, useNativeDriver: false }).start();
    const t = setTimeout(() => setIndex((n) => (n + 1 < total ? n + 1 : 0)), cut);
    return () => clearTimeout(t);
  }, [index, run, total, cut, progress]);

  if (total === 0)
    return (
      <View style={[s.player, { height, alignItems: "center", justifyContent: "center", backgroundColor: C.surface2 }]}>
        <T size={14} color={C.muted}>
          Încă nu sunt clipuri aprobate
        </T>
      </View>
    );

  return (
    <View style={[s.player, { height }]}>
      {clips.map((c, i) => (
        <Layer key={c.id + i} clip={c} on={i === index && run} />
      ))}

      {/* Story-style progress */}
      <View style={s.bars}>
        {clips.map((c, i) => (
          <View key={c.id + "bar" + i} style={s.bar}>
            <Animated.View
              style={{
                height: "100%",
                backgroundColor: "#fff",
                width: i < index ? "100%" : i === index ? progress.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) : "0%",
              }}
            />
          </View>
        ))}
      </View>

      {/* Hook on the first cut */}
      {hook && index === 0 && (
        <View style={{ position: "absolute", left: 20, right: 20, top: "33%", alignItems: "center" }}>
          <T v="display" size={30} color="#000" style={{ backgroundColor: "#fff", paddingHorizontal: 8, paddingVertical: 4, textAlign: "center", lineHeight: 36 }}>
            {hook}
          </T>
        </View>
      )}

      {brandName && (
        <View style={{ position: "absolute", bottom: 64, left: 16, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4, backgroundColor: brandColor }}>
          <T v="bold" size={12} color="#000">
            {brandName}
          </T>
        </View>
      )}

      <View style={s.badge}>
        <Music2 size={12} color="rgba(255,255,255,0.9)" />
        <T size={11} color="rgba(255,255,255,0.9)">
          Sunet original înlocuit
        </T>
      </View>

      <Pressable onPress={() => setPlaying(!playing)} accessibilityLabel={playing ? "Pauză" : "Play"} style={s.playBtn}>
        {playing ? <Pause size={18} color="#000" /> : <Play size={18} color="#000" />}
      </Pressable>

      {!run && <LinearGradient pointerEvents="none" colors={["transparent", "rgba(0,0,0,0.25)"]} style={StyleSheet.absoluteFill} />}
    </View>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, minHeight: 500, alignItems: "center", justifyContent: "center", gap: 14, paddingHorizontal: 24 },
  round: { width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center" },
  glow: { backgroundColor: C.brand, shadowColor: C.brand, shadowOpacity: 0.55, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
  player: { width: "100%", borderRadius: 24, overflow: "hidden", backgroundColor: "#000" },
  bars: { position: "absolute", left: 12, right: 12, top: 12, flexDirection: "row", gap: 4 },
  bar: { flex: 1, height: 2, borderRadius: 999, overflow: "hidden", backgroundColor: "rgba(255,255,255,0.3)" },
  badge: {
    position: "absolute",
    bottom: 16,
    left: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 999,
    backgroundColor: "rgba(0,0,0,0.5)",
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  playBtn: {
    position: "absolute",
    bottom: 12,
    right: 12,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
  },
});
