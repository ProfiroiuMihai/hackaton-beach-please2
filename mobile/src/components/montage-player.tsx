import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useVideoPlayer, VideoView } from "expo-video";
import { Music2, Pause, Play, Volume2, VolumeX } from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { C } from "@/theme";
import { BEAT_S, playBeat } from "./beat";
import { T } from "./ui";
import { setPlayer } from "@/lib/video";

export type MontageClip = { id: string; url: string; poster?: string | null; label?: string };

type Props = {
  clips: MontageClip[];
  hook?: string;
  title?: string;
  brandName?: string;
  brandColor?: string;
  endCard?: string;
  autoPlay?: boolean;
  loop?: boolean;
  beatsPerCut?: number;
  style?: StyleProp<ViewStyle>;
  onPlayingChange?: (playing: boolean) => void;
  showAudioBadge?: boolean;
};

// Plays clips back-to-back, cut on the beat, original audio muted and replaced
// by the festival beat. It is the "edit" for both promos and personal films.
export function MontagePlayer({
  clips,
  hook,
  title,
  brandName,
  brandColor = "#e24cf8",
  endCard,
  autoPlay = false,
  loop = true,
  beatsPerCut = 4,
  style,
  onPlayingChange,
  showAudioBadge = true,
}: Props) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(autoPlay);
  const [sound, setSound] = useState(false);
  const [ended, setEnded] = useState(false);
  const [width, setWidth] = useState(320);
  const stopBeat = useRef<null | (() => void)>(null);
  const prog = useState(() => new Animated.Value(0))[0];
  const cut = BEAT_S * beatsPerCut * 1000;
  const total = clips.length;

  useEffect(() => onPlayingChange?.(playing), [playing, onPlayingChange]);

  const stopSound = useCallback(() => {
    stopBeat.current?.();
    stopBeat.current = null;
    setSound(false);
  }, []);

  // Advance on the beat.
  useEffect(() => {
    if (!playing || ended || total === 0) return;
    const t = setTimeout(() => {
      if (index + 1 < total) setIndex(index + 1);
      else if (endCard) setEnded(true);
      else if (loop) setIndex(0);
      else {
        stopSound();
        setPlaying(false);
      }
    }, cut);
    return () => clearTimeout(t);
  }, [index, playing, ended, total, cut, loop, endCard, stopSound]);

  // Story-style progress for the clip on screen.
  useEffect(() => {
    prog.setValue(0);
    if (!playing || ended) return;
    const a = Animated.timing(prog, { toValue: 1, duration: cut, easing: Easing.linear, useNativeDriver: false });
    a.start();
    return () => a.stop();
  }, [index, playing, ended, cut, prog]);

  // End card holds for 2 bars then loops.
  useEffect(() => {
    if (!ended) return;
    const t = setTimeout(() => {
      if (loop) {
        setEnded(false);
        setIndex(0);
      } else {
        stopSound();
        setPlaying(false);
      }
    }, cut);
    return () => clearTimeout(t);
  }, [ended, loop, cut, stopSound]);

  useEffect(() => () => stopBeat.current?.(), []);

  const toggleSound = () => {
    if (sound) return stopSound();
    stopBeat.current = playBeat();
    setSound(true);
    if (!playing) setPlaying(true);
  };

  if (total === 0) {
    return (
      <View style={[s.empty, style]}>
        <T size={14} color={C.muted}>
          Încă nu sunt clipuri aprobate
        </T>
      </View>
    );
  }

  // Only the clip on screen and its neighbours hold a video decoder.
  const near = (i: number) => Math.abs(i - index) <= 1 || (index === total - 1 && i === 0);
  const showHook = Boolean(hook) && index === 0 && !ended;
  const label = clips[index]?.label;

  return (
    <View style={[s.box, style]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {clips.map((c, i) =>
        near(i) ? (
          <ClipLayer key={c.id + i} url={c.url} poster={c.poster} active={i === index && !ended} playing={playing && i === index && !ended} />
        ) : null,
      )}

      {/* Story-style progress */}
      <View style={s.bars}>
        {clips.map((c, i) => (
          <View key={c.id + "bar" + i} style={s.bar}>
            <Animated.View
              style={{
                height: "100%",
                backgroundColor: "#fff",
                width: i < index || ended ? "100%" : i === index ? prog.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) : "0%",
              }}
            />
          </View>
        ))}
      </View>

      {title ? (
        <T v="semibold" size={12} color="rgba(255,255,255,0.8)" style={s.title}>
          {title.toUpperCase()}
        </T>
      ) : null}

      {/* Hook on the first cut */}
      {showHook ? (
        <FadeIn key="hook" from={20} style={s.hook}>
          <T v="display" size={width * 0.08} color="#000" style={{ backgroundColor: "#fff", paddingHorizontal: 8, paddingVertical: 4, textAlign: "center" }}>
            {hook}
          </T>
        </FadeIn>
      ) : null}

      {/* Chapter label, e.g. "23:23 · Main Stage" */}
      {label && !ended && !showHook ? (
        <FadeIn key={"label" + index} fromX={-12} style={s.label}>
          <T v="display" size={width * 0.06} color="#000" style={{ backgroundColor: C.brand, paddingHorizontal: 8, paddingVertical: 2, alignSelf: "flex-start" }}>
            {label}
          </T>
        </FadeIn>
      ) : null}

      {/* End card */}
      {ended ? (
        <FadeIn key="end" style={StyleSheet.absoluteFill}>
          <LinearGradient colors={[brandColor, "#050505"]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={s.end}>
            <T v="display" size={width * 0.09} style={{ textAlign: "center" }}>
              {endCard}
            </T>
            {brandName ? (
              <T size={14} color="rgba(255,255,255,0.8)" style={{ marginTop: 12 }}>
                oferit de {brandName}
              </T>
            ) : null}
          </LinearGradient>
        </FadeIn>
      ) : null}

      {brandName && !ended ? (
        <View style={[s.brand, { backgroundColor: brandColor }]}>
          <T v="bold" size={12} color="#000">
            {brandName}
          </T>
        </View>
      ) : null}

      {showAudioBadge ? (
        <View style={s.badge}>
          <Music2 size={12} color="rgba(255,255,255,0.9)" />
          <T size={11} color="rgba(255,255,255,0.9)">
            Sunet original înlocuit
          </T>
        </View>
      ) : null}

      <View style={s.controls}>
        <Pressable onPress={toggleSound} style={[s.round, { backgroundColor: "rgba(0,0,0,0.5)" }]} accessibilityLabel={sound ? "Oprește sunetul" : "Pornește sunetul"}>
          {sound ? <Volume2 size={18} color="#fff" /> : <VolumeX size={18} color="#fff" />}
        </Pressable>
        <Pressable
          onPress={() => {
            if (playing) stopSound();
            setPlaying(!playing);
          }}
          style={[s.round, { backgroundColor: "#fff" }]}
          accessibilityLabel={playing ? "Pauză" : "Play"}
        >
          {playing ? <Pause size={18} color="#000" /> : <Play size={18} color="#000" />}
        </Pressable>
      </View>
    </View>
  );
}

function ClipLayer({ url, poster, active, playing }: { url: string; poster?: string | null; active: boolean; playing: boolean }) {
  const player = useVideoPlayer(url, (p) => {
    p.muted = true;
    p.loop = false;
  });
  useEffect(() => {
    try {
      if (playing) {
        setPlayer(player, { currentTime: 0 });
        player.play();
      } else player.pause();
    } catch {}
  }, [playing, player]);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: active ? 1 : 0 }]}>
      {poster ? <Image source={{ uri: poster }} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
      <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} surfaceType="textureView" />
    </View>
  );
}

function FadeIn({ children, from = 0, fromX = 0, style }: { children: React.ReactNode; from?: number; fromX?: number; style?: StyleProp<ViewStyle> }) {
  const a = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    Animated.spring(a, { toValue: 1, useNativeDriver: true, damping: 16 }).start();
  }, [a]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        style,
        {
          opacity: a,
          transform: [
            { translateY: a.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) },
            { translateX: a.interpolate({ inputRange: [0, 1], outputRange: [fromX, 0] }) },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

const s = StyleSheet.create({
  box: { position: "relative", overflow: "hidden", borderRadius: 24, backgroundColor: "#000" },
  empty: { alignItems: "center", justifyContent: "center", borderRadius: 24, backgroundColor: C.surface2 },
  bars: { position: "absolute", left: 12, right: 12, top: 12, zIndex: 10, flexDirection: "row", gap: 4 },
  bar: { flex: 1, height: 2, borderRadius: 999, overflow: "hidden", backgroundColor: "rgba(255,255,255,0.3)" },
  title: { position: "absolute", left: 16, top: 24, zIndex: 10, letterSpacing: 1.2 },
  hook: { position: "absolute", left: 20, right: 20, top: "33%", zIndex: 10, alignItems: "center" },
  label: { position: "absolute", left: 16, right: 16, bottom: 96, zIndex: 10 },
  end: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  brand: { position: "absolute", left: 16, bottom: 64, zIndex: 10, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 },
  badge: {
    position: "absolute",
    left: 16,
    bottom: 16,
    zIndex: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 999,
    backgroundColor: "rgba(0,0,0,0.5)",
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  controls: { position: "absolute", right: 12, bottom: 12, zIndex: 10, flexDirection: "row", gap: 8 },
  round: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
});
