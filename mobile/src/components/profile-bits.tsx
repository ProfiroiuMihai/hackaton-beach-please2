import { Image } from "expo-image";
import { Eye, Flame, Trophy } from "lucide-react-native";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { media } from "@/lib/api";
import { questCover } from "@/lib/festival";
import { compact } from "@/lib/format";
import type { Clip, QuestDone } from "@/lib/types";
import { C } from "@/theme";
import { Fade, T, Tap } from "./ui";

// One challenge on a profile: its photo, title and what it brought.
export function QuestLine({ q }: { q: QuestDone & { target?: { cover?: string } } }) {
  const cover = questCover(q);
  return (
    <Tap href={{ pathname: "/quests/[id]", params: { id: q.id } }} style={s.quest}>
      <Image source={{ uri: media(cover) }} style={s.questImg} contentFit="cover" />
      <View style={{ flex: 1, minWidth: 0 }}>
        <T v="bold" size={14} numberOfLines={1}>
          {q.title}
        </T>
        <T size={12} color={C.muted}>
          {q.clips === 1 ? "1 clip" : `${q.clips} clipuri`}
        </T>
      </View>
      <T v="display" size={18} color={C.brand}>
        +{q.points}
      </T>
    </Tap>
  );
}

// Three to a row. The size is worked out from the screen width: a width in % left the tile empty on iPhone.
export function ClipTile({ c }: { c: Clip }) {
  const { width } = useWindowDimensions();
  const w = Math.floor((width - 40 - 16) / 3);
  return (
    <Tap href={{ pathname: "/quests/feed", params: { clip: c.id } }} style={[s.tile, { width: w, height: Math.round((w * 16) / 9) }]}>
      {c.poster ? <Image source={{ uri: c.poster }} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
      <Fade colors={["transparent", "transparent", "rgba(0,0,0,0.85)"]} />
      {c.wonBy ? (
        <View style={s.won}>
          <Trophy size={10} color="#000" />
        </View>
      ) : null}
      <View style={s.tileFoot}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Eye size={10} color="#fff" />
          <T v="bold" size={10}>
            {compact(c.views)}
          </T>
          <Flame size={10} color={C.fire} style={{ marginLeft: 4 }} />
          <T v="bold" size={10}>
            {c.fires}
          </T>
        </View>
        <T size={9} color="rgba(255,255,255,0.8)" numberOfLines={1}>
          {c.questTitle}
        </T>
      </View>
    </Tap>
  );
}

const s = StyleSheet.create({
  tile: { borderRadius: 16, overflow: "hidden", backgroundColor: C.surface2 },
  won: { position: "absolute", top: 6, left: 6, width: 20, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: C.wait },
  tileFoot: { position: "absolute", left: 6, right: 6, bottom: 6, gap: 2 },
  quest: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 16, backgroundColor: C.surface, padding: 8, paddingRight: 14 },
  questImg: { width: 52, height: 52, borderRadius: 12 },
});
