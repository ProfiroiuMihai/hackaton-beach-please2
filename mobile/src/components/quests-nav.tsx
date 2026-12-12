import { router, usePathname, type Href } from "expo-router";
import { Pressable, View } from "react-native";
import { C } from "@/theme";
import { T } from "./ui";

const tabs: { href: Href; label: string; on: (p: string) => boolean }[] = [
  { href: "/quests", label: "Misiuni", on: (p) => p === "/quests" || /^\/quests\/[0-9a-f-]{36}/.test(p) },
  { href: "/quests/feed", label: "Feed", on: (p) => p.startsWith("/quests/feed") },
  { href: "/quests/crew", label: "Gașca", on: (p) => p.startsWith("/quests/crew") },
];

// Misiuni · Feed · Gașca, inside the Quests tab.
export function QuestsNav({ floating = false }: { floating?: boolean }) {
  const path = usePathname();
  return (
    <View
      style={{
        flexDirection: "row",
        gap: 4,
        borderRadius: 999,
        padding: 4,
        backgroundColor: floating ? C.material : "rgba(255,255,255,0.06)",
        borderWidth: floating ? 1 : 0,
        borderColor: C.edge2,
      }}
    >
      {tabs.map((t) => {
        const on = t.on(path);
        return (
          <Pressable
            key={t.label}
            onPress={() => !on && router.replace(t.href)}
            style={{ flex: 1, borderRadius: 999, paddingVertical: 8, alignItems: "center", backgroundColor: on ? "#fff" : "transparent" }}
          >
            <T v="bold" size={13} color={on ? "#000" : "rgba(255,255,255,0.75)"}>
              {t.label}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}
