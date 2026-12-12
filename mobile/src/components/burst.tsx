import * as Haptics from "expo-haptics";
import { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";

// A one-shot burst of emoji, for 🔥, new friends and points. Mount it (with a new key) to fire it.
export function Burst({ emoji = "🔥", count = 10, spread = 120 }: { emoji?: string; count?: number; spread?: number }) {
  const t = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    Animated.timing(t, { toValue: 1, duration: 900, easing: Easing.bezier(0.23, 1, 0.32, 1), useNativeDriver: true }).start();
  }, [t]);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }]}>
      {Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2 + (i % 2) * 0.3;
        const dist = spread * (0.6 + ((i * 37) % 10) / 25);
        return (
          <Animated.Text
            key={i}
            style={{
              position: "absolute",
              fontSize: 24,
              opacity: t.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
              transform: [
                { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(angle) * dist] }) },
                { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(angle) * dist - 30] }) },
                { scale: t.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) },
              ],
            }}
          >
            {emoji}
          </Animated.Text>
        );
      })}
    </View>
  );
}

// Short vibration for taps that matter (the web app's navigator.vibrate).
export const buzz = (kind: "light" | "success" = "light") => {
  if (kind === "success") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
};
