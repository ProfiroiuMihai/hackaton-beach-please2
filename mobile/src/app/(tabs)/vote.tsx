import { View } from "react-native";
import { ErrorView, Loading } from "@/components/ui";
import { VoteFeed, type VoteItem } from "@/components/vote-feed";
import { useApi } from "@/lib/api";
import { C, TAB_SPACE } from "@/theme";

// The crowd picks tomorrow's promo: AI cuts made from their own clips.
export default function VoteScreen() {
  const { data, error, reload } = useApi<{ items: VoteItem[] }>("vote");
  if (!data) return error ? <ErrorView error={error} onRetry={reload} /> : <Loading />;
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingBottom: TAB_SPACE }}>
      <VoteFeed items={data.items} />
    </View>
  );
}
