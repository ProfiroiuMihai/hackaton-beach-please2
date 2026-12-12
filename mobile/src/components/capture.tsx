import AsyncStorage from "@react-native-async-storage/async-storage";
import { BlurView } from "expo-blur";
import {
  CameraView,
  useCameraPermissions,
  useMicrophonePermissions,
  type CameraType,
} from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import {
  Camera,
  Check,
  CloudOff,
  ImagePlus,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  SwitchCamera,
  Users,
  Wifi,
  X,
} from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { act } from "@/lib/api";
import { useNet } from "@/lib/net";
import type { Precheck } from "@/lib/types";
import { extOf, framesFromVideo, toDataUrl, uploadClip } from "@/lib/upload";
import { C } from "@/theme";
import { Burst, buzz } from "./burst";
import { Btn, Shimmer, T } from "./ui";

// Filming flow of a quest (web: src/components/capture.tsx): film with the camera or pick from the
// gallery, tag the crew, instant AI look on 3 frames, upload straight to Storage, points on the spot.
// Without signal the clip waits on the phone and goes up on its own later.

type Member = { id: string; name: string; color: string };
type Quest = {
  id: string;
  title: string;
  emoji: string;
  cover?: string;
  points: number;
  crew_min: number;
  must_show: string | null;
};
type Picked = { uri: string; frames: string[]; duration: number; ext: string };
type Phase =
  | "idle"
  | "primer"
  | "camera"
  | "reading"
  | "review"
  | "sending"
  | "done"
  | "queued"
  | "error";

const PRIMED = "fq_media_ok";
const MAX_SECONDS = 60;

// Space the floating action bar takes above the tab bar; screens add it at the end of their content.
export const CAPTURE_SPACE = 120;

const newId = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

// `again`: shown when you already did this challenge, saying what another clip is still good for.
export function Capture({
  quest,
  me,
  crew,
  onDone,
  again,
}: {
  quest: Quest;
  me: Member;
  crew: Member[];
  onDone?: () => void;
  again?: string;
}) {
  const net = useNet();
  const insets = useSafeAreaInsets();
  const [camPerm, requestCam] = useCameraPermissions();
  const [micPerm, requestMic] = useMicrophonePermissions();
  const pendingSource = useRef<"camera" | "gallery">("camera");
  const [primed, setPrimed] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [clip, setClip] = useState<Picked | null>(null);
  const [tagged, setTagged] = useState<string[]>(() =>
    quest.crew_min > 1 ? crew.map((c) => c.id) : [],
  );
  const [others, setOthers] = useState(0);
  const [check, setCheck] = useState<Precheck | "loading" | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [queuedId, setQueuedId] = useState<string | null>(null);
  const uploaded =
    phase === "queued" &&
    queuedId !== null &&
    net.online &&
    !net.syncing &&
    !net.queue.some((q) => q.id === queuedId);
  const [result, setResult] = useState<{
    points: number;
    people: number;
    inFeed: boolean;
    missed: string | null;
  } | null>(null);
  const canRecord = Platform.OS !== "web";

  const inClip = 1 + tagged.length + others;
  const enough = inClip >= quest.crew_min;

  useEffect(() => {
    AsyncStorage.getItem(PRIMED).then((v) => setPrimed(v === "1"));
  }, []);

  const runCheck = async (frames: string[], people: number) => {
    if (!net.online || !frames.length) return setCheck(null);
    setCheck("loading");
    try {
      const data = await Promise.all(frames.slice(0, 3).map(toDataUrl));
      setCheck(
        await act<Precheck>("precheck", {
          questId: quest.id,
          frames: data,
          people,
        }),
      );
    } catch {
      setCheck(null);
    }
  };

  const onPicked = async (uri: string, duration: number, ext: string) => {
    setPhase("reading");
    try {
      const d = duration > 0 ? duration : 5;
      const frames = Platform.OS === "web" ? [] : await framesFromVideo(uri, d);
      setClip({ uri, frames, duration: d, ext });
      setPhase("review");
      runCheck(frames, Math.max(inClip, quest.crew_min));
    } catch (e) {
      setError(
        (e as Error).message || "Nu pot citi clipul. Încearcă un MP4 sau MOV.",
      );
      setPhase("error");
    }
  };

  const pickGallery = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["videos"],
        allowsEditing: false,
        quality: 1,
      });
      if (res.canceled || !res.assets?.length) return setPhase("idle");
      const a = res.assets[0];
      const ext =
        a.mimeType === "video/quicktime"
          ? "mov"
          : a.mimeType === "video/webm"
            ? "webm"
            : extOf(a.fileName ?? a.uri);
      onPicked(a.uri, a.duration ? a.duration / 1000 : 0, ext);
    } catch (e) {
      setError((e as Error).message || "Nu pot deschide galeria.");
      setPhase("error");
    }
  };

  const openCamera = async () => {
    const cam = camPerm?.granted ? camPerm : await requestCam();
    if (!cam.granted) {
      setError(
        "Fără acces la cameră. Îl pornești din Setările telefonului sau alegi un clip din galerie.",
      );
      return setPhase("error");
    }
    // Without the microphone the clip is filmed without sound.
    if (!micPerm?.granted) await requestMic().catch(() => null);
    setPhase("camera");
  };

  const go = (source: "camera" | "gallery") =>
    source === "camera" && canRecord ? openCamera() : pickGallery();

  const open = (source: "camera" | "gallery") => {
    pendingSource.current = source;
    if (!primed) return setPhase("primer");
    go(source);
  };

  const allow = () => {
    AsyncStorage.setItem(PRIMED, "1");
    setPrimed(true);
    setPhase("idle");
    // iOS can't show the picker while the sheet is still closing.
    setTimeout(
      () => go(pendingSource.current),
      Platform.OS === "ios" ? 450 : 0,
    );
  };

  const reset = () => {
    setClip(null);
    setCheck(null);
    setProgress(0);
    setError("");
    setPhase("idle");
  };

  const send = async () => {
    if (!clip) return;
    buzz();
    const precheck = check && check !== "loading" ? check : null;
    if (!net.online) {
      const id = newId();
      try {
        await net.enqueue({
          id,
          questId: quest.id,
          questTitle: quest.title,
          questEmoji: quest.emoji,
          questCover: quest.cover,
          points: quest.points,
          videoUri: clip.uri,
          ext: clip.ext,
          frameUris: clip.frames,
          duration: clip.duration,
          people: tagged,
          others,
          createdAt: Date.now(),
        });
      } catch (e) {
        setError(
          (e as Error).message || "Nu am putut salva clipul pe telefon.",
        );
        return setPhase("error");
      }
      setQueuedId(id);
      setPhase("queued");
      buzz("success");
      return;
    }
    setPhase("sending");
    try {
      const { videoPath, framePaths } = await uploadClip(
        { videoUri: clip.uri, ext: clip.ext, frameUris: clip.frames },
        setProgress,
      );
      const r = await act<{ id: string; points: number; people: number }>(
        "submit",
        {
          questId: quest.id,
          videoPath,
          framePaths,
          duration: clip.duration,
          people: tagged,
          others,
          precheck,
        },
      );
      setProgress(100);
      setResult({
        points: r.points,
        people: r.people,
        inFeed: Boolean(precheck?.ok),
        missed:
          precheck && !precheck.ok
            ? (precheck.checks.find((c) => !c.ok)?.label ?? null)
            : null,
      });
      setPhase("done");
      buzz("success");
      onDone?.();
    } catch (e) {
      setError((e as Error).message || "Upload eșuat");
      setPhase("error");
    }
  };

  const toggle = (id: string) =>
    setTagged((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]));

  const leave = (href: Parameters<typeof router.navigate>[0]) => {
    reset();
    router.navigate(href);
  };

  const full = phase !== "idle" && phase !== "primer";
  const closeFull = () => {
    if (phase === "sending" || phase === "camera") return;
    reset();
  };

  return (
    <>
      {/* Floating action bar, above the tab bar */}
      <View style={[s.bar, { bottom: Math.max(insets.bottom, 12) + 80 }]}>
        <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
        <View
          style={[StyleSheet.absoluteFill, { backgroundColor: C.material }]}
        />
        {again ? (
          <T
            v="semibold"
            size={11}
            color={C.muted}
            style={{
              textAlign: "center",
              paddingHorizontal: 8,
              marginBottom: 8,
            }}
          >
            {again}
          </T>
        ) : (
          quest.crew_min > 1 && (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                paddingHorizontal: 8,
                marginBottom: 8,
              }}
            >
              <Users size={12} color={C.muted} />
              {crew.length + 1 >= quest.crew_min ? (
                <T
                  v="semibold"
                  size={11}
                  color={C.muted}
                  style={{ textAlign: "center" }}
                >
                  Quest de gașcă: minim {quest.crew_min} · voi sunteți{" "}
                  {crew.length + 1}{" "}
                  <T v="semibold" size={11} color={C.brand}>
                    ✓
                  </T>
                </T>
              ) : (
                <T
                  v="semibold"
                  size={11}
                  color={C.muted}
                  style={{ textAlign: "center", flexShrink: 1 }}
                >
                  Minim {quest.crew_min} în clip ·{" "}
                  {crew.length
                    ? `voi sunteți ${crew.length + 1}`
                    : "ești singur"}
                  , mai prindeți {quest.crew_min - crew.length - 1} în cadru{" "}
                  <T
                    v="semibold"
                    size={11}
                    color={C.brand}
                    onPress={() => router.navigate("/quests/crew")}
                  >
                    sau chemați-i în gașcă
                  </T>
                </T>
              )}
            </View>
          )
        )}
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Btn
            title={
              canRecord
                ? again
                  ? "Filmează din nou"
                  : "Filmează"
                : "Alege clipul"
            }
            icon={
              canRecord ? (
                <Camera size={19} color="#000" />
              ) : (
                <ImagePlus size={19} color="#000" />
              )
            }
            onPress={() => open(canRecord ? "camera" : "gallery")}
            style={{ flex: 1, borderRadius: 20, paddingVertical: 16 }}
          />
          {canRecord && (
            <Btn
              kind="quiet"
              title="Din galerie"
              textColor={C.text}
              size={14}
              icon={<ImagePlus size={18} color={C.text} />}
              onPress={() => open("gallery")}
              style={{ borderRadius: 20, paddingHorizontal: 16 }}
            />
          )}
        </View>
      </View>

      <Sheet visible={phase === "primer"} onClose={() => setPhase("idle")}>
        <View
          style={{
            width: 56,
            height: 56,
            borderRadius: 16,
            backgroundColor: C.brand,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Camera size={26} color="#000" />
        </View>
        <T v="display" size={30} style={{ marginTop: 16 }}>
          Filmezi cu camera ta
        </T>
        <View style={{ marginTop: 16, gap: 12 }}>
          <Li icon={<Camera size={16} color={C.brand} />}>
            Se deschide camera telefonului, la calitate maximă. Nu filmezi
            într-un ecran mic.
          </Li>
          <Li icon={<ImagePlus size={16} color={C.brand} />}>
            Sau alegi un clip din galerie. Vedem doar clipul ales, nimic
            altceva.
          </Li>
          <Li icon={<CloudOff size={16} color={C.brand} />}>
            Fără semnal? Clipul stă pe telefon și urcă singur când prinzi net.
          </Li>
        </View>
        <Btn
          title="Permite accesul"
          onPress={allow}
          style={{ marginTop: 24 }}
        />
        <T
          size={11}
          color={C.muted}
          style={{ marginTop: 12, textAlign: "center" }}
        >
          Telefonul te întreabă o singură dată.
        </T>
      </Sheet>

      <Modal
        visible={full}
        animationType="slide"
        presentationStyle="fullScreen"
        statusBarTranslucent
        onRequestClose={closeFull}
      >
        <View style={{ flex: 1, backgroundColor: C.bg }}>
          {phase === "camera" ? (
            <Recorder
              mute={!micPerm?.granted}
              onClose={() => setPhase("idle")}
              onRecorded={(uri, secs) => onPicked(uri, secs, extOf(uri))}
              onError={(msg) => {
                setError(msg);
                setPhase("error");
              }}
            />
          ) : phase === "done" || phase === "queued" ? (
            <View
              style={{
                flex: 1,
                alignItems: "center",
                justifyContent: "center",
                paddingHorizontal: 32,
                paddingTop: insets.top,
                paddingBottom: insets.bottom,
              }}
            >
              {phase === "done" ? (
                <>
                  <Burst emoji="✨" count={14} spread={150} />
                  <Pop>
                    <T
                      v="display"
                      size={96}
                      color={C.brand}
                      style={{ lineHeight: 100 }}
                    >
                      +{result?.points ?? quest.points}
                    </T>
                  </Pop>
                  <T
                    v="bold"
                    size={18}
                    style={{ marginTop: 12, textAlign: "center" }}
                  >
                    {result && result.people > 1
                      ? `puncte pentru fiecare din ${result.people}`
                      : "puncte, în așteptare"}
                  </T>
                  {result && result.people > 1 && (
                    <View style={{ marginTop: 12, flexDirection: "row" }}>
                      {[me, ...crew.filter((c) => tagged.includes(c.id))].map(
                        (m, i) => (
                          <View
                            key={m.id}
                            style={{
                              width: 36,
                              height: 36,
                              borderRadius: 18,
                              marginLeft: i ? -8 : 0,
                              backgroundColor: m.color,
                              alignItems: "center",
                              justifyContent: "center",
                              borderWidth: 2,
                              borderColor: "#000",
                            }}
                          >
                            <T v="heavy" size={14} color="#000">
                              {m.name[0]}
                            </T>
                          </View>
                        ),
                      )}
                    </View>
                  )}
                  <T
                    size={14}
                    color={C.muted}
                    style={{
                      marginTop: 12,
                      maxWidth: 320,
                      textAlign: "center",
                      lineHeight: 20,
                    }}
                  >
                    {result?.inFeed
                      ? "AI-ul a zis da. Clipul e deja în feed. Seara se confirmă punctele."
                      : result?.missed
                        ? `AI-ul n-a văzut clar: ${result.missed.toLowerCase()}. Verificarea completă se face în câteva secunde. Un clip refăcut are șanse mai mari.`
                        : "Le vezi deja în profil. Seara, AI-ul verifică clipul și punctele devin definitive."}
                  </T>
                  <View
                    style={{
                      marginTop: 32,
                      width: "100%",
                      maxWidth: 320,
                      gap: 8,
                    }}
                  >
                    {result?.inFeed && (
                      <Btn
                        title="Vezi-l în feed"
                        onPress={() =>
                          leave({
                            pathname: "/quests/feed",
                            params: { sort: "new" },
                          })
                        }
                      />
                    )}
                    {result?.missed && (
                      <Btn title="Refă clipul" onPress={reset} />
                    )}
                    <Btn
                      kind="quiet"
                      title="Alt quest"
                      textColor={C.text}
                      onPress={() => leave("/quests")}
                    />
                  </View>
                </>
              ) : (
                <>
                  <Pop from="up">
                    <View
                      style={{
                        width: 96,
                        height: 96,
                        borderRadius: 32,
                        backgroundColor: "#2a2206",
                        borderWidth: 1,
                        borderColor: "rgba(255,201,77,0.3)",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <CloudOff size={40} color={C.wait} />
                    </View>
                  </Pop>
                  <T
                    v="display"
                    size={36}
                    style={{ marginTop: 24, textAlign: "center" }}
                  >
                    {uploaded ? "A urcat singur ✓" : "Salvat pe telefon"}
                  </T>
                  <T
                    size={14}
                    color={C.muted}
                    style={{
                      marginTop: 12,
                      maxWidth: 320,
                      textAlign: "center",
                      lineHeight: 20,
                    }}
                  >
                    {uploaded ? (
                      <>
                        Ai prins semnal și clipul e sus.{" "}
                        <T v="bold" size={14}>
                          +{quest.points} puncte
                        </T>{" "}
                        sunt în profil, iar AI-ul îl verifică acum.
                      </>
                    ) : (
                      <>
                        N-ai semnal, nicio grijă. Clipul urcă singur când prinzi
                        net. Cele{" "}
                        <T v="bold" size={14}>
                          +{quest.points} puncte
                        </T>{" "}
                        te așteaptă în profil, la „Pe telefon”.
                      </>
                    )}
                  </T>
                  <View
                    style={{
                      marginTop: 16,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 8,
                      borderRadius: 999,
                      backgroundColor: "rgba(255,255,255,0.05)",
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                    }}
                  >
                    <Wifi size={12} color={C.muted} />
                    <T size={11} color={C.muted}>
                      Wi-Fi gratuit la standul Breeze
                    </T>
                  </View>
                  <View
                    style={{
                      marginTop: 32,
                      width: "100%",
                      maxWidth: 320,
                      gap: 8,
                    }}
                  >
                    <Btn title="Alt quest" onPress={() => leave("/quests")} />
                    <Btn
                      kind="quiet"
                      title="Ce așteaptă pe telefon"
                      textColor={C.text}
                      onPress={() => leave("/me")}
                    />
                  </View>
                </>
              )}
            </View>
          ) : (
            <View style={{ flex: 1 }}>
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  paddingHorizontal: 16,
                  paddingBottom: 12,
                  paddingTop: Math.max(insets.top, 16),
                }}
              >
                <Pressable
                  onPress={reset}
                  accessibilityLabel="Închide"
                  style={s.round}
                >
                  <X size={18} color={C.text} />
                </Pressable>
                <T
                  v="bold"
                  size={14}
                  numberOfLines={1}
                  style={{ flex: 1, textAlign: "center", marginHorizontal: 8 }}
                >
                  {quest.title}
                </T>
                <View style={{ width: 40 }} />
              </View>

              <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={{
                  paddingHorizontal: 16,
                  paddingBottom: 16,
                }}
                showsVerticalScrollIndicator={false}
              >
                <ClipBox clip={clip} />

                {phase === "error" ? (
                  <View
                    style={{
                      marginTop: 20,
                      borderRadius: 16,
                      backgroundColor: "rgba(255,69,58,0.1)",
                      padding: 16,
                    }}
                  >
                    <T size={14} color={C.bad}>
                      {error || "Ceva n-a mers."}
                    </T>
                  </View>
                ) : (
                  <>
                    {crew.length > 0 && (
                      <View style={{ marginTop: 20 }}>
                        <T
                          v="caps"
                          size={10}
                          color={C.muted}
                          style={{ marginBottom: 8 }}
                        >
                          Cine e în clip · primesc toți punctele
                        </T>
                        <View
                          style={{
                            flexDirection: "row",
                            flexWrap: "wrap",
                            gap: 8,
                          }}
                        >
                          <Chip
                            on
                            locked
                            color={me.color}
                            name={`${me.name} (tu)`}
                          />
                          {crew.map((m) => (
                            <Chip
                              key={m.id}
                              on={tagged.includes(m.id)}
                              color={m.color}
                              name={m.name}
                              onPress={() => toggle(m.id)}
                            />
                          ))}
                        </View>
                      </View>
                    )}
                    {quest.crew_min > 1 && (
                      <View
                        style={[
                          s.panel,
                          {
                            marginTop: 16,
                            flexDirection: "row",
                            alignItems: "center",
                            justifyContent: "space-between",
                            padding: 12,
                          },
                        ]}
                      >
                        <View>
                          <T v="semibold" size={14}>
                            Alți oameni în cadru
                          </T>
                          <T size={11} color={enough ? C.muted : C.wait}>
                            {inClip} din minim {quest.crew_min}{" "}
                            {enough ? "· perfect" : "· mai trebuie"}
                          </T>
                        </View>
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 12,
                          }}
                        >
                          <Pressable
                            onPress={() => setOthers((o) => Math.max(0, o - 1))}
                            style={s.step}
                            accessibilityLabel="Mai puțini"
                          >
                            <Minus size={16} color={C.text} />
                          </Pressable>
                          <T
                            v="bold"
                            size={14}
                            style={{ width: 20, textAlign: "center" }}
                          >
                            {others}
                          </T>
                          <Pressable
                            onPress={() => setOthers((o) => o + 1)}
                            style={s.step}
                            accessibilityLabel="Mai mulți"
                          >
                            <Plus size={16} color={C.text} />
                          </Pressable>
                        </View>
                      </View>
                    )}

                    <View style={[s.panel, { marginTop: 16, padding: 16 }]}>
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 8,
                        }}
                      >
                        <Sparkles size={15} color={C.brand} />
                        <T v="bold" size={14}>
                          Verificare rapidă AI
                        </T>
                      </View>
                      {!net.online ? (
                        <View
                          style={{
                            marginTop: 8,
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 8,
                          }}
                        >
                          <CloudOff size={13} color={C.muted} />
                          <T size={12} color={C.muted}>
                            Fără semnal: AI-ul îl verifică după ce urcă.
                          </T>
                        </View>
                      ) : check === "loading" || phase === "reading" ? (
                        <View style={{ marginTop: 12, gap: 8 }}>
                          {[0, 1, 2].map((i) => (
                            <Shimmer key={i} width={`${80 - i * 15}%`} />
                          ))}
                          <T size={11} color={C.muted}>
                            Se uită pe 3 cadre din clip…
                          </T>
                        </View>
                      ) : check ? (
                        <View style={{ marginTop: 12 }}>
                          <View style={{ gap: 6 }}>
                            {check.checks.map((c) => (
                              <View
                                key={c.label}
                                style={{
                                  flexDirection: "row",
                                  alignItems: "center",
                                  gap: 8,
                                }}
                              >
                                <View
                                  style={{
                                    width: 20,
                                    height: 20,
                                    borderRadius: 10,
                                    backgroundColor: c.ok ? C.brand : C.bad,
                                    alignItems: "center",
                                    justifyContent: "center",
                                  }}
                                >
                                  {c.ok ? (
                                    <Check
                                      size={12}
                                      strokeWidth={3}
                                      color="#000"
                                    />
                                  ) : (
                                    <X size={12} strokeWidth={3} color="#fff" />
                                  )}
                                </View>
                                <T
                                  size={13}
                                  color={c.ok ? C.text : C.bad}
                                  style={{ flex: 1 }}
                                >
                                  {c.label}
                                </T>
                              </View>
                            ))}
                          </View>
                          <T
                            size={13}
                            color={check.ok ? C.muted : C.text}
                            style={{ marginTop: 12, lineHeight: 18 }}
                          >
                            {check.tip}
                          </T>
                        </View>
                      ) : (
                        <T size={12} color={C.muted} style={{ marginTop: 8 }}>
                          AI-ul îl verifică în câteva secunde.
                        </T>
                      )}
                    </View>

                    <View
                      style={{ marginTop: 16, flexDirection: "row", gap: 8 }}
                    >
                      <ShieldCheck
                        size={14}
                        color={C.muted}
                        style={{ marginTop: 2 }}
                      />
                      <T
                        size={11}
                        color={C.muted}
                        style={{ flex: 1, lineHeight: 15 }}
                      >
                        Clipul apare în feed-ul Beach, Please! și poate fi
                        folosit de festival și parteneri. Îl ascunzi sau îl
                        ștergi oricând din profil.
                      </T>
                    </View>
                  </>
                )}
              </ScrollView>

              <View
                style={{
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderTopColor: C.line,
                  backgroundColor: "rgba(5,5,5,0.95)",
                  paddingHorizontal: 16,
                  paddingTop: 12,
                  paddingBottom: Math.max(insets.bottom, 16),
                }}
              >
                {phase === "sending" ? (
                  <View style={{ paddingVertical: 8 }}>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 8,
                        marginBottom: 8,
                      }}
                    >
                      <ActivityIndicator size="small" color={C.text} />
                      <T v="semibold" size={14}>
                        Urcăm clipul…
                      </T>
                    </View>
                    <View
                      style={{
                        height: 6,
                        borderRadius: 999,
                        backgroundColor: "rgba(255,255,255,0.1)",
                        overflow: "hidden",
                      }}
                    >
                      <View
                        style={{
                          height: "100%",
                          width: `${progress}%`,
                          backgroundColor: C.brand,
                        }}
                      />
                    </View>
                  </View>
                ) : phase === "error" ? (
                  <Btn
                    title="Încearcă din nou"
                    onPress={reset}
                    style={{ backgroundColor: "#fff", shadowOpacity: 0 }}
                  />
                ) : (
                  <View style={{ flexDirection: "row", gap: 8 }}>
                    <Btn
                      kind="quiet"
                      title="Refă"
                      textColor={C.text}
                      size={14}
                      icon={<RotateCcw size={16} color={C.text} />}
                      onPress={reset}
                      style={{ paddingHorizontal: 16 }}
                    />
                    <Btn
                      onPress={send}
                      disabled={!clip || !enough}
                      style={[
                        { flex: 1 },
                        check && check !== "loading" && !check.ok
                          ? { backgroundColor: "#fff", shadowOpacity: 0 }
                          : null,
                      ]}
                      icon={
                        !net.online ? (
                          <CloudOff size={17} color="#000" />
                        ) : undefined
                      }
                      title={
                        !net.online
                          ? "Salvează pe telefon"
                          : check && check !== "loading" && !check.ok
                            ? "Trimite oricum"
                            : `Trimite · +${quest.points}`
                      }
                    />
                  </View>
                )}
              </View>
            </View>
          )}
        </View>
      </Modal>
    </>
  );
}

// The phone camera, full screen. Tap to start, tap to stop.
function Recorder({
  mute,
  onClose,
  onRecorded,
  onError,
}: {
  mute: boolean;
  onClose: () => void;
  onRecorded: (uri: string, seconds: number) => void;
  onError: (message: string) => void;
}) {
  const insets = useSafeAreaInsets();
  const ref = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [facing, setFacing] = useState<CameraType>("back");
  const [recording, setRecording] = useState(false);
  const [secs, setSecs] = useState(0);
  const started = useRef(0);

  useEffect(() => {
    if (!recording) return;
    const id = setInterval(
      () => setSecs((Date.now() - started.current) / 1000),
      250,
    );
    return () => clearInterval(id);
  }, [recording]);

  const start = async () => {
    if (!ref.current || !ready || recording) return;
    started.current = Date.now();
    setSecs(0);
    setRecording(true);
    buzz();
    try {
      const res = await ref.current.recordAsync({ maxDuration: MAX_SECONDS });
      const seconds = (Date.now() - started.current) / 1000;
      setRecording(false);
      if (res?.uri) onRecorded(res.uri, Math.min(seconds, MAX_SECONDS));
    } catch (e) {
      setRecording(false);
      onError((e as Error).message || "Camera n-a putut filma.");
    }
  };

  const stop = () => ref.current?.stopRecording();
  const mm = Math.floor(secs / 60);
  const ss = String(Math.floor(secs % 60)).padStart(2, "0");

  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      <CameraView
        ref={ref}
        style={StyleSheet.absoluteFill}
        mode="video"
        facing={facing}
        mute={mute}
        videoQuality="1080p"
        onCameraReady={() => setReady(true)}
        onMountError={(e) => onError(e.message || "Camera nu pornește.")}
      />
      <View
        style={{
          position: "absolute",
          left: 16,
          right: 16,
          top: Math.max(insets.top, 16),
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Pressable
          onPress={onClose}
          disabled={recording}
          accessibilityLabel="Închide"
          style={[
            s.round,
            {
              backgroundColor: "rgba(0,0,0,0.45)",
              opacity: recording ? 0.4 : 1,
            },
          ]}
        >
          <X size={18} color="#fff" />
        </Pressable>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            borderRadius: 999,
            backgroundColor: "rgba(0,0,0,0.55)",
            paddingHorizontal: 12,
            paddingVertical: 6,
          }}
        >
          {recording && (
            <View
              style={{
                width: 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: C.bad,
              }}
            />
          )}
          <T v="bold" size={13} color="#fff">
            {mm}:{ss}
          </T>
          <T size={11} color="rgba(255,255,255,0.6)">
            / {MAX_SECONDS}s
          </T>
        </View>
        <Pressable
          onPress={() => setFacing((f) => (f === "back" ? "front" : "back"))}
          disabled={recording}
          accessibilityLabel="Întoarce camera"
          style={[
            s.round,
            {
              backgroundColor: "rgba(0,0,0,0.45)",
              opacity: recording ? 0.4 : 1,
            },
          ]}
        >
          <SwitchCamera size={18} color="#fff" />
        </Pressable>
      </View>
      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: Math.max(insets.bottom, 24) + 16,
          alignItems: "center",
          gap: 12,
        }}
      >
        <Pressable
          onPress={recording ? stop : start}
          disabled={!ready}
          accessibilityLabel={
            recording ? "Oprește filmarea" : "Pornește filmarea"
          }
          style={{
            width: 78,
            height: 78,
            borderRadius: 39,
            borderWidth: 4,
            borderColor: "#fff",
            alignItems: "center",
            justifyContent: "center",
            opacity: ready ? 1 : 0.5,
          }}
        >
          <View
            style={
              recording
                ? {
                    width: 28,
                    height: 28,
                    borderRadius: 6,
                    backgroundColor: C.bad,
                  }
                : {
                    width: 60,
                    height: 60,
                    borderRadius: 30,
                    backgroundColor: C.bad,
                  }
            }
          />
        </Pressable>
        <T v="semibold" size={12} color="rgba(255,255,255,0.8)">
          {!ready
            ? "Pornește camera…"
            : recording
              ? "Atinge ca să oprești"
              : "Atinge ca să filmezi"}
        </T>
      </View>
    </View>
  );
}

// The clip under review, playing muted on a loop.
function ClipBox({ clip }: { clip: Picked | null }) {
  const { height } = useWindowDimensions();
  const h = Math.min(height * 0.46, 420);
  return (
    <View
      style={{
        alignSelf: "center",
        height: h,
        aspectRatio: 9 / 16,
        borderRadius: 24,
        overflow: "hidden",
        backgroundColor: C.surface2,
      }}
    >
      {clip ? (
        <Preview key={clip.uri} uri={clip.uri} />
      ) : (
        <ActivityIndicator color={C.muted} style={{ flex: 1 }} />
      )}
      {clip && (
        <View
          style={{
            position: "absolute",
            left: 12,
            top: 12,
            borderRadius: 999,
            backgroundColor: "rgba(0,0,0,0.6)",
            paddingHorizontal: 10,
            paddingVertical: 4,
          }}
        >
          <T v="bold" size={11}>
            {Math.round(clip.duration)}s
            {clip.duration > 20 ? " · AI-ul ia cele mai bune 15s" : ""}
          </T>
        </View>
      )}
    </View>
  );
}

function Preview({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });
  return (
    <VideoView
      player={player}
      style={StyleSheet.absoluteFill}
      contentFit="cover"
      nativeControls={false}
    />
  );
}

// Springs its content in (the points, the saved-on-phone badge).
function Pop({
  children,
  from = "small",
}: {
  children: React.ReactNode;
  from?: "small" | "up";
}) {
  const t = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    Animated.spring(t, {
      toValue: 1,
      useNativeDriver: true,
      stiffness: 260,
      damping: 14,
      mass: 1,
    }).start();
  }, [t]);
  const style =
    from === "up"
      ? {
          opacity: t,
          transform: [
            {
              translateY: t.interpolate({
                inputRange: [0, 1],
                outputRange: [20, 0],
              }),
            },
          ],
        }
      : {
          opacity: t.interpolate({
            inputRange: [0, 0.4, 1],
            outputRange: [0, 1, 1],
          }),
          transform: [
            {
              scale: t.interpolate({
                inputRange: [0, 1],
                outputRange: [0.3, 1],
              }),
            },
            {
              rotate: t.interpolate({
                inputRange: [0, 1],
                outputRange: ["-12deg", "0deg"],
              }),
            },
          ],
        };
  return <Animated.View style={style}>{children}</Animated.View>;
}

// Bottom sheet over a dimmed screen (the web's Sheet).
export function Sheet({
  visible = true,
  onClose,
  children,
}: {
  visible?: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable
        onPress={onClose}
        style={{
          flex: 1,
          justifyContent: "flex-end",
          backgroundColor: "rgba(0,0,0,0.6)",
        }}
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={{
            borderTopLeftRadius: 32,
            borderTopRightRadius: 32,
            backgroundColor: C.surface,
            padding: 24,
            paddingBottom: Math.max(insets.bottom, 24),
          }}
        >
          <View
            style={{
              alignSelf: "center",
              marginTop: -8,
              marginBottom: 16,
              width: 40,
              height: 4,
              borderRadius: 2,
              backgroundColor: "rgba(255,255,255,0.2)",
            }}
          />
          {children}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function Li({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <View style={{ flexDirection: "row", gap: 12 }}>
      <View
        style={{
          marginTop: 2,
          width: 28,
          height: 28,
          borderRadius: 14,
          backgroundColor: "rgba(255,255,255,0.1)",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {icon}
      </View>
      <T
        size={14}
        color="rgba(255,255,255,0.9)"
        style={{ flex: 1, lineHeight: 20 }}
      >
        {children}
      </T>
    </View>
  );
}

function Chip({
  on,
  locked,
  color,
  name,
  onPress,
}: {
  on: boolean;
  locked?: boolean;
  color: string;
  name: string;
  onPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={locked}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        borderRadius: 999,
        paddingVertical: 6,
        paddingLeft: 6,
        paddingRight: 12,
        backgroundColor: on ? "#fff" : "rgba(255,255,255,0.05)",
      }}
    >
      <View
        style={{
          width: 24,
          height: 24,
          borderRadius: 12,
          backgroundColor: color,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <T v="heavy" size={11} color="#000">
          {name[0]}
        </T>
      </View>
      <T v="semibold" size={13} color={on ? "#000" : C.muted}>
        {name}
      </T>
      {on && !locked && <Check size={13} strokeWidth={3} color="#000" />}
    </Pressable>
  );
}

const s = StyleSheet.create({
  bar: {
    position: "absolute",
    left: 20,
    right: 20,
    borderRadius: 28,
    padding: 10,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: C.edge2,
    zIndex: 20,
  },
  round: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  panel: { borderRadius: 16, backgroundColor: C.surface2 },
  step: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
});
