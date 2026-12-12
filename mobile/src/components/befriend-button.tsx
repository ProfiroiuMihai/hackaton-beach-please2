import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { act } from "@/lib/api";
import type { FriendCard } from "@/lib/types";
import { C } from "@/theme";
import { buzz } from "./burst";
import { Matched } from "./matched";
import { Avatar, Btn, T } from "./ui";

export function BefriendButton({
  code,
  already,
  me,
  other,
  myCrew,
}: {
  code: string;
  already: boolean;
  me: { name: string; color: string; photo?: string | null };
  other: { name: string; color: string; crew: string | null; status: string | null; photo?: string | null };
  myCrew: { id: string; name: string } | null;
}) {
  const [friend, setFriend] = useState<FriendCard | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  if (friend) return <Matched me={me} friend={friend} myCrew={myCrew} />;
  return (
    <View style={{ alignItems: "center", width: "100%" }}>
      <Avatar name={other.name} color={other.color} size={112} photo={other.photo} />
      <T v="display" size={48} style={{ marginTop: 20, textAlign: "center" }}>
        {other.name}
      </T>
      <View style={{ marginTop: 12, flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8 }}>
        {other.crew && <Chip>{other.crew}</Chip>}
        {other.status && <Chip>{other.status}</Chip>}
      </View>
      <View style={{ marginTop: 32, width: "100%", maxWidth: 320, gap: 8 }}>
        {already ? (
          <View style={{ borderRadius: 16, backgroundColor: "rgba(0,255,0,0.15)", paddingVertical: 16, alignItems: "center" }}>
            <T v="bold" size={15} color={C.brand}>
              Sunteți deja prieteni ✓
            </T>
          </View>
        ) : (
          <Btn
            title={pending ? "…" : "Devenim prieteni"}
            disabled={pending}
            onPress={async () => {
              setPending(true);
              setError("");
              try {
                setFriend(await act<FriendCard>("befriendByCode", { code }));
                buzz("success");
              } catch (e) {
                setError((e as Error).message);
              } finally {
                setPending(false);
              }
            }}
          />
        )}
        <Btn kind="quiet" textColor={C.text} title="Vezi profilul" onPress={() => router.push({ pathname: "/u/[code]", params: { code } })} />
        {error ? (
          <T size={13} color={C.bad} style={{ textAlign: "center" }}>
            {error}
          </T>
        ) : null}
      </View>
    </View>
  );
}

function Chip({ children }: { children: string }) {
  return (
    <View style={{ borderRadius: 999, backgroundColor: "rgba(255,255,255,0.1)", paddingHorizontal: 12, paddingVertical: 4 }}>
      <T v="semibold" size={12}>
        {children}
      </T>
    </View>
  );
}
