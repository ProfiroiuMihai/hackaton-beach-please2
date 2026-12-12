"use client";

import { AnimatePresence } from "motion/react";
import { CloudOff, Eye, EyeOff, Loader2, MapPin, Newspaper, RefreshCw, Trash2, UserRound, Wifi } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteClipAction, demoNightAction, setClipVisibilityAction, setTrackingAction, updateProfileAction } from "@/app/actions";
import { Sheet } from "@/components/capture";
import { useNet } from "@/components/offline-provider";
import type { RelStatus } from "@/lib/types";
import { STATUS_LABEL } from "@/lib/ui";

export function StatusPicker({ value }: { value: RelStatus | null }) {
  const router = useRouter();
  const [v, setV] = useState(value);
  const [, start] = useTransition();
  const set = (s: RelStatus | null) => {
    setV(s);
    start(async () => {
      await updateProfileAction({ status: s });
      router.refresh();
    });
  };
  const opts: (RelStatus | null)[] = ["single", "taken", "complicated", null];
  return (
    <div className="flex flex-wrap gap-1.5">
      {opts.map((o) => (
        <button
          key={o ?? "none"}
          onClick={() => set(o)}
          className={`rounded-full px-3 py-1.5 text-[12px] font-bold transition ${v === o ? "bg-white text-black" : "bg-white/[0.07] text-white/75"}`}
        >
          {o ? `${STATUS_LABEL[o].emoji} ${STATUS_LABEL[o].text}` : "Nu arăt"}
        </button>
      ))}
    </div>
  );
}

// Picks from a fixed list (artists, sets). Shows the choice as chips, edits in a sheet.
export function ChipsEditor({ field, value, options, empty, sub, title }: { field: "fav_artists" | "going"; value: string[]; options: { id: string; sub?: string }[]; empty: string; sub?: boolean; title: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(value);
  const [pending, start] = useTransition();
  const save = () =>
    start(async () => {
      await updateProfileAction({ [field]: sel });
      setOpen(false);
      router.refresh();
    });
  return (
    <>
      <button onClick={() => setOpen(true)} className="flex w-full flex-wrap gap-1.5 text-left">
        {value.length ? (
          value.map((a) => (
            <span key={a} className="rounded-full bg-white/[0.08] px-3 py-1.5 text-[13px] font-semibold">
              {a}
            </span>
          ))
        ) : (
          <span className="text-[13px] text-muted">{empty}</span>
        )}
        <span className="rounded-full px-2 py-1.5 text-[13px] font-bold text-brand">Editează</span>
      </button>
      <AnimatePresence>
        {open && (
          <Sheet onClose={() => setOpen(false)}>
            <h3 className="font-display mb-3 text-3xl">{title}</h3>
            <div className="max-h-[52dvh] space-y-1.5 overflow-y-auto">
              {options.map((o) => {
                const on = sel.includes(o.id);
                return (
                  <button
                    key={o.id}
                    onClick={() => setSel((s) => (on ? s.filter((x) => x !== o.id) : [...s, o.id]))}
                    className={`flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left ${on ? "bg-white text-black" : "bg-white/[0.05]"}`}
                  >
                    <span className="font-semibold">{o.id}</span>
                    {sub && o.sub && <span className={`text-xs ${on ? "text-black/60" : "text-muted"}`}>{o.sub}</span>}
                  </button>
                );
              })}
            </div>
            <button onClick={save} disabled={pending} className="glow mt-4 w-full rounded-2xl bg-brand py-4 font-extrabold text-black">
              {pending ? "Salvăm…" : "Salvează"}
            </button>
          </Sheet>
        )}
      </AnimatePresence>
    </>
  );
}

export function ClipControls({ id, inFeed, onProfile }: { id: string; inFeed: boolean; onProfile: boolean }) {
  const router = useRouter();
  const [feed, setFeed] = useState(inFeed);
  const [prof, setProf] = useState(onProfile);
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();
  const toggle = (k: "in_feed" | "on_profile", v: boolean) => {
    if (k === "in_feed") setFeed(v);
    else setProf(v);
    start(async () => {
      await setClipVisibilityAction(id, { [k]: v });
      router.refresh();
    });
  };
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5">
      <Toggle on={feed} onClick={() => toggle("in_feed", !feed)} icon={<Newspaper size={12} />} label="În feed" />
      <Toggle on={prof} onClick={() => toggle("on_profile", !prof)} icon={<UserRound size={12} />} label="Pe profil" />
      <button
        disabled={pending}
        onClick={() => {
          if (!confirm) return setConfirm(true);
          start(async () => {
            await deleteClipAction(id);
            router.refresh();
          });
        }}
        className={`ml-auto flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${confirm ? "bg-bad text-white" : "text-muted"}`}
      >
        <Trash2 size={12} /> {confirm ? "Sigur? Dispare de peste tot" : "Șterge"}
      </button>
    </div>
  );
}

function Toggle({ on, onClick, icon, label }: { on: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button onClick={onClick} className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${on ? "bg-brand/15 text-brand" : "bg-white/[0.06] text-muted line-through"}`}>
      {on ? icon : <EyeOff size={12} />} {label}
    </button>
  );
}

// What waits on the phone, and the "no signal" switch for the demo.
export function PhoneQueue() {
  const net = useNet();
  return (
    <div id="pe-telefon" className="card scroll-mt-24 rounded-3xl p-4">
      <div className="flex items-center gap-2">
        {net.online ? <Wifi size={16} className="text-brand" /> : <CloudOff size={16} className="text-wait" />}
        <div className="flex-1 text-sm font-bold">{net.online ? "Ai semnal" : "Fără semnal"}</div>
        <button
          onClick={() => net.setSimulated(!net.simulated)}
          className={`relative h-7 w-12 rounded-full transition ${net.simulated ? "bg-wait" : "bg-white/15"}`}
          aria-label="Simulează fără semnal"
        >
          <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${net.simulated ? "left-6" : "left-1"}`} />
        </button>
      </div>
      <p className="mt-1 text-[11px] text-muted">Comutatorul simulează lipsa de semnal de pe plajă, pentru demo.</p>
      {net.queue.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {net.queue.map((q) => (
            <li key={q.id} className="flex items-center gap-3 rounded-2xl bg-white/[0.04] p-2">
              {q.poster ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={q.poster} alt="" className="h-14 w-10 rounded-lg object-cover" />
              ) : (
                <span className="grid h-14 w-10 place-items-center rounded-lg bg-white/5">{q.questEmoji}</span>
              )}
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold">
                  {q.questEmoji} {q.questTitle}
                </div>
                <div className="text-[11px] text-wait">Pe telefon · +{q.points} în așteptare</div>
              </div>
              {net.syncing ? <Loader2 size={16} className="animate-spin text-brand" /> : <CloudOff size={16} className="text-wait" />}
            </li>
          ))}
          {net.online && (
            <button onClick={net.flush} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white py-3 text-sm font-bold text-black">
              <RefreshCw size={14} /> Urcă acum
            </button>
          )}
        </ul>
      ) : (
        <p className="mt-3 text-[13px] text-muted">Nimic nu așteaptă. Tot ce filmezi fără semnal apare aici și urcă singur.</p>
      )}
    </div>
  );
}

export function TrackingCard({ tracking, hasTrail }: { tracking: boolean; hasTrail: boolean }) {
  const router = useRouter();
  const [ask, setAsk] = useState(false);
  const [pending, start] = useTransition();
  const [err, setErr] = useState("");

  const enable = () => {
    setErr("");
    const done = () =>
      start(async () => {
        await setTrackingAction(true);
        setAsk(false);
        router.refresh();
      });
    if (!("geolocation" in navigator)) return done();
    navigator.geolocation.getCurrentPosition(done, () => setErr("Telefonul n-a dat acces la locație. Îl poți porni din setări."), { enableHighAccuracy: true, timeout: 10000 });
  };

  const demo = () =>
    start(async () => {
      await demoNightAction();
      router.refresh();
    });

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {!tracking ? (
          <button onClick={() => setAsk(true)} className="glow flex items-center gap-2 rounded-2xl bg-brand px-4 py-3 text-sm font-extrabold text-black">
            <MapPin size={16} /> Pornește harta nopții
          </button>
        ) : (
          <span className="flex items-center gap-2 rounded-2xl bg-brand/15 px-3 py-2 text-xs font-bold text-brand">
            <Eye size={14} /> Harta se desenează cât ai aplicația deschisă
          </span>
        )}
        <button onClick={demo} disabled={pending} className="btn-quiet rounded-2xl px-4 py-3 text-xs font-bold">
          {pending ? "…" : hasTrail ? "Altă noapte (demo)" : "Simulează noaptea (demo)"}
        </button>
      </div>
      <AnimatePresence>
        {ask && (
          <Sheet onClose={() => setAsk(false)}>
            <div className="grid h-14 w-14 place-items-center rounded-2xl bg-brand text-black">
              <MapPin size={26} />
            </div>
            <h3 className="font-display mt-4 text-3xl">Harta nopții tale</h3>
            <p className="mt-3 text-sm text-text/85">
              Cât ai aplicația deschisă, desenăm pe unde ai fost: scene, standuri, plajă. Din ea iese aftermovie-ul tău, cu concertele la care ai fost.
            </p>
            <p className="mt-2 text-xs text-muted">Doar tu și prietenii tăi o vedeți. O oprești oricând.</p>
            {err && <p className="mt-3 text-sm text-bad">{err}</p>}
            <button onClick={enable} disabled={pending} className="glow mt-5 w-full rounded-2xl bg-brand py-4 font-extrabold text-black">
              {pending ? "Pornim…" : "Permite locația"}
            </button>
          </Sheet>
        )}
      </AnimatePresence>
    </>
  );
}

export function StopTracking() {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() =>
        start(async () => {
          await setTrackingAction(false);
          router.refresh();
        })
      }
      className="text-xs font-semibold text-muted underline underline-offset-4"
    >
      Oprește harta
    </button>
  );
}

// From the night map to the profile: "you were at these sets, keep them as favourites?"
export function KeepSeenArtists({ seen, fav }: { seen: string[]; fav: string[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const missing = seen.filter((a) => !fav.includes(a));
  if (!missing.length) return null;
  return (
    <button
      disabled={pending}
      onClick={() =>
        start(async () => {
          await updateProfileAction({ fav_artists: [...fav, ...missing] });
          router.refresh();
        })
      }
      className="mt-2 text-[12px] font-bold text-brand-2"
    >
      {pending ? "Le adăugăm…" : `+ Pune-i pe toți ${missing.length} la artiști preferați`}
    </button>
  );
}
