import { MapPin } from "lucide-react";

// Styled after the app's purple "Bus station map": violet ground, green pins, heavy caps labels.
const zones = [
  { name: "Main Stage", x: 50, y: 24, main: true },
  { name: "Beach Stage", x: 24, y: 56 },
  { name: "Plaja de Nord", x: 72, y: 50 },
  { name: "Standul Coca-Cola", x: 48, y: 70, quest: true },
  { name: "Food court", x: 22, y: 84 },
  { name: "Fast Lane", x: 80, y: 88 },
];

export default function MapPage() {
  return (
    <div className="px-5 pt-8">
      <h1 className="font-display text-center text-[56px]">Festival map</h1>
      <div className="caps mt-1 text-center text-[10px] text-brand">Nibiru, Costinești</div>
      <div className="card relative mt-5 aspect-[3/4] overflow-hidden rounded-3xl bg-[#3a12ff]">
        <div className="absolute inset-0 bg-[radial-gradient(120%_80%_at_80%_0%,#6b3bff_0%,#3a12ff_45%,#2208b8_100%)]" />
        {/* Sea along the right edge */}
        <div className="absolute inset-y-0 right-0 w-[18%] bg-[#1a0790]" />
        <div className="absolute inset-y-0 right-[18%] w-1.5 bg-white/15" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/media/bp/logo.webp" alt="" className="absolute left-3 top-3 w-16 opacity-90" />
        {zones.map((z) => (
          <div key={z.name} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${z.x}%`, top: `${z.y}%` }}>
            <div className="flex items-center gap-1">
              <MapPin size={z.main ? 20 : 15} className="text-brand drop-shadow-[0_0_6px_#0f0]" fill={z.quest ? "#00ff00" : "none"} />
              <span className={`font-heavy whitespace-nowrap ${z.main ? "text-[15px]" : "text-[12px]"}`}>{z.name}</span>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted">Misiunile Quests apar pe hartă lângă zona în care se filmează. Pinul plin = misiune activă.</p>
    </div>
  );
}
