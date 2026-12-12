import { Image } from "expo-image";
import { Redirect, useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import { JoinCrewButton } from "@/components/join-crew-button";
import { Avatar, Btn, ErrorView, Loading, Screen, T } from "@/components/ui";
import { useApi } from "@/lib/api";
import { useSession } from "@/lib/session";
import type { Crew, CrewRow, Participant } from "@/lib/types";
import { C } from "@/theme";

type Data = { me: Participant | null; found?: Crew; crew?: CrewRow | null; already?: boolean };

// Where a crew's QR code or shared link lands.
export default function JoinCrewScreen() {
  const { code = "" } = useLocalSearchParams<{ code: string }>();
  const { me } = useSession();
  const { data, error, reload } = useApi<Data>(me && code ? `crew/join/${encodeURIComponent(code)}` : null);
  if (!me) return <Redirect href={{ pathname: "/join", params: { next: `/quests/crew/join/${code}` } }} />;
  if (error) return <ErrorView error={error.message === "Nu există" ? new Error("N-am găsit gașca. Verifică codul.") : error} onRetry={reload} />;
  if (!data?.found) return <Loading />;
  const { found, crew, already } = data;
  return (
    <Screen style={{ flexGrow: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: 24 }}>
      {crew?.photo && <Image source={{ uri: crew.photo }} style={{ width: 120, height: 120, borderRadius: 36, marginBottom: 24 }} contentFit="cover" />}
      <T v="caps" size={10} color={C.muted}>
        Ești invitat în
      </T>
      <T v="display" size={48} style={{ marginTop: 4, textAlign: "center" }}>
        {found.name}
      </T>
      <View style={{ marginTop: 16, flexDirection: "row" }}>
        {(crew?.members ?? []).slice(0, 6).map((m, i) => (
          <View key={m.id} style={{ marginLeft: i ? -8 : 0 }}>
            <Avatar name={m.name} color={m.color} photo={m.photo} size={40} ring={C.bg} />
          </View>
        ))}
      </View>
      <T size={14} color={C.muted} style={{ marginTop: 12 }}>
        {crew ? `${crew.members.length} oameni · ${crew.points} puncte` : "Gașcă nouă"}
      </T>
      <View style={{ marginTop: 32, width: "100%", maxWidth: 320 }}>
        {already ? <Btn title="Ești deja în gașcă →" href="/quests/crew" /> : <JoinCrewButton code={found.code} hasCrew={Boolean(me.crew_id)} />}
      </View>
    </Screen>
  );
}
