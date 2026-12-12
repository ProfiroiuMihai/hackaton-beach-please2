"use client";

import { Check, Loader2, Pencil, Plus, Share2, Sparkles, X } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, useTransition } from "react";
import { createCrewAction, crewNamesAction, joinCrewAction, leaveCrewAction, mergeCrewAction, renameCrewAction } from "@/app/actions";
import { buzz } from "@/components/burst";

const toTop = () => {
  document.getElementById("app-scroll")?.scrollTo({ top: 0, behavior: "smooth" });
  window.scrollTo({ top: 0, behavior: "smooth" });
};

const EMOJI = ["🔥", "🏕️", "🌊", "🌅", "🦈", "🍉", "🧨", "👽", "🦩", "🐙", "🍕", "⚡"];

// Make a crew in one tap (it gets a placeholder name you change afterwards), or join one with its code.
export function CrewSetup({ myName }: { myName: string }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const create = () =>
    start(async () => {
      setError("");
      try {
        await createCrewAction(`Gașca lui ${myName}`, "🔥");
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
      <button onClick={create} disabled={pending} className="card flex w-full items-center gap-4 rounded-[28px] p-5 text-left disabled:opacity-60">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/10">
          {pending ? <Loader2 size={24} className="animate-spin" /> : <Plus size={26} />}
        </span>
        <span className="flex-1">
          <span className="font-display block text-3xl leading-none">{pending ? "Facem gașca…" : "Fă o gașcă nouă"}</span>
          <span className="mt-1 block text-[13px] font-semibold text-muted">Numele îl alegi după</span>
        </span>
      </button>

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
      if (navigator.share) await navigator.share({ title: `Intră în ${name}`, text: `Hai în gașca ${name} pe Beach, Please! Dares`, url });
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

// The crew's name on its card: tap the pencil to change it (with AI ideas and an emoji).
export function CrewName({ name, emoji, sub }: { name: string; emoji: string; sub: string }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const [icon, setIcon] = useState(emoji);
  const [ideas, setIdeas] = useState<string[] | null>(null);
  const [loadingIdeas, setLoadingIdeas] = useState(false);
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

  const save = () =>
    start(async () => {
      setError("");
      try {
        await renameCrewAction(draft, icon);
        buzz(20);
        setEditing(false);
        router.refresh();
      } catch (e) {
        setError((e as Error).message);
      }
    });

  if (!editing)
    return (
      <div className="flex items-center gap-4">
        <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-black/30 text-4xl">{emoji}</span>
        <div className="min-w-0 flex-1">
          <div className="font-display text-4xl leading-none">{name}</div>
          <div className="mt-1.5 text-xs text-text/75">{sub}</div>
        </div>
        <button onClick={() => setEditing(true)} aria-label="Schimbă numele" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-black/30">
          <Pencil size={16} />
        </button>
      </div>
    );

  return (
    <div>
      <div className="flex items-center gap-2">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-black/30 text-2xl">{icon}</span>
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={28}
          autoFocus
          className="min-w-0 flex-1 rounded-2xl bg-black/30 px-4 py-3.5 text-base font-semibold outline-none ring-brand/60 focus:ring-2"
        />
      </div>
      <div className="no-scrollbar -mx-5 mt-3 flex gap-1.5 overflow-x-auto px-5">
        {EMOJI.map((e) => (
          <button key={e} onClick={() => setIcon(e)} className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-xl ${e === icon ? "bg-white/20 ring-1 ring-white/50" : "bg-black/25"}`}>
            {e}
          </button>
        ))}
      </div>
      <div className="mt-3">
        {ideas ? (
          <div className="flex flex-wrap gap-1.5">
            {ideas.map((i) => (
              <button key={i} onClick={() => setDraft(i)} className={`rounded-full px-3 py-1.5 text-[13px] font-semibold ${draft === i ? "bg-brand text-black" : "bg-black/30"}`}>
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
      <div className="mt-4 flex gap-2">
        <button onClick={() => { setEditing(false); setDraft(name); setIcon(emoji); }} className="btn-quiet grid h-12 w-12 place-items-center rounded-2xl" aria-label="Renunță">
          <X size={18} />
        </button>
        <button onClick={save} disabled={pending || !draft.trim()} className="glow flex flex-1 items-center justify-center gap-2 rounded-2xl bg-brand py-3 font-extrabold text-black disabled:opacity-40">
          {pending ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Salvează
        </button>
      </div>
      {error && <p className="mt-2 text-center text-sm text-bad">{error}</p>}
    </div>
  );
}
