import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { ArrowLeft, Lock } from "lucide-react-native";
import { useMemo } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { ArtistChip } from "@/components/artist-chip";
import { NightMap } from "@/components/night-map";
import { Stat } from "@/components/stat";
import { Avatar, Btn, Card, ErrorView, Loading, Screen, T, Tap } from "@/components/ui";
import { ClipTile, QuestLine } from "@/components/profile-bits";
import { useApi } from "@/lib/api";
import { compact, STATUS_LABEL } from "@/lib/format";
import type { Clip, CrewRow, Participant, PublicPerson, QuestDone } from "@/lib/types";
import { concertsSeen, project, stops, type TrailPoint } from "@/lib/venue";
import { C } from "@/theme";

type Data = {
  me: Participant | null;
  p: PublicPerson;
  crew: CrewRow | null;
  stats: { confirmed: number; provisional: number; fires: number; clips: number; views?: number };
  clips: Clip[];
  quests?: QuestDone[];
  friends: number;
  isMe: boolean;
  isFriend: boolean;
  trail: TrailPoint[]; // only sent to friends
};

// Someone's public Beach, Please! profile: what they chose to show.
export default function ProfileScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const { data, error, loading, reload } = useApi<Data>(code ? `u/${encodeURIComponent(code)}` : null);

  const view = useMemo(() => {
    if (!data) return null;
    const { me, p, trail, clips } = data;
    const mine = new Set([...(me?.going ?? []), ...(me?.fav_artists ?? [])]);
    const common = new Set(me && me.id !== p.id ? p.going.filter((a) => mine.has(a)) : []);
    const mapped = project(trail);
    const st = stops(mapped);
    return { common, mapped, st, seen: concertsSeen(st), shown: clips.filter((c) => c.participantId === p.id) };
  }, [data]);

  if (!data && loading) return <Loading />;
  if (!data || !view) return <ErrorView error={error ?? new Error("Nu există")} onRetry={reload} />;

  const { me, p, crew, stats, friends, isMe, isFriend, quests = [] } = data;
  const { common, mapped, st, seen, shown } = view;
  const status = p.status ? STATUS_LABEL[p.status] : null;

  return (
    <Screen onRefresh={reload} refreshing={loading} style={{ paddingHorizontal: 20 }}>
      <Pressable onPress={() => (router.canGoBack() ? router.back() : router.navigate(isMe ? "/me" : "/quests/feed"))} style={s.back} accessibilityLabel="Înapoi">
        <ArrowLeft size={18} color="#fff" />
      </Pressable>
      <View style={{ marginTop: 16, alignItems: "center" }}>
        <Avatar name={p.name} color={p.avatar_color} photo={p.photo} size={112} />
        <T v="display" size={48} style={{ marginTop: 12, textAlign: "center" }}>
          {p.name}
        </T>
        <View style={{ marginTop: 12, flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 6 }}>
          {crew && (
            <Tap href={{ pathname: "/g/[code]", params: { code: crew.code } }} style={[s.tag, { flexDirection: "row", alignItems: "center", gap: 6 }]}>
              {crew.photo ? <Image source={{ uri: crew.photo }} style={{ width: 18, height: 18, borderRadius: 6 }} contentFit="cover" /> : null}
              <T v="semibold" size={12}>
                {crew.name} →
              </T>
            </Tap>
          )}
          {status && (
            <View style={s.tag}>
              <T v="semibold" size={12}>
                {status.emoji} {status.text}
              </T>
            </View>
          )}
        </View>
        <View style={{ marginTop: 20, width: "100%", flexDirection: "row", gap: 8 }}>
          <Stat v={stats.confirmed + stats.provisional} l="puncte" />
          <Stat v={compact(stats.views ?? 0)} l="vizualizări" />
          <Stat v={stats.fires} l="🔥 primite" />
          <Stat v={friends} l="prieteni" />
        </View>
        {!isMe && !isFriend && me && <Btn title="Devenim prieteni" href={`/friend/${p.code}`} style={{ marginTop: 16, width: "100%" }} />}
        {!isMe && isFriend && (
          <View style={s.friends}>
            <T v="bold" size={14} color={C.brand}>
              Sunteți prieteni ✓
            </T>
          </View>
        )}
      </View>

      {(p.going.length > 0 || p.fav_artists.length > 0) && (
        <View style={{ marginTop: 24, gap: 12 }}>
          {p.going.length > 0 && (
            <Card style={{ padding: 16 }}>
              <T v="caps" size={10} color={C.muted} style={{ marginBottom: 8 }}>
                Merge la
              </T>
              <View style={s.wrap}>
                {p.going.map((a) => (
                  <View key={a} style={[s.chip, { backgroundColor: common.has(a) ? C.brand : "rgba(255,255,255,0.08)" }]}>
                    <T v="semibold" size={13} color={common.has(a) ? "#000" : C.text}>
                      {common.has(a) ? "🤝 " : ""}
                      {a}
                    </T>
                  </View>
                ))}
              </View>
              {common.size > 0 && (
                <T size={12} color={C.muted} style={{ marginTop: 10 }}>
                  <T v="bold" size={12} color={C.brand}>
                    Și tu
                  </T>{" "}
                  ai {[...common].join(", ")} pe listă. Vă vedeți acolo?
                </T>
              )}
            </Card>
          )}
          {p.fav_artists.length > 0 && (
            <Card style={{ padding: 16 }}>
              <T v="caps" size={10} color={C.muted} style={{ marginBottom: 8 }}>
                Artiști preferați
              </T>
              <View style={s.wrap}>
                {p.fav_artists.map((a) => (
                  <View key={a} style={[s.chip, { backgroundColor: "rgba(226,76,248,0.15)" }]}>
                    <T v="semibold" size={13} color={C.brand2}>
                      {a}
                    </T>
                  </View>
                ))}
              </View>
            </Card>
          )}
        </View>
      )}

      {seen.length > 0 && (
        <View style={{ marginTop: 24 }}>
          <T v="heavy" size={14} style={{ marginBottom: 12 }}>
            A fost aseară la
          </T>
          <View style={s.wrap}>
            {seen.map((c) => (
              <ArtistChip key={c.artist} artist={c.artist} note={c.time} />
            ))}
          </View>
          {isFriend && mapped.length > 1 ? <NightMap points={mapped} stops={st} style={{ marginTop: 12 }} /> : null}
        </View>
      )}
      {!isFriend && (
        <Card style={{ marginTop: 24, flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 16 }}>
          <Lock size={13} color={C.muted} />
          <T size={12} color={C.muted}>
            Traseul nopții îl văd doar prietenii.
          </T>
        </Card>
      )}

      {quests.length > 0 && (
        <View style={{ marginTop: 24 }}>
          <T v="heavy" size={14} style={{ marginBottom: 12 }}>
            Provocări făcute
          </T>
          <View style={{ gap: 8 }}>
            {quests.map((q) => (
              <QuestLine key={q.id} q={q} />
            ))}
          </View>
        </View>
      )}

      <View style={{ marginTop: 24 }}>
        <T v="heavy" size={14} style={{ marginBottom: 12 }}>
          Clipuri
        </T>
        {shown.length ? (
          <View style={s.grid}>
            {shown.map((c) => (
              <ClipTile key={c.id} c={c} />
            ))}
          </View>
        ) : (
          <Card style={{ padding: 20, alignItems: "center" }}>
            {isMe ? (
              <T size={14} color={C.muted} style={{ textAlign: "center" }}>
                Alege din{" "}
                <T size={14} color={C.brand}>
                  profil
                </T>{" "}
                ce clipuri apar aici: „Pe profil”.
              </T>
            ) : (
              <T size={14} color={C.muted} style={{ textAlign: "center" }}>
                {stats.clips ? `${p.name} n-a pus încă clipuri pe profil. Le găsești în feed.` : `${p.name} n-a filmat încă nimic.`}
              </T>
            )}
          </Card>
        )}
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.1)", alignItems: "center", justifyContent: "center" },
  tag: { borderRadius: 999, backgroundColor: "rgba(255,255,255,0.1)", paddingHorizontal: 12, paddingVertical: 4 },
  friends: { marginTop: 16, width: "100%", alignItems: "center", borderRadius: 16, backgroundColor: "rgba(0,255,0,0.1)", paddingVertical: 12 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
