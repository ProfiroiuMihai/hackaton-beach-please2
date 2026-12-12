import { StyleSheet } from "react-native";
import { C } from "@/theme";
import { Card, T } from "./ui";

// Small number tile used on the profile, the film and public profiles.
export function Stat({ v, l, accent }: { v: number | string; l: string; accent?: boolean }) {
  return (
    <Card style={s.stat}>
      <T v="display" size={24} color={accent ? C.brand : C.text}>
        {v}
      </T>
      <T v="semibold" size={10} color={C.muted} numberOfLines={1} style={{ marginTop: 4 }}>
        {l}
      </T>
    </Card>
  );
}

const s = StyleSheet.create({
  stat: { flex: 1, borderRadius: 16, paddingHorizontal: 8, paddingVertical: 12, alignItems: "center" },
});
