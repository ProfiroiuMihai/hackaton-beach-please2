import { LayoutDashboard, Smartphone } from "lucide-react";
import Link from "next/link";
import { Ticker } from "@/components/ticker";

export default function Landing() {
  return (
    <main className="grain relative flex min-h-dvh flex-col overflow-hidden">
      <Ticker items={["Hackstage", "Brand Partnerships", "Festival Quests", "Beach, Please! 2027"]} />
      <video src="/media/bp/hero.mp4" poster="/media/bp/hero.jpg" autoPlay muted loop playsInline className="absolute inset-0 -z-10 h-full w-full object-cover opacity-50" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/40 via-black/30 to-black" />
      <div className="flex flex-1 flex-col items-center justify-center gap-8 px-6 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/media/bp/logo.webp" alt="Beach, Please!" className="w-56 sm:w-72" />
        <div>
          <div className="caps text-[11px] text-brand">Hackstage · Brand Partnerships</div>
          <h1 className="font-display mt-3 text-6xl sm:text-8xl">
            Festival <span className="text-brand">Quests</span>
          </h1>
          <p className="mx-auto mt-4 max-w-md text-white/75">Scrieți ce clipuri vreți. Publicul le filmează până seara.</p>
        </div>
        <div className="flex w-full max-w-md flex-col gap-3 sm:flex-row">
          <Link href="/app" className="glow font-heavy flex flex-1 items-center justify-center gap-3 rounded-2xl bg-brand px-6 py-4 text-sm tracking-[0.08em] text-black">
            <Smartphone size={18} /> Aplicația
          </Link>
          <Link href="/dashboard" className="btn-quiet font-heavy flex flex-1 items-center justify-center gap-3 rounded-2xl px-6 py-4 text-sm tracking-[0.08em] text-brand">
            <LayoutDashboard size={18} /> Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
