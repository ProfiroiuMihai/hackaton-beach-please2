import { useEvent } from "expo";
import { Image } from "expo-image";
import { useFocusEffect } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import { Play } from "lucide-react-native";
import { useCallback, useRef } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { media } from "@/lib/api";
import { C } from "@/theme";
import { Fade, T } from "./ui";
import { setPlayer } from "@/lib/video";

// Festival-goer video card ("Hear it from them" on beach-please.ro). Tap to play with sound.
// The video only loads on the first tap.
export function StoryCard({ name, from, video, poster }: { name: string; from: string; video: string; poster: string }) {
  const player = useVideoPlayer(null, (p) => {
    p.loop = true;
  });
  const loaded = useRef(false);
  const { isPlaying } = useEvent(player, "playingChange", { isPlaying: player.playing });

  // Leaving the screen stops the sound.
  useFocusEffect(
    useCallback(() => {
      return () => player.pause();
    }, [player]),
  );

  const toggle = async () => {
    if (player.playing) return player.pause();
    if (!loaded.current) {
      loaded.current = true;
      await player.replaceAsync(media(video) ?? null);
    }
    setPlayer(player, { muted: false });
    player.play();
  };

  return (
    <Pressable onPress={toggle} style={s.card}>
      <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} surfaceType="textureView" />
      {!isPlaying && <Image source={{ uri: media(poster) }} style={StyleSheet.absoluteFill} contentFit="cover" />}
      <Fade colors={["transparent", "transparent", "rgba(0,0,0,0.85)"]} />
      {!isPlaying && (
        <View style={s.play}>
          <Play size={14} color="#fff" fill="#fff" />
        </View>
      )}
      <View style={{ position: "absolute", left: 12, right: 12, bottom: 12 }}>
        <T v="display" size={20}>
          {name}
        </T>
        <T v="semibold" size={11} color="rgba(255,255,255,0.75)">
          {from}
        </T>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: {
    width: 144,
    aspectRatio: 9 / 16,
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: C.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.12)",
  },
  play: {
    position: "absolute",
    right: 8,
    top: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.material,
    borderWidth: 1,
    borderColor: C.edge2,
  },
});
