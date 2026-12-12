import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { ChevronRight, Sparkles } from "lucide-react-native";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { act, media } from "@/lib/api";
import { questCover } from "@/lib/festival";
import { C } from "@/theme";
import { Shimmer, T, Tap } from "./ui";

type Pick = { quest_id: string; line: string; title: string; emoji: string; code?: string | null; target?: { cover?: string } | null } | null;

// The pick stays good for a few minutes; don't make people wait for it on every visit.
const TTL = 5 * 60_000;
let cache: { size: number; at: number; pick: Pick } | null = null;
const cached = (size: number) => (cache && cache.size === size && Date.now() - cache.at < TTL ? cache.pick : undefined);

// "Ce facem acum?": Haiku picks the next quest for the crew's size, time and line-up.
export function AiPick({ size }: { size: number }) {
  const [pick, setPick] = useState<Pick | undefined>(() => cached(size));
  useEffect(() => {
    let alive = true;
    const hit = cached(size);
    // A new crew size shows its own pick (or the loading card) right away.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPick(hit);
    if (hit !== undefined) return;
    act<Pick>("crewPick")
      .then((p) => {
        if (!alive) return;
        setPick(p);
        cache = { size, at: Date.now(), pick: p };
      })
      .catch(() => alive && setPick(null));
    return () => {
      alive = false;
    };
  }, [size]);

  if (pick === null) return null;
  return (
    <Tap
      href={pick ? { pathname: "/quests/[id]", params: { id: pick.quest_id } } : undefined}
      style={{ borderRadius: 24, overflow: "hidden", borderWidth: 1, borderColor: "rgba(0,255,0,0.25)" }}
    >
      <LinearGradient colors={["#0d2b0d", "#071407"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: 16 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Sparkles size={12} color={C.brand} />
          <T v="caps" size={10} color={C.brand}>
            Ce facem acum? · {size > 1 ? `pentru ${size} oameni` : "pentru tine"}
          </T>
        </View>
        {pick ? (
          <View style={{ marginTop: 8, flexDirection: "row", alignItems: "center", gap: 12 }}>
            <Image source={{ uri: media(questCover({ id: pick.quest_id, ...pick })) }} style={{ width: 56, height: 56, borderRadius: 14 }} contentFit="cover" />
            <View style={{ flex: 1, minWidth: 0 }}>
              <T v="display" size={24}>
                {pick.title}
              </T>
              <T size={13} color="rgba(255,255,255,0.85)" style={{ marginTop: 6, lineHeight: 17 }}>
                {pick.line}
              </T>
            </View>
            <ChevronRight size={18} color={C.brand} />
          </View>
        ) : (
          <View style={{ marginTop: 12, gap: 8 }}>
            <Shimmer width="50%" height={20} />
            <Shimmer width="83%" height={14} />
          </View>
        )}
      </LinearGradient>
    </Tap>
  );
}
