import { useIsFocused } from "expo-router";
import { ArrowLeft, Sparkles } from "lucide-react-native";
import { useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { MontagePlayer } from "@/components/montage-player";
import { NightMap, StopList } from "@/components/night-map";
import { TrackingCard } from "@/components/profile-controls";
import { Stat } from "@/components/stat";
import { Btn, Card, ErrorView, Loading, Screen, Shimmer, T, Tap } from "@/components/ui";
import { act, useApi } from "@/lib/api";
import { km1 } from "@/lib/format";
import { useSession } from "@/lib/session";
import type { Brand, Clip, Participant } from "@/lib/types";
import { concertsSeen, distanceKm, fmtTime, project, stops, type TrailPoint } from "@/lib/venue";
import { C } from "@/theme";

type Data = { me: Participant | null; mine: Clip[]; approved: Clip[]; sponsor: Brand | null; trail: TrailPoint[] };

// Personal aftermovie, built from the night: the walk on the map, the sets you were at,
// your clips first, then the festival's best shots from the same places.
export default function FilmScreen() {
  const session = useSession();
  const { data, error, loading, reload } = useApi<Data>(session.me ? "film" : null);
  const [story, setStory] = useState<{ title: string; line: string } | null>(null);
  // Leaving the tab stops the film and its beat; coming back starts it again.
  const focused = useIsFocused();

  const view = useMemo(() => {
    if (!data?.me) return null;
    const { mine, approved, trail } = data;
    const mapped = project(trail);
    const st = stops(mapped);
    const seen = concertsSeen(st);
    const km = distanceKm(trail);
    const own = mine.filter((c) => c.status !== "rejected");
    const used = new Set(own.map((c) => c.id));
    const best = approved.filter((c) => !used.has(c.id)).sort((a, b) => b.fires - a.fires || (b.score ?? 0) - (a.score ?? 0));
    const pool = [...own.slice(0, 5), ...best];
    // One cut per stop of the night (in order), labelled with the time and place.
    const chapters = st.length ? st : [];
    const clips = (chapters.length ? chapters : pool.slice(0, 6).map(() => null))
      .slice(0, 7)
      .map((s, i) => {
        const c = pool[i % Math.max(pool.length, 1)];
        const set = s ? concertsSeen([s])[0] : undefined;
        return {
          id: `${c?.id ?? "x"}-${i}`,
          url: c?.url ?? "",
          poster: c?.poster,
          label: s ? `${fmtTime(s.from)} · ${set ? set.artist : s.zone.name}` : undefined,
        };
      })
      .filter((c) => c.url);
    return { mapped, st, seen, km, own, clips };
  }, [data]);

  // The AI writes the title once the night is loaded.
  const ready = Boolean(data?.me);
  useEffect(() => {
    if (!ready) return;
    let alive = true;
    act<{ title: string; line: string }>("nightStory")
      .then((s) => alive && setStory(s))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [ready]);

  if (!session.me)
    return (
      <View style={s.signedOut}>
        <T v="display" size={48}>
          Filmul tău
        </T>
        <T size={14} color={C.muted} style={{ textAlign: "center" }}>
          Intră în Quests ca să strângi puncte, să-ți faci gașca și să primești filmul nopții tale.
        </T>
        <Btn title="Intră în joc" href="/join?next=/me/film" style={{ paddingHorizontal: 24 }} />
      </View>
    );
  if (!data && loading) return <Loading />;
  if (!data || !view) return <ErrorView error={error ?? new Error("Nu am găsit filmul")} onRetry={reload} />;

  const me = data.me!;
  const { mapped, st, seen, km, own, clips } = view;

  return (
    <Screen onRefresh={reload} refreshing={loading} style={{ paddingHorizontal: 20 }}>
      <Tap href="/me" style={s.back}>
        <ArrowLeft size={18} color="#fff" />
      </Tap>

      {story ? <Heading title={story.title} line={story.line} /> : <Heading title="Noaptea ta" line="AI-ul îți scrie titlul…" loading />}

      {focused ? (
        <MontagePlayer
          style={{ marginTop: 16, width: "100%", aspectRatio: 9 / 16 }}
          clips={clips}
          title={`${me.name} · Beach, Please!`}
          hook={st.length ? `${km1(km)} km de vară` : "Vara ta"}
          endCard="Ne vedem la anul 🌊"
          brandName={data.sponsor?.name}
          brandColor={data.sponsor?.color}
          beatsPerCut={4}
          autoPlay
        />
      ) : (
        <View style={{ marginTop: 16, width: "100%", aspectRatio: 9 / 16, borderRadius: 24, backgroundColor: "#000" }} />
      )}
      <T size={11} color={C.muted} style={{ marginTop: 8, textAlign: "center" }}>
        {own.length === 1 ? "Clipul tău" : `${own.length} clipuri de-ale tale`} + cele mai tari momente din locurile prin care ai trecut. Pornește sunetul 🔊
      </T>

      {mapped.length > 1 ? (
        <View style={{ marginTop: 28 }}>
          <T v="heavy" size={14} style={{ marginBottom: 12 }}>
            Traseul din film
          </T>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Stat v={`${km1(km)} km`} l="pe jos" />
            <Stat v={st.length} l="opriri" />
            <Stat v={seen.length} l="concerte" />
          </View>
          <NightMap points={mapped} stops={st} style={{ marginTop: 12 }} />
          <Card style={{ marginTop: 12, padding: 16 }}>
            <StopList stops={st} />
          </Card>
        </View>
      ) : (
        <Card style={{ marginTop: 28, padding: 20 }}>
          <T v="heavy" size={14}>
            Filmul e mai bun cu harta nopții
          </T>
          <T size={13} color={C.muted} style={{ marginTop: 4 }}>
            Cu locația pornită, fiecare scenă din film e un loc unde ai fost, cu ora și concertul.
          </T>
          <View style={{ marginTop: 12 }}>
            <TrackingCard tracking={me.tracking} hasTrail={false} onChange={reload} />
          </View>
        </Card>
      )}
    </Screen>
  );
}

function Heading({ title, line, loading }: { title: string; line: string; loading?: boolean }) {
  return (
    <View style={{ marginTop: 16 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        <Sparkles size={11} color={C.brand} />
        <T v="caps" size={10} color={C.brand}>
          Filmul tău · scris de AI
        </T>
      </View>
      <T v="display" size={44} style={{ marginTop: 4 }}>
        {title}
      </T>
      {loading ? (
        <View style={{ marginTop: 10 }}>
          <T size={14} color={C.muted}>
            {line}
          </T>
          <Shimmer width="70%" height={8} style={{ marginTop: 8 }} />
        </View>
      ) : (
        <T size={14} color="rgba(255,255,255,0.8)" style={{ marginTop: 8 }}>
          {line}
        </T>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  signedOut: { flex: 1, minHeight: 500, alignItems: "center", justifyContent: "center", gap: 16, paddingHorizontal: 24, backgroundColor: C.bg },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.1)", alignItems: "center", justifyContent: "center" },
});
