import { Stack } from "expo-router";
import { C } from "@/theme";

// Misiuni · Feed · Gașca and everything opened from them.
export default function QuestsLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: "fade" }} />;
}
