import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, View } from "react-native";
import { getLive } from "@/lib/api";
import type { LeaderRow, LiveData } from "@/lib/types";
import { C, F } from "@/theme";
import { Avatar, Card, T, Tap } from "./ui";

const medal = ["🥇", "🥈", "🥉"];

// People leaderboard that moves on screen during the demo (polls /api/live while visible).
export function LiveLeaderboard({ initial, meId }: { initial: LeaderRow[]; meId?: string }) {
  const [rows, setRows] = useState<LeaderRow[]>(initial);
  const [prev, setPrev] = useState(initial);
  if (prev !== initial) {
    setPrev(initial);
    setRows(initial);
  }

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      const load = () =>
        getLive<LiveData>()
          .then((d) => alive && d?.leaderboard && setRows(d.leaderboard))
          .catch(() => {});
      load();
      const id = setInterval(load, 3000);
      return () => {
        alive = false;
        clearInterval(id);
      };
    }, []),
  );

  return (
    <Card style={{ padding: 8 }}>
      {rows.map((r, i) => {
        const mine = r.id === meId;
        return (
          <Tap
            key={r.id}
            href={r.code ? { pathname: "/u/[code]", params: { code: r.code } } : undefined}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              borderRadius: 16,
              paddingHorizontal: 12,
              paddingVertical: 10,
              backgroundColor: mine ? "rgba(0,255,0,0.1)" : "transparent",
              borderWidth: mine ? 1 : 0,
              borderColor: "rgba(0,255,0,0.4)",
            }}
          >
            <T v="bold" size={14} color={C.muted} style={{ width: 24, textAlign: "center" }}>
              {medal[i] ?? i + 1}
            </T>
            <Avatar name={r.name} color={r.color} size={32} photo={r.photo} />
            <T v="semibold" size={14} numberOfLines={1} style={{ flex: 1 }}>
              {r.name} {r.crew ? <T size={12}>{r.crew}</T> : null}
              {mine ? (
                <T size={12} color={C.brand}>
                  {" "}
                  (tu)
                </T>
              ) : null}
            </T>
            <T size={12} color={C.muted}>
              {r.clips} clip{r.clips === 1 ? "" : "uri"}
            </T>
            <Points value={r.points} />
          </Tap>
        );
      })}
      {rows.length === 0 && (
        <View style={{ padding: 16 }}>
          <T size={14} color={C.muted} style={{ textAlign: "center" }}>
            Încă nimeni. Fă o provocare și apari aici.
          </T>
        </View>
      )}
    </Card>
  );
}

// The number pops green when it changes.
function Points({ value }: { value: number }) {
  const a = useState(() => new Animated.Value(0))[0];
  const last = useRef(value);
  useEffect(() => {
    if (last.current === value) return;
    last.current = value;
    a.setValue(1);
    Animated.timing(a, { toValue: 0, duration: 600, useNativeDriver: false }).start();
  }, [value, a]);
  return (
    <Animated.Text
      style={{
        width: 56,
        textAlign: "right",
        fontFamily: F.display,
        fontSize: 18,
        color: a.interpolate({ inputRange: [0, 1], outputRange: [C.text, C.brand] }),
        transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [1, 1.4] }) }],
      }}
    >
      {value}
    </Animated.Text>
  );
}
