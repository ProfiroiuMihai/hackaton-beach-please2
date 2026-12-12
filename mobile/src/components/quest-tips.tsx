import { Sparkles } from "lucide-react-native";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { act } from "@/lib/api";
import { C } from "@/theme";
import { Card, Shimmer, T } from "./ui";

// AI tips for one quest (Haiku). Cached on the quest after the first request.
export function QuestTips({ questId, initial }: { questId: string; initial: string[] | null }) {
  const [tips, setTips] = useState<string[] | null>(initial);
  useEffect(() => {
    if (initial?.length) return;
    let alive = true;
    act<string[]>("tips", { questId })
      .then((t) => alive && setTips(t ?? []))
      .catch(() => alive && setTips([]));
    return () => {
      alive = false;
    };
  }, [questId, initial]);
  if (tips && !tips.length) return null;
  return (
    <Card style={{ padding: 16 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Sparkles size={15} color={C.brand} />
        <T v="bold" size={14}>
          Cum iese bine
        </T>
        <View style={{ marginLeft: "auto", borderRadius: 999, backgroundColor: "rgba(255,255,255,0.05)", paddingHorizontal: 8, paddingVertical: 2 }}>
          <T v="semibold" size={10} color={C.muted}>
            sfaturi AI
          </T>
        </View>
      </View>
      {tips ? (
        <View style={{ marginTop: 12, gap: 8 }}>
          {tips.map((t, i) => (
            <View key={t} style={{ flexDirection: "row", gap: 12 }}>
              <T v="display" size={18} color={C.brand} style={{ lineHeight: 20 }}>
                {i + 1}
              </T>
              <T size={13} color="rgba(255,255,255,0.9)" style={{ flex: 1, lineHeight: 18 }}>
                {t}
              </T>
            </View>
          ))}
        </View>
      ) : (
        <View style={{ marginTop: 12, gap: 8 }}>
          {[0, 1, 2].map((i) => (
            <Shimmer key={i} width={`${90 - i * 12}%`} />
          ))}
        </View>
      )}
    </Card>
  );
}
