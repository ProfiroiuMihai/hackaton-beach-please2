"use client";

import { AnimatePresence, motion } from "motion/react";
import { Camera, Check, CloudOff, ImagePlus, Loader2, Minus, Plus, RotateCcw, ShieldCheck, Sparkles, Users, Wifi, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { precheckAction, submitClip } from "@/app/actions";
import { Burst, buzz } from "@/components/burst";
import { useNet } from "@/components/offline-provider";
import type { Precheck } from "@/lib/types";
import { blobToDataUrl, framesFromFile, uploadClip } from "@/lib/upload";

type Member = { id: string; name: string; color: string };
type Quest = { id: string; title: string; emoji: string; points: number; crew_min: number; must_show: string | null; reward?: string | null; sponsor?: string };
type Picked = { file: Blob; url: string; frames: Blob[]; duration: number; ext: string };
type Phase = "idle" | "primer" | "reading" | "review" | "sending" | "done" | "queued" | "error";

const PRIMED = "fq_media_ok";

export function Capture({ quest, me, crew, ladder }: { quest: Quest; me: Member; crew: Member[]; ladder?: string }) {
  const router = useRouter();
  const net = useNet();
  const cameraInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);
  const pendingSource = useRef<"camera" | "gallery">("camera");
  const [phase, setPhase] = useState<Phase>("idle");
  const [clip, setClip] = useState<Picked | null>(null);
  const [tagged, setTagged] = useState<string[]>(() => (quest.crew_min > 1 ? crew.map((c) => c.id) : []));
  const [others, setOthers] = useState(0);
  const [check, setCheck] = useState<Precheck | "loading" | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [queuedId, setQueuedId] = useState<string | null>(null);
  const uploaded = phase === "queued" && queuedId !== null && net.online && !net.syncing && !net.queue.some((q) => q.id === queuedId);
  const [result, setResult] = useState<{ points: number; people: number; inFeed: boolean; missed: string | null } | null>(null);

  const inClip = 1 + tagged.length + others;
  const enough = inClip >= quest.crew_min;

  const open = (source: "camera" | "gallery") => {
    pendingSource.current = source;
    if (!localStorage.getItem(PRIMED)) return setPhase("primer");
    (source === "camera" ? cameraInput : galleryInput).current?.click();
  };

  const allow = () => {
    localStorage.setItem(PRIMED, "1");
    setPhase("idle");
    (pendingSource.current === "camera" ? cameraInput : galleryInput).current?.click();
  };

  const runCheck = async (frames: Blob[], people: number) => {
    if (!net.online) return setCheck(null);
    setCheck("loading");
    try {
      const data = await Promise.all(frames.slice(0, 3).map(blobToDataUrl));
      setCheck(await precheckAction(quest.id, data, people));
    } catch {
      setCheck(null);
    }
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setPhase("reading");
    const url = URL.createObjectURL(file);
    try {
      const { frames, duration } = await framesFromFile(url);
      const raw = file.name.split(".").pop()?.toLowerCase() ?? "mp4";
      const ext = raw === "mov" || file.type === "video/quicktime" ? "mov" : raw === "webm" ? "webm" : "mp4";
      setClip({ file, url, frames, duration, ext });
      setPhase("review");
      runCheck(frames, Math.max(inClip, quest.crew_min));
    } catch (e) {
      setError((e as Error).message);
      setPhase("error");
    }
  };

  const reset = () => {
    if (clip) URL.revokeObjectURL(clip.url);
    setClip(null);
    setCheck(null);
    setPhase("idle");
    if (cameraInput.current) cameraInput.current.value = "";
    if (galleryInput.current) galleryInput.current.value = "";
  };

  const send = async () => {
    if (!clip) return;
    buzz(12);
    const precheck = check && check !== "loading" ? check : null;
    if (!net.online) {
      sessionStorage.removeItem("fq_pick");
      const id = crypto.randomUUID();
      await net.enqueue({
        id,
        questId: quest.id,
        questTitle: quest.title,
        questEmoji: quest.emoji,
        points: quest.points,
        video: clip.file,
        ext: clip.ext,
        frames: clip.frames,
        duration: clip.duration,
        people: tagged,
        others,
        createdAt: Date.now(),
      });
      setQueuedId(id);
      setPhase("queued");
      buzz([20, 40, 20]);
      return;
    }
    setPhase("sending");
    try {
      const { videoPath, framePaths } = await uploadClip({ video: clip.file, ext: clip.ext, frames: clip.frames }, setProgress);
      const r = await submitClip({ questId: quest.id, videoPath, framePaths, duration: clip.duration, people: tagged, others, precheck });
      sessionStorage.removeItem("fq_pick"); // the next AI pick should skip this quest
      setProgress(100);
      setResult({ points: r.points, people: r.people, inFeed: Boolean(precheck?.ok), missed: precheck && !precheck.ok ? (precheck.checks.find((c) => !c.ok)?.label ?? null) : null });
      setPhase("done");
      buzz([30, 50, 30]);
      router.refresh();
    } catch (e) {
      setError((e as Error).message || "Upload eșuat");
      setPhase("error");
    }
  };

  const toggle = (id: string) => setTagged((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]));

  return (
    <>
      <input ref={cameraInput} type="file" accept="video/*" capture="environment" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
      <input ref={galleryInput} type="file" accept="video/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />

      {/* Sticky action bar, above the tab bar */}
      <div className="sticky bottom-24 z-20 mt-6 rounded-[28px] glass p-2.5">
        {quest.crew_min > 1 && (
          <div className="mb-2 flex items-center justify-center gap-1.5 px-2 text-center text-[11px] font-semibold text-muted">
            <Users size={12} className="shrink-0" />
            {crew.length + 1 >= quest.crew_min ? (
              <span>
                Dare de gașcă: minim {quest.crew_min} · voi sunteți {crew.length + 1} <span className="text-brand">✓</span>
              </span>
            ) : (
              <span>
                Minim {quest.crew_min} în clip · {crew.length ? `voi sunteți ${crew.length + 1}` : "ești singur"}, mai prindeți{" "}
                {quest.crew_min - crew.length - 1} în cadru{" "}
                <Link href="/app/quests/crew" className="text-brand">
                  sau chemați-i în gașcă
                </Link>
              </span>
            )}
          </div>
        )}
        <div className="flex gap-2">
          <button onClick={() => open("camera")} className="glow flex flex-1 items-center justify-center gap-2 rounded-[20px] bg-brand py-4 text-[15px] font-extrabold text-black active:scale-[0.98]">
            <Camera size={19} /> Filmează
          </button>
          <button onClick={() => open("gallery")} className="btn-quiet flex items-center justify-center gap-2 rounded-[20px] px-4 text-sm font-bold active:scale-[0.98]">
            <ImagePlus size={18} /> Din galerie
          </button>
        </div>
      </div>

      <AnimatePresence>
        {phase === "primer" && (
          <Sheet onClose={() => setPhase("idle")}>
            <div className="grid h-14 w-14 place-items-center rounded-2xl bg-brand text-black">
              <Camera size={26} />
            </div>
            <h3 className="font-display mt-4 text-3xl">Filmezi cu camera ta</h3>
            <ul className="mt-4 space-y-3 text-sm">
              <Li icon={<Camera size={16} />}>Se deschide camera telefonului, la calitate maximă. Nu filmezi într-un ecran mic.</Li>
              <Li icon={<ImagePlus size={16} />}>Sau alegi un clip din galerie. Vedem doar clipul ales, nimic altceva.</Li>
              <Li icon={<CloudOff size={16} />}>Fără semnal? Clipul stă pe telefon și urcă singur când prinzi net.</Li>
            </ul>
            <button onClick={allow} className="glow mt-6 w-full rounded-2xl bg-brand py-4 font-extrabold text-black">
              Permite accesul
            </button>
            <p className="mt-3 text-center text-[11px] text-muted">Telefonul te întreabă o singură dată.</p>
          </Sheet>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {(phase === "reading" || phase === "review" || phase === "sending" || phase === "error") && (
          <Screen>
            <div className="flex items-center justify-between px-4 pb-3 pt-[max(env(safe-area-inset-top),1rem)]">
              <button onClick={reset} aria-label="Închide" className="grid h-10 w-10 place-items-center rounded-full bg-white/10">
                <X size={18} />
              </button>
              <div className="text-sm font-bold">
                {quest.emoji} {quest.title}
              </div>
              <div className="w-10" />
            </div>

            <div className="no-scrollbar flex-1 overflow-y-auto px-4 pb-4">
              <div className="relative mx-auto aspect-[9/16] max-h-[46dvh] overflow-hidden rounded-3xl bg-surface-2 framed:max-h-[380px]">
                {clip ? (
                  <video src={clip.url} playsInline autoPlay loop muted className="h-full w-full object-cover" />
                ) : (
                  <div className="grid h-full place-items-center text-sm text-muted">
                    <Loader2 className="animate-spin" />
                  </div>
                )}
                {clip && (
                  <div className="absolute left-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-bold backdrop-blur">
                    {Math.round(clip.duration)}s{clip.duration > 20 ? " · AI-ul ia cele mai bune 15s" : ""}
                  </div>
                )}
              </div>

              {phase === "error" ? (
                <div className="mt-5 rounded-2xl bg-bad/10 p-4 text-sm text-bad">{error || "Ceva n-a mers."}</div>
              ) : (
                <>
                  {crew.length > 0 && (
                    <section className="mt-5">
                      <div className="caps mb-2 text-[10px] text-muted">Cine e în clip · primesc toți punctele</div>
                      <div className="flex flex-wrap gap-2">
                        <Chip on locked color={me.color} name={`${me.name} (tu)`} />
                        {crew.map((m) => (
                          <Chip key={m.id} on={tagged.includes(m.id)} color={m.color} name={m.name} onClick={() => toggle(m.id)} />
                        ))}
                      </div>
                    </section>
                  )}
                  {quest.crew_min > 1 && (
                    <section className="mt-4 flex items-center justify-between rounded-2xl bg-surface-2 p-3">
                      <div>
                        <div className="text-sm font-semibold">Alți oameni în cadru</div>
                        <div className={`text-[11px] ${enough ? "text-muted" : "text-wait"}`}>
                          {inClip} din minim {quest.crew_min} {enough ? "· perfect" : "· mai trebuie"}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <button onClick={() => setOthers((o) => Math.max(0, o - 1))} className="grid h-9 w-9 place-items-center rounded-full bg-white/10" aria-label="Mai puțini">
                          <Minus size={16} />
                        </button>
                        <span className="w-5 text-center font-bold">{others}</span>
                        <button onClick={() => setOthers((o) => o + 1)} className="grid h-9 w-9 place-items-center rounded-full bg-white/10" aria-label="Mai mulți">
                          <Plus size={16} />
                        </button>
                      </div>
                    </section>
                  )}

                  <section className="mt-4 rounded-2xl bg-surface-2 p-4">
                    <div className="flex items-center gap-2 text-sm font-bold">
                      <Sparkles size={15} className="text-brand" /> Verificare rapidă AI
                    </div>
                    {!net.online ? (
                      <p className="mt-2 flex items-center gap-2 text-xs text-muted">
                        <CloudOff size={13} /> Fără semnal: AI-ul îl verifică după ce urcă.
                      </p>
                    ) : check === "loading" || phase === "reading" ? (
                      <div className="mt-3 space-y-2">
                        {[0, 1, 2].map((i) => (
                          <div key={i} className="shimmer h-4 rounded-full bg-white/5" style={{ width: `${80 - i * 15}%` }} />
                        ))}
                        <p className="text-[11px] text-muted">Se uită pe 3 cadre din clip…</p>
                      </div>
                    ) : check ? (
                      <div className="mt-3">
                        <ul className="space-y-1.5">
                          {check.checks.map((c) => (
                            <li key={c.label} className={`flex items-center gap-2 text-[13px] ${c.ok ? "text-text" : "text-bad"}`}>
                              <span className={`grid h-5 w-5 place-items-center rounded-full ${c.ok ? "bg-brand text-black" : "bg-bad text-white"}`}>
                                {c.ok ? <Check size={12} strokeWidth={3} /> : <X size={12} strokeWidth={3} />}
                              </span>
                              {c.label}
                            </li>
                          ))}
                        </ul>
                        <p className={`mt-3 text-[13px] leading-snug ${check.ok ? "text-muted" : "text-text"}`}>{check.tip}</p>
                      </div>
                    ) : (
                      <p className="mt-2 text-xs text-muted">AI-ul îl verifică diseară.</p>
                    )}
                  </section>

                  <p className="mt-4 flex gap-2 text-[11px] leading-snug text-muted">
                    <ShieldCheck size={14} className="mt-0.5 shrink-0" />
                    Clipul apare în feed-ul Beach, Please! și poate fi folosit de festival și parteneri. Îl ascunzi sau îl ștergi oricând din profil.
                  </p>
                </>
              )}
            </div>

            <div className="border-t border-line bg-bg/95 px-4 pb-[max(env(safe-area-inset-bottom),1rem)] pt-3">
              {phase === "sending" ? (
                <div className="py-2">
                  <div className="mb-2 flex items-center justify-center gap-2 text-sm font-semibold">
                    <Loader2 size={16} className="animate-spin" /> Urcăm clipul…
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                    <motion.div className="h-full bg-brand" animate={{ width: `${progress}%` }} />
                  </div>
                </div>
              ) : phase === "error" ? (
                <button onClick={reset} className="w-full rounded-2xl bg-white py-4 font-bold text-black">
                  Încearcă din nou
                </button>
              ) : (
                <div className="flex gap-2">
                  <button onClick={reset} className="btn-quiet flex items-center gap-2 rounded-2xl px-4 py-4 text-sm font-bold">
                    <RotateCcw size={16} /> Refă
                  </button>
                  <button
                    onClick={send}
                    disabled={!clip || !enough}
                    className={`flex flex-1 items-center justify-center gap-2 rounded-2xl py-4 font-extrabold text-black disabled:opacity-40 ${
                      check && check !== "loading" && !check.ok ? "bg-white" : "glow bg-brand"
                    }`}
                  >
                    {!net.online ? (
                      <>
                        <CloudOff size={17} /> Salvează pe telefon
                      </>
                    ) : check && check !== "loading" && !check.ok ? (
                      <>Trimite oricum</>
                    ) : (
                      <>Trimite · +{quest.points}</>
                    )}
                  </button>
                </div>
              )}
            </div>
          </Screen>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {(phase === "done" || phase === "queued") && (
          <Screen>
            <div className="relative flex flex-1 flex-col items-center justify-center px-8 text-center">
              {phase === "done" ? (
                <>
                  <Burst emoji="✨" count={14} spread={150} />
                  <motion.div
                    initial={{ scale: 0.3, rotate: -12, opacity: 0 }}
                    animate={{ scale: 1, rotate: 0, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 260, damping: 14 }}
                    className="font-display text-[96px] leading-none text-brand"
                  >
                    +{result?.points ?? quest.points}
                  </motion.div>
                  <div className="mt-3 text-lg font-bold">
                    {result && result.people > 1 ? `puncte pentru fiecare din ${result.people}` : "puncte, în așteptare"}
                  </div>
                  {result && result.people > 1 && (
                    <div className="mt-3 flex -space-x-2">
                      {[me, ...crew.filter((c) => tagged.includes(c.id))].map((m) => (
                        <span key={m.id} className="grid h-9 w-9 place-items-center rounded-full text-sm font-black text-black ring-2 ring-black" style={{ background: m.color }}>
                          {m.name[0]}
                        </span>
                      ))}
                    </div>
                  )}
                  <p className="mt-3 max-w-xs text-sm text-muted">
                    {result?.inFeed
                      ? "AI-ul a zis da. Clipul e deja în feed. Seara se confirmă punctele."
                      : result?.missed
                        ? `AI-ul n-a văzut clar: ${result.missed.toLowerCase()}. Punctele rămân în așteptare până la verificarea de seară. Un clip refăcut are șanse mai mari.`
                        : "Le vezi deja în profil. Seara, AI-ul verifică clipul și punctele devin definitive."}
                  </p>
                  <div className="mt-5 w-full max-w-xs space-y-1.5 rounded-2xl bg-white/[0.05] p-3 text-left text-[12px]">
                    <div className="caps text-[9px] text-muted">Ce urmează</div>
                    {quest.reward && (
                      <div>
                        🎁 <b>{quest.reward}</b>
                        <span className="text-muted"> · codul apare în profil după verificare, îl arăți la standul {quest.sponsor}</span>
                      </div>
                    )}
                    {ladder && (
                      <div>
                        ⭐ <b>+{quest.points} pct</b> <span className="text-muted">· {ladder}</span>
                      </div>
                    )}
                    <div>🎟️ Un bilet la tombola de la 23:00</div>
                  </div>
                  <div className="mt-6 flex w-full max-w-xs flex-col gap-2">
                    {result?.inFeed && (
                      <Link href="/app/quests/feed?sort=new" className="glow rounded-2xl bg-brand py-4 font-extrabold text-black">
                        Vezi-l în feed
                      </Link>
                    )}
                    {result?.missed && (
                      <button onClick={reset} className="glow rounded-2xl bg-brand py-4 font-extrabold text-black">
                        Refă clipul
                      </button>
                    )}
                    <Link href="/app/quests" className="btn-quiet rounded-2xl py-4 font-bold">
                      Alt quest
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="grid h-24 w-24 place-items-center rounded-[32px] bg-[#2a2206] text-wait ring-1 ring-wait/30"
                  >
                    <CloudOff size={40} />
                  </motion.div>
                  <div className="font-display mt-6 text-4xl">{uploaded ? "A urcat singur ✓" : "Salvat pe telefon"}</div>
                  <p className="mt-3 max-w-xs text-sm text-muted">
                    {uploaded ? (
                      <>
                        Ai prins semnal și clipul e sus. <b className="text-text">+{quest.points} puncte</b> sunt în profil, iar AI-ul îl verifică acum.
                      </>
                    ) : (
                      <>
                        N-ai semnal, nicio grijă. Clipul urcă singur când prinzi net. Cele <b className="text-text">+{quest.points} puncte</b> te așteaptă în profil, la „Pe telefon”.
                      </>
                    )}
                  </p>
                  <div className="mt-4 flex items-center gap-2 rounded-full bg-white/5 px-3 py-1.5 text-[11px] text-muted">
                    <Wifi size={12} /> Wi-Fi gratuit la standul Orange
                  </div>
                  <div className="mt-8 flex w-full max-w-xs flex-col gap-2">
                    <Link href="/app/quests" className="glow rounded-2xl bg-brand py-4 font-extrabold text-black">
                      Alt quest
                    </Link>
                    <Link href="/app/me#pe-telefon" className="btn-quiet rounded-2xl py-4 font-bold">
                      Ce așteaptă pe telefon
                    </Link>
                    {quest.reward && <div className="mt-1 text-[11px] text-muted">🎁 {quest.reward} te așteaptă după ce urcă și trece de AI.</div>}
                  </div>
                </>
              )}
            </div>
          </Screen>
        )}
      </AnimatePresence>
    </>
  );
}

function Screen({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ y: "100%" }}
      animate={{ y: 0 }}
      exit={{ y: "100%" }}
      transition={{ type: "spring", stiffness: 320, damping: 34 }}
      className="absolute inset-0 z-50 flex flex-col bg-bg unframed:fixed"
    >
      {children}
    </motion.div>
  );
}

export function Sheet({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-50 flex items-end bg-black/60 unframed:fixed" onClick={onClose}>
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", stiffness: 340, damping: 34 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full rounded-t-[32px] bg-surface p-6 pb-[max(env(safe-area-inset-bottom),1.5rem)] shadow-[0_-20px_60px_rgb(0_0_0/0.6)]"
      >
        <div className="mx-auto -mt-2 mb-4 h-1 w-10 rounded-full bg-white/20" />
        {children}
      </motion.div>
    </motion.div>
  );
}

function Li({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/10 text-brand">{icon}</span>
      <span className="text-text/90">{children}</span>
    </li>
  );
}

function Chip({ on, locked, color, name, onClick }: { on: boolean; locked?: boolean; color: string; name: string; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={locked}
      className={`flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3 text-[13px] font-semibold transition ${on ? "bg-white text-black" : "bg-white/5 text-muted"}`}
    >
      <span className="grid h-6 w-6 place-items-center rounded-full text-[11px] font-black text-black" style={{ background: color }}>
        {name[0]}
      </span>
      {name}
      {on && !locked && <Check size={13} strokeWidth={3} />}
    </button>
  );
}
