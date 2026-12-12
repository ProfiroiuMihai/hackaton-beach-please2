import { router, useLocalSearchParams, type Href } from "expo-router";
import { Check, CloudOff, Flame, Users, X } from "lucide-react-native";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Btn, T } from "@/components/ui";
import { act, useApi } from "@/lib/api";
import { useSession } from "@/lib/session";
import type { Participant } from "@/lib/types";
import { C, F } from "@/theme";

// Leaves the join modal and lands on a screen inside the tabs.
function go(href: Href) {
  if (router.canDismiss()) {
    router.dismiss();
    router.navigate(href);
  } else router.replace(href);
}

export default function JoinScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ next?: string }>();
  const next = typeof params.next === "string" && params.next.startsWith("/") ? params.next : "/quests";
  // Came from someone's QR or a crew invite: say who is waiting.
  const { data } = useApi<{ invite: string | null }>(`invite?next=${encodeURIComponent(next)}`);
  const { signIn } = useSession();
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [terms, setTerms] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!terms && name.trim() && Number(age)) return setErr("Bifează acordul ca să poți filma pentru misiuni.");
    if (!name.trim() || !Number(age)) return setErr("Completează numele și vârsta.");
    setErr(null);
    setBusy(true);
    try {
      const { me } = await act<{ me: Participant }>("join", { name: name.trim(), age: Number(age), terms });
      await signIn(me);
      // First stop after joining: bring your crew (skippable), then wherever they were going.
      // Came from a friend's or crew's code: go straight there.
      const target = next.startsWith("/friend/") || next.startsWith("/quests/crew") ? next : `/quests/crew?welcome=1&next=${encodeURIComponent(next)}`;
      go(target as Href);
    } catch (e) {
      setErr(e instanceof Error && e.message !== "Network request failed" ? e.message : "Nu ajungem la server. Verifică semnalul.");
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Pressable
        accessibilityLabel="Închide"
        onPress={() => (router.canDismiss() ? router.dismiss() : router.replace("/"))}
        style={[s.close, { top: Platform.OS === "ios" ? 16 : insets.top + 12 }]}
      >
        <X size={18} color={C.text} />
      </Pressable>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, justifyContent: "center", paddingHorizontal: 24, paddingVertical: 40, paddingBottom: insets.bottom + 40 }}
      >
        <T v="caps" size={10} color={C.brand}>
          {data?.invite ?? "Beach, Please! Quests"}
        </T>
        <T v="display" size={60} style={{ marginTop: 20, lineHeight: 58 }}>
          Intră în joc
        </T>
        <View style={{ marginTop: 20, gap: 10 }}>
          {(
            [
              [Flame, "Faci misiuni, strângi puncte, iei premii reale"],
              [Users, "Cu gașca deblocați quest-urile mari"],
              [CloudOff, "Merge și fără semnal, urcă singur mai târziu"],
            ] as const
          ).map(([Icon, text]) => (
            <View key={text} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <Icon size={16} color={C.brand} />
              <T size={14} color="rgba(255,255,255,0.85)" style={{ flex: 1 }}>
                {text}
              </T>
            </View>
          ))}
        </View>

        <View style={{ marginTop: 28, gap: 12 }}>
          <TextInput
            value={name}
            onChangeText={setName}
            maxLength={24}
            autoComplete="given-name"
            textContentType="givenName"
            autoCapitalize="words"
            placeholder="Prenumele tău"
            placeholderTextColor={C.muted}
            returnKeyType="next"
            style={s.input}
          />
          <TextInput
            value={age}
            onChangeText={(v) => setAge(v.replace(/\D/g, "").slice(0, 2))}
            keyboardType="number-pad"
            placeholder="Vârsta (de pe bilet)"
            placeholderTextColor={C.muted}
            style={s.input}
          />
          <Pressable onPress={() => setTerms(!terms)} style={s.terms} accessibilityRole="checkbox" accessibilityState={{ checked: terms }}>
            <View style={[s.box, terms && { backgroundColor: C.brand, borderColor: C.brand }]}>{terms && <Check size={14} color="#000" strokeWidth={3} />}</View>
            <T size={12} color="rgba(255,255,255,0.8)" style={{ flex: 1, lineHeight: 17 }}>
              Clipurile mele apar în feed-ul festivalului și pot fi folosite de Beach, Please! și parteneri pe social. Le pot ascunde sau șterge oricând din
              profil, iar cele șterse dispar de peste tot.
            </T>
          </Pressable>
          {err && (
            <T size={14} color={C.bad}>
              {err}
            </T>
          )}
          <Btn title="Hai în joc" onPress={submit} loading={busy} size={16} />
          <T size={11} color={C.muted} style={{ textAlign: "center" }}>
            În aplicația reală intri cu contul de pe bilet. Pentru demo: nume și vârstă.
          </T>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  input: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.surface,
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 16,
    color: C.text,
    fontFamily: F.body,
  },
  terms: { flexDirection: "row", alignItems: "flex-start", gap: 12, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.04)", padding: 14 },
  box: {
    marginTop: 1,
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: C.muted,
    alignItems: "center",
    justifyContent: "center",
  },
  close: {
    position: "absolute",
    right: 16,
    zIndex: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
});
