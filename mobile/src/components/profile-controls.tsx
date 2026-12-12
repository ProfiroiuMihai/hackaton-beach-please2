import { Image } from "expo-image";
import * as Location from "expo-location";
import { CloudOff, Eye, EyeOff, MapPin, Newspaper, RefreshCw, Trash2, UserRound, Wifi } from "lucide-react-native";
import { useEffect, useState } from "react";
import { ActivityIndicator, Animated, Dimensions, Linking, Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { act, media } from "@/lib/api";
import { STATUS_LABEL } from "@/lib/format";
import { useNet } from "@/lib/net";
import { useSession } from "@/lib/session";
import type { RelStatus } from "@/lib/types";
import { C } from "@/theme";
import { Btn, Card, T } from "./ui";

// Profile edits change the participant: refresh the saved session and reload the screen.
function useAfter(onChange?: () => void) {
  const { refresh } = useSession();
  return async () => {
    await refresh();
    onChange?.();
  };
}

// Bottom sheet over a dimmed screen (the web app's Sheet from capture.tsx).
export function Sheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const y = useState(() => new Animated.Value(600))[0];
  useEffect(() => {
    if (open) {
      y.setValue(600);
      Animated.spring(y, { toValue: 0, useNativeDriver: true, stiffness: 340, damping: 34, mass: 1 }).start();
    }
  }, [open, y]);
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={s.backdrop} onPress={onClose}>
        <Animated.View style={{ transform: [{ translateY: y }] }}>
          <Pressable onPress={() => {}} style={[s.sheet, { paddingBottom: Math.max(insets.bottom, 24) }]}>
            <View style={s.grip} />
            {children}
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

export function StatusPicker({ value, onChange }: { value: RelStatus | null; onChange?: () => void }) {
  const [v, setV] = useState(value);
  const [prev, setPrev] = useState(value);
  if (prev !== value) {
    setPrev(value);
    setV(value);
  }
  const after = useAfter(onChange);
  const set = async (st: RelStatus | null) => {
    setV(st);
    try {
      await act("updateProfile", { status: st });
      await after();
    } catch {
      setV(value);
    }
  };
  const opts: (RelStatus | null)[] = ["single", "taken", "complicated", null];
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
      {opts.map((o) => (
        <Pressable key={o ?? "none"} onPress={() => set(o)} style={[s.chip, { backgroundColor: v === o ? "#fff" : "rgba(255,255,255,0.07)" }]}>
          <T v="bold" size={12} color={v === o ? "#000" : "rgba(255,255,255,0.75)"}>
            {o ? `${STATUS_LABEL[o].emoji} ${STATUS_LABEL[o].text}` : "Nu arăt"}
          </T>
        </Pressable>
      ))}
    </View>
  );
}

// Picks from a fixed list (artists, sets). Shows the choice as chips, edits in a sheet.
export function ChipsEditor({
  field,
  value,
  options,
  empty,
  sub,
  title,
  onChange,
}: {
  field: "fav_artists" | "going";
  value: string[];
  options: { id: string; sub?: string }[];
  empty: string;
  sub?: boolean;
  title: string;
  onChange?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(value);
  const [pending, setPending] = useState(false);
  const after = useAfter(onChange);
  const save = async () => {
    setPending(true);
    try {
      await act("updateProfile", { [field]: sel });
      setOpen(false);
      await after();
    } finally {
      setPending(false);
    }
  };
  return (
    <>
      <Pressable
        onPress={() => {
          setSel(value);
          setOpen(true);
        }}
        style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}
      >
        {value.length ? (
          value.map((a) => (
            <View key={a} style={[s.chip, { backgroundColor: "rgba(255,255,255,0.08)" }]}>
              <T v="semibold" size={13}>
                {a}
              </T>
            </View>
          ))
        ) : (
          <T size={13} color={C.muted} style={{ paddingVertical: 6 }}>
            {empty}
          </T>
        )}
        <View style={[s.chip, { paddingHorizontal: 8 }]}>
          <T v="bold" size={13} color={C.brand}>
            Editează
          </T>
        </View>
      </Pressable>
      <Sheet open={open} onClose={() => setOpen(false)}>
        <T v="display" size={30} style={{ marginBottom: 12 }}>
          {title}
        </T>
        <ScrollView style={{ maxHeight: Dimensions.get("window").height * 0.52 }} contentContainerStyle={{ gap: 6 }}>
          {options.map((o) => {
            const on = sel.includes(o.id);
            return (
              <Pressable
                key={o.id}
                onPress={() => setSel((x) => (on ? x.filter((y) => y !== o.id) : [...x, o.id]))}
                style={[s.option, { backgroundColor: on ? "#fff" : "rgba(255,255,255,0.05)" }]}
              >
                <T v="semibold" size={15} color={on ? "#000" : C.text}>
                  {o.id}
                </T>
                {sub && o.sub ? (
                  <T size={12} color={on ? "rgba(0,0,0,0.6)" : C.muted}>
                    {o.sub}
                  </T>
                ) : null}
              </Pressable>
            );
          })}
        </ScrollView>
        <Btn title={pending ? "Salvăm…" : "Salvează"} onPress={save} disabled={pending} style={{ marginTop: 16 }} />
      </Sheet>
    </>
  );
}

export function ClipControls({ id, inFeed, onProfile, onChange }: { id: string; inFeed: boolean; onProfile: boolean; onChange?: () => void }) {
  const [feed, setFeed] = useState(inFeed);
  const [prof, setProf] = useState(onProfile);
  const [confirm, setConfirm] = useState(false);
  const [pending, setPending] = useState(false);
  const toggle = async (k: "in_feed" | "on_profile", v: boolean) => {
    if (k === "in_feed") setFeed(v);
    else setProf(v);
    try {
      await act("visibility", { id, patch: { [k]: v } });
      onChange?.();
    } catch {
      if (k === "in_feed") setFeed(!v);
      else setProf(!v);
    }
  };
  const remove = async () => {
    if (!confirm) return setConfirm(true);
    setPending(true);
    try {
      await act("deleteClip", { id });
      onChange?.();
    } finally {
      setPending(false);
    }
  };
  return (
    <View style={{ marginTop: 8, flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
      <Toggle on={feed} onPress={() => toggle("in_feed", !feed)} icon={<Newspaper size={12} color={C.brand} />} label="În feed" />
      <Toggle on={prof} onPress={() => toggle("on_profile", !prof)} icon={<UserRound size={12} color={C.brand} />} label="Pe profil" />
      <Pressable
        disabled={pending}
        onPress={remove}
        style={[s.small, { marginLeft: "auto", backgroundColor: confirm ? C.bad : "transparent" }]}
      >
        <Trash2 size={12} color={confirm ? "#fff" : C.muted} />
        <T v="bold" size={11} color={confirm ? "#fff" : C.muted}>
          {confirm ? "Sigur? Dispare de peste tot" : "Șterge"}
        </T>
      </Pressable>
    </View>
  );
}

function Toggle({ on, onPress, icon, label }: { on: boolean; onPress: () => void; icon: React.ReactNode; label: string }) {
  return (
    <Pressable onPress={onPress} style={[s.small, { backgroundColor: on ? "rgba(0,255,0,0.15)" : "rgba(255,255,255,0.06)" }]}>
      {on ? icon : <EyeOff size={12} color={C.muted} />}
      <T v="bold" size={11} color={on ? C.brand : C.muted} style={on ? undefined : { textDecorationLine: "line-through" }}>
        {label}
      </T>
    </Pressable>
  );
}

// What waits on the phone, and the "no signal" switch for the demo.
export function PhoneQueue() {
  const net = useNet();
  return (
    <Card style={{ padding: 16 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        {net.online ? <Wifi size={16} color={C.brand} /> : <CloudOff size={16} color={C.wait} />}
        <T v="bold" size={14} style={{ flex: 1 }}>
          {net.online ? "Ai semnal" : "Fără semnal"}
        </T>
        <Pressable
          onPress={() => net.setSimulated(!net.simulated)}
          accessibilityLabel="Simulează fără semnal"
          accessibilityRole="switch"
          accessibilityState={{ checked: net.simulated }}
          style={[s.switch, { backgroundColor: net.simulated ? C.wait : "rgba(255,255,255,0.15)" }]}
        >
          <View style={[s.knob, { left: net.simulated ? 24 : 4 }]} />
        </Pressable>
      </View>
      <T size={11} color={C.muted} style={{ marginTop: 4 }}>
        Comutatorul simulează lipsa de semnal de pe plajă, pentru demo.
      </T>
      {net.queue.length > 0 ? (
        <View style={{ marginTop: 12, gap: 8 }}>
          {net.queue.map((q) => {
            const poster = q.frameUris[1] ?? q.frameUris[0];
            return (
              <View key={q.id} style={s.queued}>
                {poster ? (
                  <Image source={{ uri: poster }} style={s.qThumb} contentFit="cover" />
                ) : (
                  <Image source={{ uri: media(q.questCover) }} style={[s.qThumb, { backgroundColor: "rgba(255,255,255,0.05)" }]} contentFit="cover" />
                )}
                <View style={{ flex: 1, minWidth: 0 }}>
                  <T v="semibold" size={14} numberOfLines={1}>
                    {q.questTitle}
                  </T>
                  <T size={11} color={C.wait}>
                    Pe telefon · +{q.points} în așteptare
                  </T>
                </View>
                {net.syncing ? <ActivityIndicator size="small" color={C.brand} /> : <CloudOff size={16} color={C.wait} />}
              </View>
            );
          })}
          {net.online && (
            <Btn kind="ghost" onPress={net.flush} style={{ backgroundColor: "#fff", paddingVertical: 12 }} textColor="#000" size={14} title="Urcă acum" icon={<RefreshCw size={14} color="#000" />} />
          )}
        </View>
      ) : (
        <T size={13} color={C.muted} style={{ marginTop: 12 }}>
          Nimic nu așteaptă. Tot ce filmezi fără semnal apare aici și urcă singur.
        </T>
      )}
    </Card>
  );
}

export function TrackingCard({ tracking, hasTrail, onChange }: { tracking: boolean; hasTrail: boolean; onChange?: () => void }) {
  const [ask, setAsk] = useState(false);
  const [pending, setPending] = useState(false);
  const [err, setErr] = useState("");
  // The map can be on in the profile while the phone refuses location: then nothing is drawn.
  const [blocked, setBlocked] = useState(false);
  const after = useAfter(onChange);

  useEffect(() => {
    if (!tracking) return;
    Location.getForegroundPermissionsAsync()
      .then((p) => setBlocked(p.status === "denied"))
      .catch(() => {});
  }, [tracking]);

  const enable = async () => {
    setErr("");
    setPending(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setErr("Telefonul n-a dat acces la locație. Îl poți porni din setări.");
        return;
      }
      await act("setTracking", { on: true });
      setAsk(false);
      await after();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Ceva n-a mers");
    } finally {
      setPending(false);
    }
  };

  const demo = async () => {
    setPending(true);
    try {
      await act("demoNight");
      await after();
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {!tracking ? (
          <Btn
            title="Pornește harta nopții"
            icon={<MapPin size={16} color="#000" />}
            onPress={() => setAsk(true)}
            size={14}
            style={{ paddingVertical: 12, paddingHorizontal: 16 }}
          />
        ) : blocked ? (
          <Pressable
            onPress={() => Linking.openSettings()}
            style={[s.small, { backgroundColor: "rgba(255,201,77,0.15)", borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8 }]}
          >
            <MapPin size={14} color={C.wait} />
            <T v="bold" size={12} color={C.wait}>
              Telefonul nu dă locația. Deschide setările →
            </T>
          </Pressable>
        ) : (
          <View style={[s.small, { backgroundColor: "rgba(0,255,0,0.15)", borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8 }]}>
            <Eye size={14} color={C.brand} />
            <T v="bold" size={12} color={C.brand}>
              Harta se desenează cât ai aplicația deschisă
            </T>
          </View>
        )}
        <Btn
          kind="quiet"
          textColor={C.text}
          size={12}
          onPress={demo}
          disabled={pending}
          title={pending ? "…" : hasTrail ? "Altă noapte (demo)" : "Simulează noaptea (demo)"}
          style={{ paddingVertical: 12, paddingHorizontal: 16 }}
        />
      </View>
      <Sheet open={ask} onClose={() => setAsk(false)}>
        <View style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: C.brand, alignItems: "center", justifyContent: "center" }}>
          <MapPin size={26} color="#000" />
        </View>
        <T v="display" size={30} style={{ marginTop: 16 }}>
          Harta nopții tale
        </T>
        <T size={14} color="rgba(255,255,255,0.85)" style={{ marginTop: 12, lineHeight: 20 }}>
          Cât ai aplicația deschisă, desenăm pe unde ai fost: scene, standuri, plajă. Din ea iese aftermovie-ul tău, cu concertele la care ai fost.
        </T>
        <T size={12} color={C.muted} style={{ marginTop: 8 }}>
          Doar tu și prietenii tăi o vedeți. O oprești oricând.
        </T>
        {err ? (
          <T size={14} color={C.bad} style={{ marginTop: 12 }}>
            {err}
          </T>
        ) : null}
        <Btn title={pending ? "Pornim…" : "Permite locația"} onPress={enable} disabled={pending} style={{ marginTop: 20 }} />
      </Sheet>
    </>
  );
}

export function StopTracking({ onChange }: { onChange?: () => void }) {
  const [pending, setPending] = useState(false);
  const after = useAfter(onChange);
  return (
    <Pressable
      disabled={pending}
      onPress={async () => {
        setPending(true);
        try {
          await act("setTracking", { on: false });
          await after();
        } finally {
          setPending(false);
        }
      }}
    >
      <T v="semibold" size={12} color={C.muted} style={{ textDecorationLine: "underline" }}>
        Oprește harta
      </T>
    </Pressable>
  );
}

// From the night map to the profile: "you were at these sets, keep them as favourites?"
export function KeepSeenArtists({ seen, fav, onChange }: { seen: string[]; fav: string[]; onChange?: () => void }) {
  const [pending, setPending] = useState(false);
  const after = useAfter(onChange);
  const missing = seen.filter((a) => !fav.includes(a));
  if (!missing.length) return null;
  return (
    <Pressable
      disabled={pending}
      style={{ marginTop: 8 }}
      onPress={async () => {
        setPending(true);
        try {
          await act("updateProfile", { fav_artists: [...fav, ...missing] });
          await after();
        } finally {
          setPending(false);
        }
      }}
    >
      <T v="bold" size={12} color={C.brand2}>
        {pending ? "Le adăugăm…" : `+ Pune-i pe toți ${missing.length} la artiști preferați`}
      </T>
    </Pressable>
  );
}

const s = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.6)" },
  sheet: {
    width: "100%",
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    backgroundColor: C.surface,
    padding: 24,
    shadowColor: "#000",
    shadowOpacity: 0.6,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: -20 },
  },
  grip: { alignSelf: "center", marginTop: -8, marginBottom: 16, width: 40, height: 4, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.2)" },
  chip: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  option: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderRadius: 16, paddingHorizontal: 16, paddingVertical: 12 },
  small: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  switch: { width: 48, height: 28, borderRadius: 14 },
  knob: { position: "absolute", top: 4, width: 20, height: 20, borderRadius: 10, backgroundColor: "#fff" },
  queued: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.04)", padding: 8 },
  qThumb: { width: 40, height: 56, borderRadius: 8 },
});
