import { CameraView, useCameraPermissions } from "expo-camera";
import { router, type Href } from "expo-router";
import { QrCode, ScanLine, Share2, Smartphone, X } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { Animated, Easing, Modal, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import QRCode from "react-native-qrcode-svg";
import Svg, { Circle } from "react-native-svg";
import { act, API_URL } from "@/lib/api";
import type { FriendCard } from "@/lib/types";
import { C } from "@/theme";
import { buzz } from "./burst";
import { Field, shareLink } from "./crew-setup";
import { Matched } from "./matched";
import { Btn, T } from "./ui";

type Me = { name: string; color: string; code: string; photo?: string | null };
type Phase = "idle" | "holding" | "searching" | "matched" | "missed";

const HOLD_MS = 900;
const RING = 2 * Math.PI * 76;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// A scanned QR: the web links (…/app/friend/CODE, …/app/quests/crew/join/CODE), the app's own
// links, or a bare code (5 letters = a person, 6 = a crew).
export function routeFromQr(data: string): Href | null {
  const s = data.trim();
  const crew = s.match(/\/(?:app\/)?quests\/crew\/join\/([A-Z0-9]+)/i)?.[1];
  if (crew) return { pathname: "/quests/crew/join/[code]", params: { code: crew.toUpperCase() } };
  const friend = s.match(/\/(?:app\/)?(?:friend|u)\/([A-Z0-9]+)/i)?.[1];
  if (friend) return { pathname: "/friend/[code]", params: { code: friend.toUpperCase() } };
  if (/^[A-Z0-9]{6}$/i.test(s)) return { pathname: "/quests/crew/join/[code]", params: { code: s.toUpperCase() } };
  if (/^[A-Z0-9]{5}$/i.test(s)) return { pathname: "/friend/[code]", params: { code: s.toUpperCase() } };
  return null;
}

// Tap phones: both people hold the button at the same moment; the server pairs the two presses.
export function Connect({ me, myCrew }: { me: Me; myCrew: { id: string; name: string } | null }) {
  const [tab, setTab] = useState<"tap" | "code">("tap");
  const [phase, setPhase] = useState<Phase>("idle");
  const [friend, setFriend] = useState<FriendCard | null>(null);
  const [code, setCode] = useState("");
  const [scanning, setScanning] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const alive = useRef(true);
  const fill = useState(() => new Animated.Value(0))[0];

  useEffect(
    () => () => {
      alive.current = false;
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const found = (f: FriendCard) => {
    if (!alive.current) return;
    setFriend(f);
    setPhase("matched");
    buzz("success");
  };

  const go = async () => {
    setPhase("searching");
    buzz();
    try {
      const r = await act<{ tapId: string; friend: FriendCard | null }>("tap");
      if (r.friend) return found(r.friend);
      const until = Date.now() + 7000;
      while (Date.now() < until && alive.current) {
        await new Promise((res) => setTimeout(res, 600));
        const f = await act<FriendCard | null>("tapStatus", { tapId: r.tapId });
        if (f) return found(f);
      }
      if (alive.current) setPhase("missed");
    } catch {
      if (alive.current) setPhase("missed");
    }
  };

  const down = () => {
    if (phase === "searching") return;
    setPhase("holding");
    buzz();
    fill.setValue(0);
    Animated.timing(fill, { toValue: 1, duration: HOLD_MS, easing: Easing.linear, useNativeDriver: false }).start();
    timer.current = setTimeout(go, HOLD_MS);
  };
  const up = () => {
    if (phase === "holding") {
      if (timer.current) clearTimeout(timer.current);
      fill.stopAnimation();
      fill.setValue(0);
      setPhase("idle");
    }
  };

  const demo = async () => {
    setPhase("searching");
    await new Promise((r) => setTimeout(r, 1200));
    try {
      found(await act<FriendCard>("demoTap"));
    } catch {
      if (alive.current) setPhase("missed");
    }
  };

  const lookUp = () => {
    const c = code.trim().toUpperCase();
    if (c) router.push({ pathname: "/friend/[code]", params: { code: c } });
  };

  if (phase === "matched" && friend)
    return (
      <View style={{ paddingHorizontal: 24, paddingTop: 40 }}>
        <Matched me={me} friend={friend} myCrew={myCrew} onAgain={() => setPhase("idle")} />
      </View>
    );

  const myUrl = `${API_URL}/app/friend/${me.code}`;
  const active = phase === "holding" || phase === "searching";

  return (
    <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 16 }}>
      <View style={{ alignSelf: "center", flexDirection: "row", gap: 4, borderRadius: 999, backgroundColor: "rgba(255,255,255,0.06)", padding: 4 }}>
        <TabButton on={tab === "tap"} onPress={() => setTab("tap")} icon={Smartphone} label="Apropie telefoanele" />
        <TabButton on={tab === "code"} onPress={() => setTab("code")} icon={QrCode} label="Codul meu" />
      </View>

      {tab === "tap" ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 24 }}>
          <View style={{ width: 288, height: 288, alignItems: "center", justifyContent: "center" }}>
            {[0, 1, 2].map((i) => (
              <Ripple key={i} i={i} searching={phase === "searching"} />
            ))}
            <Pressable
              onPressIn={down}
              onPressOut={up}
              accessibilityLabel="Ține apăsat ca să vă împrieteniți"
              style={{
                width: 160,
                height: 160,
                borderRadius: 80,
                backgroundColor: C.brand,
                alignItems: "center",
                justifyContent: "center",
                shadowColor: C.brand,
                shadowOpacity: 0.8,
                shadowRadius: 30,
                shadowOffset: { width: 0, height: 0 },
                elevation: 12,
              }}
            >
              <Svg width={160} height={160} viewBox="0 0 160 160" style={[StyleSheet.absoluteFill, { transform: [{ rotate: "-90deg" }] }]}>
                <AnimatedCircle
                  cx={80}
                  cy={80}
                  r={76}
                  fill="none"
                  stroke="#000"
                  strokeWidth={5}
                  strokeLinecap="round"
                  strokeDasharray={`${RING} ${RING}`}
                  strokeDashoffset={phase === "searching" ? 0 : fill.interpolate({ inputRange: [0, 1], outputRange: [RING, 0] })}
                  opacity={active ? 0.35 : 0}
                />
              </Svg>
              <T size={48}>🤝</T>
              <T v="extrabold" size={12} color="#000" style={{ marginTop: 4, textTransform: "uppercase", letterSpacing: 1 }}>
                {phase === "searching" ? "Căutăm…" : "Ține apăsat"}
              </T>
            </Pressable>
          </View>
          <T v="display" size={36} style={{ marginTop: 24, textAlign: "center" }}>
            {phase === "missed" ? "Nu v-am prins" : "Apropiați telefoanele"}
          </T>
          <T size={14} color={C.muted} style={{ marginTop: 12, maxWidth: 300, textAlign: "center" }}>
            {phase === "missed"
              ? "Țineți apăsat amândoi în aceeași secundă. Sau arată-i codul tău."
              : phase === "searching"
                ? "Prietenul ține apăsat acum pe telefonul lui…"
                : "Amândoi deschideți ecranul ăsta și țineți apăsat în același timp. Gata: sunteți prieteni și în aceeași gașcă."}
          </T>
          <Pressable onPress={demo} style={{ marginTop: 32 }}>
            <T size={12} color={C.muted} style={{ textDecorationLine: "underline" }}>
              Ai un singur telefon? Simulează al doilea (demo)
            </T>
          </Pressable>
        </View>
      ) : (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 24 }}>
          <View style={{ borderRadius: 28, backgroundColor: "#fff", padding: 20 }}>
            <QRCode value={myUrl} size={210} ecl="M" />
          </View>
          <T v="display" size={48} style={{ marginTop: 20, letterSpacing: 9.6 }}>
            {me.code}
          </T>
          <T size={14} color={C.muted} style={{ marginTop: 12, maxWidth: 300, textAlign: "center" }}>
            Prietenul îndreaptă camera telefonului spre cod. Se deschide aplicația și vă împrieteniți dintr-o atingere.
          </T>
          <Pressable onPress={() => shareLink(myUrl, `${me.name} pe Beach, Please!`)} style={{ marginTop: 16, flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Share2 size={14} color={C.brand} />
            <T v="bold" size={13} color={C.brand}>
              Trimite-i linkul
            </T>
          </Pressable>
          <Btn
            kind="quiet"
            icon={<ScanLine size={18} color={C.brand} />}
            title="Scanează codul prietenului"
            onPress={() => setScanning(true)}
            style={{ marginTop: 24, width: "100%", maxWidth: 320 }}
          />
          <View style={{ marginTop: 12, flexDirection: "row", gap: 8, width: "100%", maxWidth: 320 }}>
            <Field value={code} onChangeText={setCode} maxLength={6} placeholder="Codul prietenului" mono upper onSubmit={lookUp} />
            <Btn kind="quiet" textColor={C.text} size={14} title="Caută" onPress={lookUp} style={{ paddingVertical: 12, paddingHorizontal: 16 }} />
          </View>
        </View>
      )}
      <Scanner open={scanning} onClose={() => setScanning(false)} />
    </View>
  );
}

function TabButton({ on, onPress, icon: Icon, label }: { on: boolean; onPress: () => void; icon: typeof Smartphone; label: string }) {
  return (
    <Pressable
      onPress={onPress}
      style={{ flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: on ? "#fff" : "transparent" }}
    >
      <Icon size={14} color={on ? "#000" : "rgba(255,255,255,0.7)"} />
      <T v="bold" size={13} color={on ? "#000" : "rgba(255,255,255,0.7)"}>
        {label}
      </T>
    </Pressable>
  );
}

// Rings around the button: still while waiting, pulsing out while searching.
function Ripple({ i, searching }: { i: number; searching: boolean }) {
  const t = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    if (!searching) {
      t.stopAnimation();
      t.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(i * 500),
        Animated.timing(t, { toValue: 1, duration: 1600, easing: Easing.out(Easing.ease), useNativeDriver: true }),
        Animated.timing(t, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [i, searching, t]);
  const rest = 0.55 + i * 0.2;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: "absolute",
        width: 288,
        height: 288,
        borderRadius: 144,
        borderWidth: 1,
        borderColor: "rgba(0,255,0,0.4)",
        opacity: searching ? t.interpolate({ inputRange: [0, 1], outputRange: [0.8, 0] }) : 0.25,
        transform: [{ scale: searching ? t.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1.15] }) : rest }],
      }}
    />
  );
}

// Full-screen camera that reads a friend's or a crew's QR code and opens it in the app.
function Scanner({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [wrong, setWrong] = useState(false);
  const done = useRef(false);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (open) {
      done.current = false;
      // Each time the scanner opens it starts clean.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setWrong(false);
    }
  }, [open]);

  const scanned = ({ data }: { data: string }) => {
    if (done.current) return;
    const to = routeFromQr(data);
    if (!to) return setWrong(true);
    done.current = true;
    buzz("success");
    onClose();
    router.push(to);
  };

  return (
    <Modal visible={open} animationType="slide" onRequestClose={onClose} presentationStyle="fullScreen">
      <View style={{ flex: 1, backgroundColor: "#000" }}>
        {permission?.granted ? (
          <CameraView style={StyleSheet.absoluteFill} facing="back" barcodeScannerSettings={{ barcodeTypes: ["qr"] }} onBarcodeScanned={open ? scanned : undefined} />
        ) : (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 32, gap: 16 }}>
            <T v="display" size={36} style={{ textAlign: "center" }}>
              Scanează codul
            </T>
            <T size={14} color={C.muted} style={{ textAlign: "center" }}>
              Ca să citim codul prietenului, avem nevoie de cameră.
            </T>
            {permission && !permission.granted && <Btn title="Pornește camera" onPress={requestPermission} />}
          </View>
        )}
        <View pointerEvents="none" style={{ position: "absolute", top: "50%", left: "50%", width: 240, height: 240, marginLeft: -120, marginTop: -120, borderRadius: 28, borderWidth: 3, borderColor: C.brand, opacity: permission?.granted ? 1 : 0 }} />
        <View style={{ position: "absolute", left: 0, right: 0, bottom: insets.bottom + 32, alignItems: "center", gap: 12, paddingHorizontal: 24 }}>
          {permission?.granted && (
            <View style={{ borderRadius: 999, backgroundColor: "rgba(0,0,0,0.6)", paddingHorizontal: 14, paddingVertical: 8 }}>
              <T v="semibold" size={13} color={wrong ? C.wait : C.text} style={{ textAlign: "center" }}>
                {wrong ? "Codul ăsta nu e de la Beach, Please! Quests" : "Îndreaptă camera spre codul QR al prietenului"}
              </T>
            </View>
          )}
        </View>
        <Pressable
          onPress={onClose}
          accessibilityLabel="Închide"
          style={{ position: "absolute", top: Math.max(insets.top, 16) + 4, right: 16, width: 44, height: 44, borderRadius: 22, backgroundColor: "rgba(0,0,0,0.6)", alignItems: "center", justifyContent: "center" }}
        >
          <X size={20} color="#fff" />
        </Pressable>
      </View>
    </Modal>
  );
}
