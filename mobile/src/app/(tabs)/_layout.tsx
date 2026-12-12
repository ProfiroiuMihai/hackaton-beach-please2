import { LinearGradient } from "expo-linear-gradient";
import { Tabs } from "expo-router";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TabBar } from "@/components/tab-bar";
import { C } from "@/theme";

// Five tabs as in the Beach, Please! app; the other screens live under them so the bar stays.
// The bar is our own (TabBar lists the five), so the extra screens need no hiding option:
// in this expo-router `href: null` marks a screen hidden and sends every visit back to Home.
// Profiles, gangs and friend pages are tab-level screens: "history" makes Back return to the
// screen you came from (the default, "firstRoute", sent every Back from them to Home).
export default function TabsLayout() {
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Tabs
        tabBar={() => <TabBar />}
        backBehavior="history"
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: C.bg },
        }}
      >
        <Tabs.Screen name="index" />
        <Tabs.Screen name="lineup" />
        <Tabs.Screen name="quests" />
        <Tabs.Screen name="map" />
        <Tabs.Screen name="me" />
        <Tabs.Screen name="vote" />
        <Tabs.Screen name="friend/[code]" />
        <Tabs.Screen name="u/[code]" />
        <Tabs.Screen name="g/[code]" />
      </Tabs>
      <StatusScrim />
    </View>
  );
}

// A soft shade under the clock and battery, so text scrolled up does not run into them.
function StatusScrim() {
  const { top } = useSafeAreaInsets();
  return (
    <LinearGradient
      colors={["rgba(0,0,0,0.9)", "rgba(0,0,0,0.6)", "rgba(0,0,0,0)"]}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        height: top + 14,
        pointerEvents: "none",
      }}
    />
  );
}
