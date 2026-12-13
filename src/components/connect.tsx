"use client";

import { motion } from "motion/react";
import { QrCode, Share2, Smartphone } from "lucide-react";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { demoTapAction, tapAction, tapStatusAction, type FriendCard } from "@/app/actions";
import { buzz } from "@/components/burst";
import { Matched } from "@/components/matched";

type Me = { name: string; color: string; code: string };
type Phase = "idle" | "holding" | "searching" | "matched" | "missed";

const HOLD_MS = 900;

// Tap phones: both people hold the button at the same moment; the server pairs the two presses.
export function Connect({ me, myCrew }: { me: Me; myCrew: { id: string; name: string } | null }) {
  const router = useRouter();
  const [tab, setTab] = useState<"tap" | "code">("tap");
  const [phase, setPhase] = useState<Phase>("idle");
  const [friend, setFriend] = useState<FriendCard | null>(null);
  const timer = useRef<number | null>(null);
  const origin = useSyncExternalStore(
    () => () => {},
    () => location.origin,
    () => "",
  );

  useEffect(() => () => void (timer.current && window.clearTimeout(timer.current)), []);

  const found = (f: FriendCard) => {
    setFriend(f);
    setPhase("matched");
    buzz([40, 60, 40]);
  };

  const go = async () => {
    setPhase("searching");
    buzz(25);
    try {
      const r = await tapAction();
      if (r.friend) return found(r.friend);
      const until = Date.now() + 7000;
      while (Date.now() < until) {
        await new Promise((res) => setTimeout(res, 600));
        const f = await tapStatusAction(r.tapId);
        if (f) return found(f);
      }
      setPhase("missed");
    } catch {
      setPhase("missed");
    }
  };

  const down = () => {
    if (phase === "searching") return;
    setPhase("holding");
    buzz(8);
    timer.current = window.setTimeout(go, HOLD_MS);
  };
  const up = () => {
    if (phase === "holding") {
      if (timer.current) window.clearTimeout(timer.current);
      setPhase("idle");
    }
  };

  const demo = async () => {
    setPhase("searching");
    await new Promise((r) => setTimeout(r, 1200));
    found(await demoTapAction());
  };

  if (phase === "matched" && friend)
    return (
      <div className="px-6 pt-10">
        <Matched me={me} friend={friend} myCrew={myCrew} onAgain={() => setPhase("idle")} />
      </div>
    );

  return (
    <div className="flex min-h-[calc(100dvh-8rem)] flex-col px-5 pt-4 framed:min-h-[740px]">
      <div className="mx-auto flex gap-1 rounded-full bg-white/[0.06] p-1">
        <button onClick={() => setTab("tap")} className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-bold ${tab === "tap" ? "bg-white text-black" : "text-white/70"}`}>
          <Smartphone size={14} /> Apropie telefoanele
        </button>
        <button onClick={() => setTab("code")} className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-bold ${tab === "code" ? "bg-white text-black" : "text-white/70"}`}>
          <QrCode size={14} /> Codul meu
        </button>
      </div>

      {tab === "tap" ? (
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <div className="relative grid h-72 w-72 place-items-center">
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className="absolute inset-0 rounded-full border border-brand/40"
                animate={phase === "searching" ? { scale: [0.5, 1.15], opacity: [0.8, 0] } : { scale: 0.55 + i * 0.2, opacity: 0.25 }}
                transition={phase === "searching" ? { duration: 1.6, repeat: Infinity, delay: i * 0.5, ease: "easeOut" } : { duration: 0.4 }}
              />
            ))}
            <button
              onPointerDown={down}
              onPointerUp={up}
              onPointerLeave={up}
              onContextMenu={(e) => e.preventDefault()}
              className="relative grid h-40 w-40 touch-none select-none place-items-center rounded-full bg-brand text-black shadow-[0_0_60px_-10px_#0f0]"
              aria-label="Ține apăsat ca să vă împrieteniți"
            >
              <svg className="absolute inset-0 -rotate-90" viewBox="0 0 160 160">
                <motion.circle
                  cx="80"
                  cy="80"
                  r="76"
                  fill="none"
                  stroke="#000"
                  strokeWidth="5"
                  strokeLinecap="round"
                  initial={false}
                  animate={{ pathLength: phase === "holding" ? 1 : phase === "searching" ? 1 : 0 }}
                  transition={{ duration: phase === "holding" ? HOLD_MS / 1000 : 0.2, ease: "linear" }}
                  style={{ opacity: phase === "holding" || phase === "searching" ? 0.35 : 0 }}
                />
              </svg>
              <span className="flex flex-col items-center">
                <span className="text-5xl">🤝</span>
                <span className="mt-1 text-xs font-extrabold uppercase tracking-wider">{phase === "searching" ? "Căutăm…" : "Ține apăsat"}</span>
              </span>
            </button>
          </div>
          <div className="font-display mt-6 text-4xl leading-none">{phase === "missed" ? "Nu v-am prins" : "Apropiați telefoanele"}</div>
          <p className="mt-3 max-w-xs text-sm text-muted">
            {phase === "missed"
              ? "Țineți apăsat amândoi în aceeași secundă. Sau arată-i codul tău."
              : phase === "searching"
                ? "Prietenul ține apăsat acum pe telefonul lui…"
                : "Amândoi deschideți ecranul ăsta și țineți apăsat în același timp. Gata, sunteți prieteni."}
          </p>
          <button onClick={demo} className="mt-8 text-xs text-muted underline underline-offset-4">
            Ai un singur telefon? Simulează al doilea (demo)
          </button>
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <div className="rounded-[28px] bg-white p-5">
            {origin && <QRCodeSVG value={`${origin}/app/friend/${me.code}`} size={210} level="M" />}
          </div>
          <div className="font-display mt-5 text-5xl tracking-[0.2em]">{me.code}</div>
          <p className="mt-3 max-w-xs text-sm text-muted">Prietenul îndreaptă camera telefonului spre cod. Se deschide aplicația și vă împrieteniți dintr-o atingere.</p>
          <button
            onClick={async () => {
              const url = `${origin}/app/friend/${me.code}`;
              try {
                if (navigator.share) await navigator.share({ title: `${me.name} pe Beach, Please!`, url });
                else await navigator.clipboard.writeText(url);
              } catch {}
            }}
            className="mt-4 flex items-center gap-1.5 text-[13px] font-bold text-brand"
          >
            <Share2 size={14} /> Trimite-i linkul
          </button>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const code = new FormData(e.currentTarget).get("code")?.toString().trim().toUpperCase();
              if (code) router.push(`/app/friend/${code}`);
            }}
            className="mt-6 flex w-full max-w-xs gap-2"
          >
            <input
              name="code"
              maxLength={6}
              autoCapitalize="characters"
              placeholder="Codul prietenului"
              className="min-w-0 flex-1 rounded-2xl bg-white/5 px-4 py-3 font-mono text-sm uppercase tracking-[0.15em] outline-none ring-brand/60 focus:ring-2"
            />
            <button className="btn-quiet rounded-2xl px-4 text-sm font-bold">Caută</button>
          </form>
        </div>
      )}
    </div>
  );
}
