import { BlurView } from "expo-blur";
import { router, usePathname, type Href } from "expo-router";
import { Home, Map, Music, Trophy, User } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { C } from "@/theme";
import { T } from "./ui";

// Floating frosted pill with five tabs, as in the Beach, Please! app. Quests sits in the middle with a "new" dot.
const tabs: { href: Href; match: (p: string) => boolean; label: string; Icon: typeof Home; dot?: boolean }[] = [
  { href: "/", match: (p) => p === "/", label: "Home", Icon: Home },
  { href: "/lineup", match: (p) => p.startsWith("/lineup"), label: "Line-up", Icon: Music },
  { href: "/quests", match: (p) => p.startsWith("/quests") || p.startsWith("/vote") || p.startsWith("/g/"), label: "Quests", Icon: Trophy, dot: true },
  { href: "/map", match: (p) => p.startsWith("/map"), label: "Map", Icon: Map },
  { href: "/me", match: (p) => p.startsWith("/me") || p.startsWith("/u/") || p.startsWith("/friend/"), label: "Profil", Icon: User },
];

export function TabBar() {
  const path = usePathname();
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[s.wrap, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View style={s.pill}>
        <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: C.material }]} />
        {tabs.map(({ href, match, label, Icon, dot }) => {
          const on = match(path);
          return (
            <Pressable
              key={label}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => router.navigate(href)}
              style={[s.tab, on && { backgroundColor: "rgba(255,255,255,0.07)" }]}
            >
              <Icon size={22} strokeWidth={on ? 2.4 : 1.9} color={on ? C.brand : "rgba(255,255,255,0.8)"} />
              <T v="semibold" size={10} color={on ? C.brand : "rgba(255,255,255,0.8)"}>
                {label}
              </T>
              {dot && !on && <View style={s.dot} />}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 12 },
  pill: {
    flexDirection: "row",
    alignSelf: "center",
    width: "100%",
    maxWidth: 404,
    borderRadius: 30,
    padding: 6,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: C.edge2,
  },
  tab: { flex: 1, alignItems: "center", gap: 2, paddingVertical: 8, borderRadius: 24 },
  dot: { position: "absolute", right: "22%", top: 6, width: 8, height: 8, borderRadius: 4, backgroundColor: C.brand },
});
