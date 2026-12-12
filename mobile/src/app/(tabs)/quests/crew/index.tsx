import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams, type Href } from "expo-router";
import { Camera, ChevronRight, Flame, Plus, Smartphone } from "lucide-react-native";
import { useRef, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet, View, useWindowDimensions, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AiPick } from "@/components/ai-pick";
import { AddToCrew, CrewInvite, CrewName, JoinByCode, LeaveCrew } from "@/components/crew-setup";
import { QuestsNav } from "@/components/quests-nav";
import { Avatar, Btn, Card, ErrorView, Fade, Loading, T, Tap } from "@/components/ui";
import { useApi } from "@/lib/api";
import { pickAndUploadPhoto } from "@/lib/upload";
import { useSession } from "@/lib/session";
import type { Clip, CrewRow, Participant, Person } from "@/lib/types";
import { C, TAB_SPACE } from "@/theme";

type Data = { me: Participant | null; crews?: CrewRow[]; friends?: Person[]; crew?: CrewRow | null; clips?: Clip[] };

export default function CrewScreen() {
  const sp = useLocalSearchParams<{ welcome?: string; next?: string }>();
  const welcome = sp.welcome === "1";
  const next = (typeof sp.next === "string" && sp.next.startsWith("/") ? sp.next : "/quests") as Href;
  const { me } = useSession();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const scroll = useRef<ScrollViewInstance>(null);
  const { data, error, loading, reload } = useApi<Data>(me ? "crew" : null);
  const [uploading, setUploading] = useState(false);

  const changePhoto = async () => {
    setUploading(true);
    try {
      if (await pickAndUploadPhoto("crew")) await reload();
    } catch {
    } finally {
      setUploading(false);
    }
  };

  // After making, joining or leaving a crew: fresh data and back to the top, as on the web.
  const changed = () => {
    reload();
    scroll.current?.scrollTo({ y: 0, animated: true });
  };

  const page = (children: React.ReactNode) => (
    <ScrollView
      ref={scroll}
      style={{ flex: 1, backgroundColor: C.bg }}
      contentContainerStyle={{ paddingTop: Math.max(insets.top, 16) + 8, paddingBottom: TAB_SPACE + insets.bottom }}
      showsVerticalScrollIndicator={false}
      refreshControl={me ? <RefreshControl refreshing={loading && Boolean(data)} onRefresh={reload} tintColor={C.brand} /> : undefined}
    >
      {children}
    </ScrollView>
  );

  if (!me)
    return page(
      <View style={{ paddingHorizontal: 20 }}>
        <T v="display" size={48}>
          Gașca
        </T>
        <View style={{ marginTop: 16 }}>
          <QuestsNav />
        </View>
        <Card style={{ marginTop: 24, padding: 24, alignItems: "center" }}>
          <T size={48}>🤝</T>
          <T size={14} color={C.muted} style={{ marginTop: 12, textAlign: "center" }}>
            Intră în joc, fă-ți gașca și apropiați telefoanele ca să vă adăugați.
          </T>
          <Btn title="Intră în joc" href={{ pathname: "/join", params: { next: "/quests/crew" } }} style={{ marginTop: 20 }} />
        </Card>
      </View>,
    );

  if (!data) return error ? <ErrorView error={error} onRetry={reload} /> : <Loading />;

  const crews = data.crews ?? [];
  const friends = data.friends ?? [];
  const crew = data.crew ?? null;
  const clips = data.clips ?? [];
  const crewFires = clips.reduce((a, c) => a + c.fires, 0);
  const memberIds = new Set(crew?.members.map((m) => m.id));
  const memberW = (width - 80 - 24) / 4;
  const clipW = (width - 40 - 16) / 3;

  return page(
    <>
      <View style={{ paddingHorizontal: 20, paddingBottom: 16 }}>
        {welcome ? (
          <>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <T v="caps" size={10} color={C.brand}>
                Bun venit, {me.name}
              </T>
              <Pressable onPress={() => router.replace(next)}>
                <T v="bold" size={12} color={C.muted}>
                  {crew ? "Gata →" : "Sari peste"}
                </T>
              </Pressable>
            </View>
            <T v="display" size={48} style={{ marginTop: 12 }}>
              {crew ? "Gașca e gata" : "Ai venit cu gașca?"}
            </T>
            <T size={14} color={C.muted} style={{ marginTop: 8 }}>
              {crew
                ? "Adaugă-ți prietenii: apropiați telefoanele. Fiecare om în plus deblochează quest-uri mai mari."
                : "Apropiați telefoanele și gașca se face singură. Cu gașca deblocați quest-urile mari."}
            </T>
          </>
        ) : (
          <>
            <T v="display" size={48}>
              Gașca
            </T>
            <View style={{ marginTop: 16 }}>
              <QuestsNav />
            </View>
          </>
        )}
      </View>

      <View style={{ paddingHorizontal: 20, gap: 16 }}>
        {crew ? (
          <>
            <View style={{ borderRadius: 28, overflow: "hidden", padding: 20 }}>
              <LinearGradient
                colors={[`${crew.color}33`, C.surface]}
                locations={[0, 0.7]}
                start={{ x: 0.15, y: 0 }}
                end={{ x: 0.85, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
                <Pressable onPress={changePhoto} disabled={uploading} accessibilityLabel="Pune o poză a gaștii" style={s.crewPhoto}>
                  {crew.photo ? (
                    <Image source={{ uri: crew.photo }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
                  ) : (
                    <View style={{ alignItems: "center", gap: 2 }}>
                      <Camera size={22} color="rgba(255,255,255,0.85)" />
                      <T v="caps" size={8} color="rgba(255,255,255,0.7)">
                        Poză
                      </T>
                    </View>
                  )}
                  {uploading && <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,0,0,0.5)" }]} />}
                </Pressable>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <CrewName name={crew.name} onChange={reload} />
                  <T size={12} color="rgba(255,255,255,0.75)" style={{ marginTop: 6 }}>
                    locul {crew.rank} din {crews.length} · {crew.points} pct · {crewFires} 🔥
                  </T>
                  {crew.name.startsWith("Gașca lui ") && (
                    <T v="semibold" size={11} color={C.brand} style={{ marginTop: 4 }}>
                      Apasă pe nume ca să-i dați unul al vostru
                    </T>
                  )}
                </View>
              </View>
              <View style={{ marginTop: 20, flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {crew.members.map((m) => (
                  <Tap
                    key={m.id}
                    href={m.id === me.id ? "/me" : { pathname: "/u/[code]", params: { code: m.code } }}
                    style={{ width: memberW, alignItems: "center", gap: 4 }}
                  >
                    <Avatar name={m.name} color={m.color} photo={m.photo} size={56} />
                    <T v="semibold" size={11} numberOfLines={1} style={{ width: "100%", textAlign: "center" }}>
                      {m.id === me.id ? "Tu" : m.name}
                    </T>
                  </Tap>
                ))}
                <Tap href="/quests/crew/connect" style={{ width: memberW, alignItems: "center", gap: 4 }}>
                  <View
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: 28,
                      borderWidth: 2,
                      borderStyle: "dashed",
                      borderColor: "rgba(255,255,255,0.3)",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Plus size={22} color="rgba(255,255,255,0.8)" />
                  </View>
                  <T v="semibold" size={11} color={C.muted}>
                    Adaugă
                  </T>
                </Tap>
              </View>
            </View>
            <Tap href={{ pathname: "/g/[code]", params: { code: crew.code } }} style={s.crewLink}>
              <T v="bold" size={13} color={C.brand}>
                Profilul găștii: clipuri și provocări
              </T>
              <ChevronRight size={16} color={C.brand} />
            </Tap>
            {welcome && <Btn title="Gata, la misiuni" onPress={() => router.replace(next)} />}
            <AiPick size={crew.members.length} />
            <CrewInvite code={crew.code} name={crew.name} />
          </>
        ) : (
          <>
            <Tap href="/quests/crew/connect" style={{ flexDirection: "row", alignItems: "center", gap: 16, borderRadius: 28, backgroundColor: C.brand, padding: 20 }}>
              <View style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: "rgba(0,0,0,0.15)", alignItems: "center", justifyContent: "center" }}>
                <Smartphone size={26} color="#000" />
              </View>
              <View style={{ flex: 1 }}>
                <T v="display" size={30} color="#000">
                  Apropie telefoanele
                </T>
                <T v="semibold" size={13} color="rgba(0,0,0,0.75)" style={{ marginTop: 4 }}>
                  Intri în gașca prietenului, sau îl adaugi în a ta
                </T>
              </View>
              <ChevronRight size={22} color="#000" />
            </Tap>
            <T size={13} color={C.muted} style={{ textAlign: "center", paddingHorizontal: 12, lineHeight: 19 }}>
              Gașca se face singură când vă apropiați telefoanele. Numele și poza le puneți după.
            </T>
            <JoinByCode onChange={changed} />
            {welcome && (
              <Pressable onPress={() => router.replace(next)} style={{ paddingVertical: 12, alignItems: "center" }}>
                <T v="semibold" size={14} color={C.muted}>
                  Mai târziu, merg singur →
                </T>
              </Pressable>
            )}
          </>
        )}

        {clips.length > 0 && (
          <View style={{ paddingTop: 8 }}>
            <T v="heavy" size={14} style={{ marginBottom: 12 }}>
              Clipurile gaștii
            </T>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {clips.map((c) => (
                <Tap
                  key={c.id}
                  href={{ pathname: "/quests/feed", params: { clip: c.id } }}
                  style={{ width: clipW, aspectRatio: 9 / 16, borderRadius: 16, overflow: "hidden", backgroundColor: C.surface2 }}
                >
                  {c.poster && <Image source={{ uri: c.poster }} style={StyleSheet.absoluteFill} contentFit="cover" />}
                  {c.status === "pending" && (
                    <View style={{ position: "absolute", left: 6, top: 6, borderRadius: 999, backgroundColor: "rgba(0,0,0,0.6)", paddingHorizontal: 6, paddingVertical: 2 }}>
                      <T v="caps" size={8} color={C.wait}>
                        în verificare
                      </T>
                    </View>
                  )}
                  <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 40 }}>
                    <Fade colors={["transparent", "rgba(0,0,0,0.85)"]} />
                    <View style={{ position: "absolute", left: 6, bottom: 6, flexDirection: "row", alignItems: "center", gap: 4 }}>
                      <Flame size={10} color={C.fire} />
                      <T v="bold" size={10}>
                        {c.fires}
                      </T>
                    </View>
                  </View>
                </Tap>
              ))}
            </View>
          </View>
        )}

        <View style={{ paddingTop: 8 }}>
          <View style={{ marginBottom: 12, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" }}>
            <T v="heavy" size={14}>
              Prieteni de la festival
            </T>
            <Pressable onPress={() => router.push("/quests/crew/connect")}>
              <T v="caps" size={10} color={C.brand}>
                + Prieten
              </T>
            </Pressable>
          </View>
          {friends.length ? (
            <Card>
              {friends.map((f, i) => (
                <View
                  key={f.id}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 12,
                    paddingHorizontal: 16,
                    paddingVertical: 12,
                    borderTopWidth: i ? StyleSheet.hairlineWidth : 0,
                    borderTopColor: C.line,
                  }}
                >
                  <Tap href={{ pathname: "/u/[code]", params: { code: f.code } }} style={{ flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 12 }}>
                    <Avatar name={f.name} color={f.color} photo={f.photo} size={36} />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <T v="semibold" size={14} numberOfLines={1}>
                        {f.name}
                      </T>
                      <T size={11} color={C.muted}>
                        {memberIds.has(f.id) ? "în gașca ta" : f.how === "tap" ? "v-ați apropiat telefoanele" : f.how === "qr" ? "prin cod" : "din gașcă"}
                      </T>
                    </View>
                  </Tap>
                  {crew && !f.crew_id && <AddToCrew friendId={f.id} onChange={reload} />}
                </View>
              ))}
            </Card>
          ) : (
            <Tap href="/quests/crew/connect">
              <Card style={{ padding: 20 }}>
                <T size={14} color={C.muted} style={{ textAlign: "center" }}>
                  Încă niciun prieten nou. Apropie telefonul de al cuiva →
                </T>
              </Card>
            </Tap>
          )}
        </View>

        {crew && <LeaveCrew onChange={changed} />}
      </View>
    </>,
  );
}

const s = StyleSheet.create({
  crewPhoto: {
    width: 72,
    height: 72,
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: "rgba(0,0,0,0.3)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  crewLink: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 16,
    backgroundColor: "rgba(0,255,0,0.08)",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
});
