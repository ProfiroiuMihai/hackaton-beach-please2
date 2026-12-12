"use client";

import { ChevronDown, Crown, Gift, Sparkles, Ticket, Video } from "lucide-react";
import { useEffect, useState } from "react";
import { DEMO_NOTE, RAFFLE, CREW_PRIZE } from "@/lib/sponsors";

const KEY = "fq_how_seen";

// "Why am I doing this?" in one glance: quest -> clip -> AI check -> real prize.
export function HowItWorks({ guest, examples }: { guest: boolean; examples: string[] }) {
  const [open, setOpen] = useState(true);
  useEffect(() => {
    if (!guest && localStorage.getItem(KEY)) {
      const t = setTimeout(() => setOpen(false), 0);
      return () => clearTimeout(t);
    }
  }, [guest]);
  const close = () => {
    localStorage.setItem(KEY, "1");
    setOpen(false);
  };

  if (!open)
    return (
      <button onClick={() => setOpen(true)} className="flex w-full items-center justify-between rounded-2xl bg-white/[0.04] px-4 py-3 text-left text-[13px]">
        <span>
          <b>De ce faci quest-uri?</b> <span className="text-muted">Premii reale de la sponsori</span>
        </span>
        <ChevronDown size={16} className="text-muted" />
      </button>
    );

  const steps = [
    { icon: Gift, a: "Alegi o misiune cu premiu", b: `Fiecare îți spune ce primești: ${examples.slice(0, 3).join(", ")}.` },
    { icon: Video, a: "Filmezi 10-15 secunde", b: "Cu camera ta sau din galerie. Merge și fără semnal, urcă singur mai târziu." },
    { icon: Sparkles, a: "AI-ul verifică, tu iei premiul", b: "Primești punctele și un cod în profil. Îl arăți la standul sponsorului." },
  ];
  return (
    <div className="card overflow-hidden rounded-3xl">
      <div className="bg-gradient-to-br from-brand/20 to-brand-2/10 p-5">
        <div className="caps text-[10px] text-brand">Cum câștigi</div>
        <div className="font-display mt-1 text-[32px] leading-[0.95]">Clipuri scurte, premii reale</div>
        <p className="mt-2 text-[13px] text-white/80">
          Punctele nu se consumă. Fiecare prag deblochează un premiu de la sponsorii festivalului, iar punctele rămân pentru clasament.
        </p>
      </div>
      <ol className="space-y-3 p-5 pb-3">
        {steps.map(({ icon: Icon, a, b }, i) => (
          <li key={a} className="flex gap-3">
            <span className="font-display grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand text-lg text-black">{i + 1}</span>
            <span className="text-[13px] leading-snug">
              <b className="flex items-center gap-1.5 text-[14px]">
                {a} <Icon size={14} className="text-brand" />
              </b>
              <span className="text-muted">{b}</span>
            </span>
          </li>
        ))}
      </ol>
      <div className="grid grid-cols-2 gap-2 px-5 pb-4 text-[12px]">
        <div className="rounded-2xl bg-white/[0.05] p-3">
          <Ticket size={15} style={{ color: RAFFLE.color }} />
          <div className="mt-1 font-bold">Tombola de la {RAFFLE.at}</div>
          <div className="text-muted">Fiecare clip aprobat = un bilet. Se trage un {RAFFLE.prize}.</div>
        </div>
        <div className="rounded-2xl bg-white/[0.05] p-3">
          <Crown size={15} className="text-[#ffc94d]" />
          <div className="mt-1 font-bold">Gașca nr. 1</div>
          <div className="text-muted">La {CREW_PRIZE.at}, locul 1 în clasament primește {CREW_PRIZE.prize}.</div>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-white/5 px-5 py-3">
        <p className="text-[10px] leading-snug text-muted">{DEMO_NOTE}</p>
        {!guest && (
          <button onClick={close} className="shrink-0 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-bold">
            Am înțeles
          </button>
        )}
      </div>
    </div>
  );
}
