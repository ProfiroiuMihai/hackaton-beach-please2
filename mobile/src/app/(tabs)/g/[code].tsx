import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { ArrowLeft, Camera } from "lucide-react-native";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { CrewName } from "@/components/crew-setup";
import { ClipTile, QuestLine } from "@/components/profile-bits";
import { Stat } from "@/components/stat";
import { Avatar, Card, ErrorView, Fade, Loading, Screen, T, Tap } from "@/components/ui";
import { useApi } from "@/lib/api";
import type { Clip, CrewRow, Participant, QuestDone } from "@/lib/types";
import { pickAndUploadPhoto } from "@/lib/upload";
import { C } from "@/theme";

type Data = { me: Participant | null; crew: CrewRow; clips: Clip[]; quests: QuestDone[]; mine: boolean };

// A crew's page: photo, name, who is in it, the challenges they did and their clips.
export default function CrewProfile() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const { data, error, loading, reload } = useApi<Data>(code ? `g/${encodeURIComponent(code)}` : null);
  const [uploading, setUploading] = useState(false);

  if (!data && loading) return <Loading />;
  if (!data) return <ErrorView error={error ?? new Error("Nu există")} onRetry={reload} />;
  const { me, crew, clips, quests, mine } = data;
  const fires = clips.reduce((a, c) => a + c.fires, 0);

  const changePhoto = async () => {
    setUploading(true);
    try {
      if (await pickAndUploadPhoto("crew")) await reload();
    } catch {
    } finally {
      setUploading(false);
    }
  };

  return (
    <Screen onRefresh={reload} refreshing={loading} top={false}>
      {/* Cover: the crew's photo, or its members' faces on its colour. */}
      <View style={s.cover}>
        {crew.photo ? (
          <Image source={{ uri: crew.photo }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
        ) : (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: `${crew.color}33`, alignItems: "center", justifyContent: "center" }]}>
            <View style={{ flexDirection: "row" }}>
              {crew.members.slice(0, 5).map((m, i) => (
                <View key={m.id} style={{ marginLeft: i ? -18 : 0 }}>
                  <Avatar name={m.name} color={m.color} photo={m.photo} size={72} ring={C.bg} />
                </View>
              ))}
            </View>
          </View>
        )}
        <Fade colors={["rgba(0,0,0,0.45)", "transparent", C.bg]} />
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.navigate("/quests"))} style={s.back} accessibilityLabel="Înapoi">
          <ArrowLeft size={18} color="#fff" />
        </Pressable>
        {mine && (
          <Pressable onPress={changePhoto} disabled={uploading} style={s.photoBtn}>
            <Camera size={14} color="#000" />
            <T v="bold" size={12} color="#000">
              {uploading ? "Se încarcă…" : crew.photo ? "Schimbă poza" : "Pune o poză"}
            </T>
          </Pressable>
        )}
      </View>

      <View style={{ paddingHorizontal: 20, marginTop: -24 }}>
        <T v="caps" size={10} color={C.brand}>
          Gașcă · locul {crew.rank}
        </T>
        {mine ? (
          <View style={{ marginTop: 4 }}>
            <CrewName name={crew.name} size={44} onChange={reload} />
          </View>
        ) : (
          <T v="display" size={44} style={{ marginTop: 4 }}>
            {crew.name}
          </T>
        )}
        <View style={{ marginTop: 16, flexDirection: "row", gap: 8 }}>
          <Stat v={crew.points} l="puncte" />
          <Stat v={clips.length} l="clipuri" />
          <Stat v={fires} l="🔥 primite" />
        </View>

        <T v="heavy" size={14} style={{ marginTop: 28, marginBottom: 12 }}>
          {crew.members.length} oameni
        </T>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
          {crew.members.map((m) => (
            <Tap
              key={m.id}
              href={m.id === me?.id ? "/me" : { pathname: "/u/[code]", params: { code: m.code } }}
              style={{ width: 72, alignItems: "center", gap: 6 }}
            >
              <Avatar name={m.name} color={m.color} photo={m.photo} size={60} />
              <T v="semibold" size={12} numberOfLines={1}>
                {m.id === me?.id ? "Tu" : m.name}
              </T>
            </Tap>
          ))}
        </View>

        <T v="heavy" size={14} style={{ marginTop: 28, marginBottom: 12 }}>
          Provocări făcute
        </T>
        {quests.length ? (
          <View style={{ gap: 8 }}>
            {quests.map((q) => (
              <QuestLine key={q.id} q={q} />
            ))}
          </View>
        ) : (
          <Card style={{ padding: 20 }}>
            <T size={14} color={C.muted} style={{ textAlign: "center" }}>
              Încă nicio provocare. Prima e cea mai ușoară.
            </T>
          </Card>
        )}

        <T v="heavy" size={14} style={{ marginTop: 28, marginBottom: 12 }}>
          Clipurile gaștii
        </T>
        {clips.length ? (
          <View style={s.grid}>
            {clips.map((c) => (
              <ClipTile key={c.id} c={c} />
            ))}
          </View>
        ) : (
          <Card style={{ padding: 20 }}>
            <T size={14} color={C.muted} style={{ textAlign: "center" }}>
              Niciun clip public încă.
            </T>
          </Card>
        )}
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  cover: { height: 300, overflow: "hidden", backgroundColor: C.surface2 },
  back: {
    position: "absolute",
    left: 20,
    top: 56,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  photoBtn: {
    position: "absolute",
    right: 20,
    top: 60,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 999,
    backgroundColor: "#fff",
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
