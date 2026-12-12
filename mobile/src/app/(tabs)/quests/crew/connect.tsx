import { Redirect, router } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Connect } from "@/components/connect";
import { ErrorView, Loading } from "@/components/ui";
import { useApi } from "@/lib/api";
import { useSession } from "@/lib/session";
import type { CrewRow, Participant } from "@/lib/types";
import { C, TAB_SPACE } from "@/theme";

type Data = { me: Participant | null; crew?: CrewRow | null; myPhoto?: string | null };

export default function ConnectScreen() {
  const { me } = useSession();
  const insets = useSafeAreaInsets();
  const { data, error, reload } = useApi<Data>(me ? "crew/connect" : null);
  if (!me) return <Redirect href={{ pathname: "/join", params: { next: "/quests/crew/connect" } }} />;
  if (!data) return error ? <ErrorView error={error} onRetry={reload} /> : <Loading />;
  const crew = data.crew ?? null;
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: C.bg }}
      contentContainerStyle={{ flexGrow: 1, paddingTop: Math.max(insets.top, 16), paddingBottom: TAB_SPACE + insets.bottom }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={{ paddingHorizontal: 16 }}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/quests/crew"))}
          accessibilityLabel="Înapoi"
          style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.1)", alignItems: "center", justifyContent: "center" }}
        >
          <ArrowLeft size={18} color={C.text} />
        </Pressable>
      </View>
      <Connect me={{ name: me.name, color: me.avatar_color, code: me.code, photo: data.myPhoto }} myCrew={crew ? { id: crew.id, name: crew.name } : null} />
    </ScrollView>
  );
}
