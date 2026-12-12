import { Image } from "expo-image";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Animated, View } from "react-native";
import { act } from "@/lib/api";
import { useSession } from "@/lib/session";
import type { FriendCard } from "@/lib/types";
import { C } from "@/theme";
import { Burst } from "./burst";
import { Btn, T } from "./ui";

// "You are friends now", with the next step for crews.
export function Matched({
  me,
  friend,
  myCrew,
  onAgain,
}: {
  me: { name: string; color: string; photo?: string | null };
  friend: FriendCard;
  myCrew: { id: string; name: string } | null;
  onAgain?: () => void;
}) {
  const { refresh } = useSession();
  const [pending, setPending] = useState(false);
  // Tapping phones already put you in one crew when one of you had none.
  const [merged, setMerged] = useState(Boolean(friend.sameCrew));
  const canAdd = Boolean(myCrew) && !friend.crewId;
  const canJoin = !myCrew && Boolean(friend.crewId);

  const merge = async () => {
    setPending(true);
    try {
      await act("mergeCrew", { friendId: friend.id });
      setMerged(true);
      await refresh();
    } finally {
      setPending(false);
    }
  };

  return (
    <View style={{ alignItems: "center" }}>
      <Burst emoji="🤝" count={10} spread={140} />
      <View style={{ height: 112, flexDirection: "row", alignItems: "center", justifyContent: "center" }}>
        <Face name={me.name} color={me.color} photo={me.photo} from={-80} to={-34} rotate={-12} />
        <Face name={friend.name} color={friend.color} photo={friend.photo} from={80} to={34} rotate={12} />
      </View>
      <T v="display" size={36} style={{ marginTop: 16, textAlign: "center" }}>
        {merged ? "Gata, sunteți o gașcă" : "Gata, sunteți prieteni"}
      </T>
      <T size={14} color={C.muted} style={{ marginTop: 8, textAlign: "center" }}>
        Tu și{" "}
        <T v="bold" size={14}>
          {friend.name}
        </T>
        {merged && friend.crewName ? ` sunteți acum în ${friend.crewName}.` : `${friend.crewName ? ` (${friend.crewName})` : ""} vă vedeți acum în feed și în profil.`}
      </T>
      <View style={{ marginTop: 24, width: "100%", gap: 8 }}>
        {merged ? (
          <>
            <Btn kind="quiet" textColor={C.text} title="Puneți-i un nume și o poză" onPress={() => router.navigate("/quests/crew")} />
            <Btn title="Hai la un quest împreună" href={{ pathname: "/quests", params: { size: "duo" } }} />
          </>
        ) : canAdd ? (
          <Btn title={pending ? "Îl adăugăm…" : `Adaugă-l în ${myCrew!.name}`} disabled={pending} onPress={merge} />
        ) : canJoin ? (
          <Btn title={pending ? "Intrăm…" : `Intră în ${friend.crewName}`} disabled={pending} onPress={merge} />
        ) : myCrew && friend.crewId !== myCrew.id ? (
          <Btn title="Trimite-i codul gaștii tale" onPress={() => router.navigate("/quests/crew")} />
        ) : null}
        <Btn
          kind="quiet"
          textColor={C.text}
          title={`Vezi-i profilul`}
          onPress={() => router.push({ pathname: "/u/[code]", params: { code: friend.code } })}
        />
        {onAgain && (
          <Btn kind="ghost" style={{ backgroundColor: "transparent" }} textColor={C.muted} size={14} title="Încă un prieten" onPress={onAgain} />
        )}
      </View>
    </View>
  );
}

// Two avatars spring towards each other.
function Face({ name, color, photo, from, to, rotate }: { name: string; color: string; photo?: string | null; from: number; to: number; rotate: number }) {
  const t = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    Animated.spring(t, { toValue: 1, stiffness: 300, damping: 12, mass: 1, useNativeDriver: true }).start();
  }, [t]);
  return (
    <Animated.View
      style={{
        position: "absolute",
        width: 96,
        height: 96,
        borderRadius: 48,
        backgroundColor: color,
        borderWidth: 4,
        borderColor: C.bg,
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        transform: [
          { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [from, to] }) },
          { rotate: t.interpolate({ inputRange: [0, 1], outputRange: [`${rotate}deg`, "0deg"] }) },
        ],
      }}
    >
      {photo ? (
        <Image source={{ uri: photo }} style={{ width: "100%", height: "100%" }} contentFit="cover" />
      ) : (
        <T v="display" size={36} color="#000">
          {name[0]?.toUpperCase()}
        </T>
      )}
    </Animated.View>
  );
}
