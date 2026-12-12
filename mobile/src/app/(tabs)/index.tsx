import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Link, useFocusEffect, type Href } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import { ArrowRight, Clock, Vote } from "lucide-react-native";
import { useCallback } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StoryCard } from "@/components/story-card";
import { Btn, Card, Fade, HList, LiveDot, Pill, Screen, SectionTitle, T, Tap, Ticker } from "@/components/ui";
import { media, useApi } from "@/lib/api";
import { FESTIVAL, festivalClips, lineup, news, nowPlaying, questCover, stories, tickerItems } from "@/lib/festival";
import type { QuestCard } from "@/lib/types";
import { C, SUNSET } from "@/theme";

const logo = require("@/assets/images/bp/logo.webp");

// Muted looping clip that plays only while Home is on screen.
function LoopVideo({ src, poster }: { src: string; poster?: string }) {
  const player = useVideoPlayer(media(src) ?? null, (p) => {
    p.muted = true;
    p.loop = true;
    p.play();
  });
  useFocusEffect(
    useCallback(() => {
      player.play();
      return () => player.pause();
    }, [player]),
  );
  return (
    <>
      {poster && <Image source={{ uri: media(poster) }} style={StyleSheet.absoluteFill} contentFit="cover" />}
      <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} surfaceType="textureView" />
    </>
  );
}

export default function Home() {
  const insets = useSafeAreaInsets();
  const { data, loading, reload } = useApi<{ quests: QuestCard[]; variants: number }>("home");
  const quests = data?.quests ?? [];
  const variants = data?.variants ?? 0;
  // The challenge tied to the concert on now, if there is one.
  const liveQuest = quests.find((q) => q.target?.artist === nowPlaying.artist);

  return (
    <Screen top={false} onRefresh={reload} refreshing={loading && Boolean(data)}>
      <View style={{ height: insets.top, backgroundColor: C.bg }} />
      <Ticker items={tickerItems} />

      {/* Hero: thermal crowd video + logo + primary actions, as on the app's home screen. */}
      <View style={{ height: 540, overflow: "hidden" }}>
        <LoopVideo src="/media/bp/hero.mp4" poster="/media/bp/hero.jpg" />
        <Fade colors={["rgba(0,0,0,0.6)", "rgba(0,0,0,0.05)", "rgba(0,0,0,0.85)"]} />
        <View style={{ flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 20, paddingTop: 16 }}>
          <View>
            <T v="extrabold" size={11} style={{ textTransform: "uppercase" }}>
              🇷🇴 {FESTIVAL.dates}
            </T>
            <T v="extrabold" size={11} color="rgba(255,255,255,0.7)" style={{ textTransform: "uppercase" }}>
              {FESTIVAL.place}
            </T>
          </View>
          <T v="extrabold" size={11} color={C.brand2} style={{ textTransform: "uppercase", textAlign: "right" }}>
            {"The world's largest\nhip-hop festival"}
          </T>
        </View>
        <View style={{ marginTop: 56, alignItems: "center", paddingHorizontal: 32 }}>
          <Image source={logo} style={{ width: 256, aspectRatio: 384 / 289 }} contentFit="contain" accessibilityLabel="Beach, Please!" />
          <Btn href="/quests" style={{ marginTop: 36, width: "100%", maxWidth: 260 }}>
            <T v="heavy" size={15} color="#000" style={{ letterSpacing: 1.8 }}>
              Joacă Quests
            </T>
          </Btn>
          <View style={{ marginTop: 12, flexDirection: "row", gap: 12, width: "100%", maxWidth: 260 }}>
            <Btn kind="quiet" href="/lineup" style={{ flex: 1, paddingVertical: 12 }}>
              <T v="caps" size={11} color={C.brand}>
                Line-up
              </T>
            </Btn>
            <Btn kind="quiet" href="/me" style={{ flex: 1, paddingVertical: 12 }}>
              <T v="caps" size={11} color={C.brand}>
                Puncte
              </T>
            </Btn>
          </View>
        </View>
      </View>

      <View style={{ marginTop: -32, borderTopLeftRadius: 32, borderTopRightRadius: 32, backgroundColor: C.bg, paddingTop: 24 }}>
        {/* Now on stage */}
        <View style={{ paddingHorizontal: 20 }}>
          <Tap href={liveQuest ? { pathname: "/quests/[id]", params: { id: liveQuest.id } } : "/lineup"}>
            <Card style={{ height: liveQuest ? 212 : 176 }}>
              {nowPlaying.photo && (
                <Image source={{ uri: media(nowPlaying.photo) }} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="top" />
              )}
              <Fade colors={["rgba(0,0,0,0.9)", "rgba(0,0,0,0.5)", "transparent"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} />
              <View style={{ flex: 1, justifyContent: "flex-end", padding: 20 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <LiveDot />
                  <T v="caps" size={10} color={C.brand}>
                    Acum pe {nowPlaying.stage}
                  </T>
                </View>
                <T v="display" size={44} style={{ marginTop: 4 }}>
                  {nowPlaying.artist}
                </T>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <Clock size={13} color="rgba(255,255,255,0.75)" />
                  <T v="semibold" size={12} color="rgba(255,255,255,0.75)">
                    {nowPlaying.time} · Ziua {nowPlaying.day}
                  </T>
                </View>
                {liveQuest && (
                  <View style={s.livePill}>
                    <T v="bold" size={12} color="#000" numberOfLines={1} style={{ flexShrink: 1 }}>
                      Provocare acum: {liveQuest.title}
                    </T>
                    <T v="display" size={14} color="#000">
                      +{liveQuest.points}
                    </T>
                  </View>
                )}
              </View>
            </Card>
          </Tap>
        </View>

        {/* Live quests */}
        <View style={{ marginTop: 32 }}>
          <SectionTitle href="/quests">Misiuni live</SectionTitle>
          <HList>
            {quests.map((q) => {
              const cover = questCover(q);
              return (
                <Tap key={q.id} href={`/quests/${q.id}` as Href}>
                  <Card style={{ width: 192, height: 256 }}>
                    <Image source={{ uri: media(cover) }} style={StyleSheet.absoluteFill} contentFit="cover" />
                    <Fade colors={["transparent", "rgba(0,0,0,0.3)", "#000"]} />
                    <View style={{ position: "absolute", left: 12, right: 12, bottom: 12 }}>
                      <Pill bg={q.brand.color} style={{ alignSelf: "flex-start", paddingVertical: 2 }}>
                        {q.brand.is_festival ? "Festival" : q.brand.name}
                      </Pill>
                      <T v="display" size={26} style={{ marginTop: 8 }}>
                        {q.title}
                      </T>
                      <T v="heavy" size={14} color={C.brand} style={{ marginTop: 4 }}>
                        +{q.points} pct
                      </T>
                    </View>
                  </Card>
                </Tap>
              );
            })}
            {quests.length === 0 &&
              [0, 1].map((i) => <Card key={i} style={{ width: 192, height: 256, backgroundColor: C.surface2, opacity: loading ? 1 : 0.4 }} />)}
          </HList>
        </View>

        {variants > 0 && (
          <View style={{ marginTop: 24, paddingHorizontal: 20 }}>
            <Tap href="/vote">
              <LinearGradient colors={SUNSET} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={s.vote}>
                <View style={s.voteIcon}>
                  <Vote size={22} color="#fff" />
                </View>
                <View style={{ flex: 1 }}>
                  <T v="heavy" size={14}>
                    Votează reclama de mâine
                  </T>
                  <T size={12} color="rgba(255,255,255,0.8)">
                    AI-ul a montat {variants} reclame din clipurile voastre. Cea votată rulează mâine pe ecrane.
                  </T>
                </View>
                <ArrowRight size={18} color="#fff" />
              </LinearGradient>
            </Tap>
          </View>
        )}

        {/* Live from the festival: short muted loops, like the app's story row. */}
        <View style={{ marginTop: 36 }}>
          <SectionTitle>Live din festival</SectionTitle>
          <HList>
            {festivalClips.map((c) => (
              <Card key={c.video} style={{ width: 128, aspectRatio: 9 / 16 }}>
                <LoopVideo src={c.video} poster={c.poster} />
                <Fade colors={["transparent", "transparent", "rgba(0,0,0,0.8)"]} />
                <View style={s.live}>
                  <LiveDot size={6} />
                  <T v="caps" size={8} color={C.brand}>
                    Live
                  </T>
                </View>
                <T v="display" size={18} style={{ position: "absolute", left: 10, right: 10, bottom: 10 }}>
                  {c.label}
                </T>
              </Card>
            ))}
          </HList>
        </View>

        {/* Announcements */}
        <View style={{ marginTop: 36 }}>
          <SectionTitle>Announcements</SectionTitle>
          <View style={{ paddingHorizontal: 20, gap: 24 }}>
            {news.map((n) => (
              <Link key={n.title} href={n.href} asChild>
                <Pressable>
                  <Card>
                    <Image source={{ uri: media(n.image) }} style={{ width: "100%", aspectRatio: 16 / 10 }} contentFit="cover" />
                  </Card>
                  <T v="caps" size={10} color={C.brand} style={{ marginTop: 12 }}>
                    {n.date}
                  </T>
                  <T v="heavy" size={17} style={{ marginTop: 4, lineHeight: 22 }}>
                    {n.title}
                  </T>
                  <T size={13} color={C.muted} style={{ marginTop: 6, lineHeight: 20 }}>
                    {n.body}
                  </T>
                  <T v="caps" size={10} style={{ marginTop: 8 }}>
                    Vezi mai mult →
                  </T>
                </Pressable>
              </Link>
            ))}
          </View>
        </View>

        {/* Festival-goer stories */}
        <View style={{ marginTop: 36 }}>
          <SectionTitle>Hear it from them</SectionTitle>
          <T size={13} color={C.muted} style={{ marginTop: -4, marginBottom: 12, paddingHorizontal: 20 }}>
            150.000+ oameni au fost aici vara trecută. Apasă ca să vezi de ce.
          </T>
          <HList>
            {stories.map((st) => (
              <StoryCard key={st.name} {...st} />
            ))}
          </HList>
        </View>

        {/* Next up */}
        <View style={{ marginTop: 36, paddingHorizontal: 20 }}>
          <T v="heavy" size={22} style={{ marginBottom: 12 }}>
            Urmează
          </T>
          <Card>
            {lineup.slice(3, 6).map((a, i) => (
              <View key={a.artist} style={[s.next, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line }]}>
                {a.photo ? (
                  <Image source={{ uri: media(a.photo) }} style={{ width: 44, height: 44, borderRadius: 12 }} contentFit="cover" />
                ) : (
                  <View style={[s.initials, s.center]}>
                    <T v="display" size={18} color={C.brand}>
                      {a.artist
                        .split(" ")
                        .map((w) => w[0])
                        .join("")}
                    </T>
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <T v="display" size={20}>
                    {a.artist}
                  </T>
                  <T v="semibold" size={11} color={C.muted}>
                    {a.stage}
                  </T>
                </View>
                <T v="display" size={20} color={C.brand}>
                  {a.time}
                </T>
              </View>
            ))}
          </Card>
        </View>
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  center: { alignItems: "center", justifyContent: "center" },
  livePill: { marginTop: 10, alignSelf: "flex-start", maxWidth: "100%", flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 999, backgroundColor: C.brand, paddingHorizontal: 12, paddingVertical: 6 },
  vote: { flexDirection: "row", alignItems: "center", gap: 16, borderRadius: 24, padding: 16 },
  voteIcon: { width: 48, height: 48, borderRadius: 16, backgroundColor: "rgba(0,0,0,0.25)", alignItems: "center", justifyContent: "center" },
  live: {
    position: "absolute",
    left: 10,
    top: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 999,
    backgroundColor: "rgba(0,0,0,0.5)",
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  next: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  initials: { width: 44, height: 44, borderRadius: 12, backgroundColor: C.surface3 },
});
