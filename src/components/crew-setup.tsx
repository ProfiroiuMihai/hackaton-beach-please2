"use client";

import { Loader2, Share2, Sparkles } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, useTransition } from "react";
import { createCrewAction, crewNamesAction, joinCrewAction, leaveCrewAction, mergeCrewAction } from "@/app/actions";
import { buzz } from "@/components/burst";

const toTop = () => {
  document.getElementById("app-scroll")?.scrollTo({ top: 0, behavior: "smooth" });
  window.scrollTo({ top: 0, behavior: "smooth" });
};

const EMOJI = ["🔥", "🏕️", "🌊", "🌅", "🦈", "🍉", "🧨", "👽", "🦩", "🐙", "🍕", "⚡"];

// Make a crew (with AI name ideas) or join one with its code.
export function CrewSetup() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("🔥");
  const [ideas, setIdeas] = useState<string[] | null>(null);
  const [loadingIdeas, setLoadingIdeas] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const askIdeas = async () => {
    setLoadingIdeas(true);
    try {
      setIdeas(await crewNamesAction());
    } finally {
      setLoadingIdeas(false);
    }
  };

  const create = () =>
    start(async () => {
      setError("");
      try {
        await createCrewAction(name, emoji);
        buzz([30, 40, 30]);
        router.refresh();
        toTop();
      } catch (e) {
        setError((e as Error).message);
      }
    });

  const join = () =>
    start(async () => {
      setError("");
      try {
        await joinCrewAction(code);
        buzz([30, 40, 30]);
        router.refresh();
        toTop();
      } catch (e) {
        setError((e as Error).message);
      }
    });

  return (
    <div className="space-y-4">
      <div className="card rounded-3xl p-4">
        <div className="caps text-[10px] text-muted">Numele gaștii</div>
        <div className="mt-2 flex items-center gap-2">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/5 text-2xl">{emoji}</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={28}
            placeholder="ex. Cortul 7"
            className="min-w-0 flex-1 rounded-2xl bg-white/5 px-4 py-3.5 text-base font-semibold outline-none ring-brand/60 focus:ring-2"
          />
        </div>
        <div className="no-scrollbar -mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4">
          {EMOJI.map((e) => (
            <button key={e} onClick={() => setEmoji(e)} className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-xl ${e === emoji ? "bg-white/20 ring-1 ring-white/50" : "bg-white/5"}`}>
              {e}
            </button>
          ))}
        </div>
        <div className="mt-3">
          {ideas ? (
            <div className="flex flex-wrap gap-1.5">
              {ideas.map((i) => (
                <button key={i} onClick={() => setName(i)} className={`rounded-full px-3 py-1.5 text-[13px] font-semibold ${name === i ? "bg-brand text-black" : "bg-white/[0.07]"}`}>
                  {i}
                </button>
              ))}
              <button onClick={askIdeas} className="rounded-full px-3 py-1.5 text-[13px] text-muted">
                altele ↻
              </button>
            </div>
          ) : (
            <button onClick={askIdeas} disabled={loadingIdeas} className="flex items-center gap-1.5 text-[13px] font-bold text-brand">
              {loadingIdeas ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
              {loadingIdeas ? "AI-ul se gândește…" : "N-ai idei? Îți dă AI-ul 5 nume"}
            </button>
          )}
        </div>
        <button onClick={create} disabled={pending || !name.trim()} className="glow mt-4 w-full rounded-2xl bg-brand py-4 font-extrabold text-black disabled:opacity-40 disabled:shadow-none">
          {pending ? "Facem gașca…" : "Fă gașca"}
        </button>
      </div>

      <div className="card rounded-3xl p-4">
        <div className="caps text-[10px] text-muted">Ai primit un cod de gașcă?</div>
        <div className="mt-2 flex gap-2">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            maxLength={6}
            placeholder="ABC123"
            autoCapitalize="characters"
            className="min-w-0 flex-1 rounded-2xl bg-white/5 px-4 py-3 font-mono text-base tracking-[0.2em] outline-none ring-brand/60 focus:ring-2"
          />
          <button onClick={join} disabled={pending || code.length < 4} className="btn-quiet rounded-2xl px-5 font-bold disabled:opacity-40">
            Intru
          </button>
        </div>
      </div>
      {error && <p className="text-center text-sm text-bad">{error}</p>}
    </div>
  );
}

export function CrewInvite({ code, name }: { code: string; name: string }) {
  const origin = useSyncExternalStore(
    () => () => {},
    () => location.origin,
    () => "",
  );
  const url = `${origin}/app/quests/crew/join/${code}`;
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: `Intră în ${name}`, text: `Hai în gașca ${name} pe Beach, Please! Quests`, url });
      else await navigator.clipboard.writeText(url);
    } catch {}
  };
  return (
    <div className="card flex items-center gap-4 rounded-3xl p-4">
      <div className="shrink-0 rounded-2xl bg-white p-2">{origin && <QRCodeSVG value={url} size={84} level="M" />}</div>
      <div className="min-w-0 flex-1">
        <div className="caps text-[10px] text-muted">Cod de gașcă</div>
        <div className="font-display text-3xl tracking-[0.15em]">{code}</div>
        <button onClick={share} className="mt-2 flex items-center gap-1.5 text-[13px] font-bold text-brand">
          <Share2 size={14} /> Trimite invitația
        </button>
      </div>
    </div>
  );
}

export function LeaveCrew() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [sure, setSure] = useState(false);
  return (
    <button
      disabled={pending}
      onClick={() => {
        if (!sure) return setSure(true);
        start(async () => {
          await leaveCrewAction();
          router.refresh();
        });
      }}
      className="w-full py-3 text-center text-xs font-semibold text-muted"
    >
      {sure ? "Sigur? Apasă încă o dată ca să ieși din gașcă" : "Ieși din gașcă"}
    </button>
  );
}

export function AddToCrew({ friendId }: { friendId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() =>
        start(async () => {
          await mergeCrewAction(friendId);
          router.refresh();
        })
      }
      className="rounded-full bg-brand px-3 py-1.5 text-[11px] font-extrabold text-black disabled:opacity-50"
    >
      {pending ? "…" : "În gașcă"}
    </button>
  );
}
