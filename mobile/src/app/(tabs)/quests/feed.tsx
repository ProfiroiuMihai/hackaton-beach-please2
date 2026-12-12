import { router, useLocalSearchParams } from "expo-router";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FeedList } from "@/components/feed-list";
import { QuestsNav } from "@/components/quests-nav";
import { ErrorView, Loading, T } from "@/components/ui";
import { useApi } from "@/lib/api";
import { C } from "@/theme";
import { useSession } from "@/lib/session";
import type { Clip } from "@/lib/types";

type Data = { items: Clip[]; quest: { id: string; title: string; emoji: string } | null };

// The festival feed: clips people filmed for quests, most 🔥 first.
export default function FeedScreen() {
  const params = useLocalSearchParams<{ sort?: string; quest?: string; clip?: string }>();
  const insets = useSafeAreaInsets();
  const { me } = useSession();
  // The route params are the state, as the web page's search params are.
  const sort: "top" | "new" = params.sort === "new" ? "new" : "top";
  const quest = params.quest;
  // Opened from a thumbnail: the feed starts at that clip.
  const clip = params.clip;
  const setSort = (s: "top" | "new") => router.setParams({ sort: s });
  const setQuest = (q: string | undefined) => router.setParams({ quest: q });
  const setClip = (c: string | undefined) => router.setParams({ clip: c });

  const path = `feed?sort=${sort}${quest ? `&quest=${encodeURIComponent(quest)}` : ""}${clip ? `&clip=${encodeURIComponent(clip)}` : ""}`;
  const { data, error, reload } = useApi<Data>(path);

  const pickSort = (s: "top" | "new") => {
    setClip(undefined);
    setSort(s);
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      {data ? (
        // A new key per list resets paging when the sort or quest changes.
        <FeedList key={path} items={data.items} signedIn={Boolean(me)} meId={me?.id} />
      ) : error ? (
        <ErrorView error={error} onRetry={reload} />
      ) : (
        <Loading />
      )}

      <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, top: 0, zIndex: 20, paddingHorizontal: 16, paddingTop: Math.max(insets.top, 12) }}>
        <QuestsNav floating />
        <View style={{ marginTop: 8, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 16 }}>
          <Pressable onPress={() => pickSort("top")} hitSlop={8}>
            <T v="bold" size={13} color={sort === "top" ? "#fff" : "rgba(255,255,255,0.55)"}>
              🔥 Top azi
            </T>
          </Pressable>
          <View style={{ width: 1, height: 12, backgroundColor: "rgba(255,255,255,0.3)" }} />
          <Pressable onPress={() => pickSort("new")} hitSlop={8}>
            <T v="bold" size={13} color={sort === "new" ? "#fff" : "rgba(255,255,255,0.55)"}>
              Cele mai noi
            </T>
          </Pressable>
          {data?.quest && (
            <Pressable
              onPress={() => {
                setClip(undefined);
                setQuest(undefined);
              }}
              style={{ borderRadius: 999, backgroundColor: "rgba(255,255,255,0.15)", paddingHorizontal: 10, paddingVertical: 4 }}
            >
              <T v="bold" size={11}>
                {data.quest.title} ×
              </T>
            </Pressable>
          )}
        </View>
      </View>

      {data && data.items.length === 0 && (
        <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, alignItems: "center", justifyContent: "center", paddingHorizontal: 40 }}>
          <T size={14} color={C.muted} style={{ textAlign: "center" }}>
            Încă niciun clip aici.
          </T>
        </View>
      )}
    </View>
  );
}
