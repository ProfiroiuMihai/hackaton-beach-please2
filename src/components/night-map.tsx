import { num } from "@/lib/triage";
import { VENUE, concertsSeen, fmtTime, type MapPoint, type Stop } from "@/lib/venue";

const KIND_COLOR: Record<string, string> = {
  stage: "#e24cf8",
  sponsor: "#00d4ff",
  food: "#ffc94d",
  beach: "#ffb27a",
  camp: "#7c8c7c",
  gate: "#ffffff",
  vip: "#ffd60a",
  landmark: "#9aa59a",
};

// The festival grounds with someone's walk drawn on top. Server-rendered SVG; the
// path draws itself once with CSS.
export function NightMap({ points, stops, className = "", animate = true }: { points: MapPoint[]; stops: Stop[]; className?: string; animate?: boolean }) {
  const { w, h } = VENUE.size;
  const d = points.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  const last = points[points.length - 1];
  return (
    <div className={`relative overflow-hidden rounded-3xl bg-[#060806] ${className}`}>
      <svg viewBox={`0 0 ${w} ${h}`} className="block h-full w-full" role="img" aria-label="Harta nopții">
        <defs>
          <linearGradient id="sea" x1="0" x2="1">
            <stop offset="0" stopColor="#0a1f2a" />
            <stop offset="1" stopColor="#06131b" />
          </linearGradient>
          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <pattern id="dots" width="12" height="12" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.8" fill="#ffffff10" />
          </pattern>
        </defs>
        <rect width={w} height={h} fill="url(#dots)" />
        {/* sand and sea, east side */}
        <path d={`M300 0 C 312 120, 296 260, 312 380 S 300 ${h}, 306 ${h} L ${w} ${h} L ${w} 0 Z`} fill="#16140d" />
        <path d={`M330 0 C 342 120, 326 260, 342 380 S 330 ${h}, 336 ${h} L ${w} ${h} L ${w} 0 Z`} fill="url(#sea)" />
        {[0, 1, 2].map((i) => (
          <path key={i} d={`M${338 + i * 7} 20 q 6 40 0 80 t 0 80 t 0 80 t 0 80 t 0 80 t 0 80`} fill="none" stroke="#1d4153" strokeWidth="1" />
        ))}
        {/* walkways */}
        <path d="M46 300 L112 330 L196 246 L150 130 L205 58 M196 246 L282 318 M150 130 L292 120 L318 34 M112 330 L96 462 M282 318 L292 120" fill="none" stroke="#ffffff12" strokeWidth="6" strokeLinecap="round" />
        {VENUE.zones.map((z) => (
          <g key={z.id}>
            <circle cx={z.x} cy={z.y} r={z.r} fill={`${KIND_COLOR[z.kind]}14`} stroke={`${KIND_COLOR[z.kind]}55`} strokeDasharray={z.kind === "stage" ? undefined : "3 4"} />
            <text x={z.x} y={z.y + z.r + 12} textAnchor="middle" fontSize="10" fontWeight="800" fill={`${KIND_COLOR[z.kind]}cc`} style={{ letterSpacing: "0.08em", textTransform: "uppercase" }}>
              {z.name}
            </text>
          </g>
        ))}
        {d && (
          <path
            d={d}
            pathLength={1}
            fill="none"
            stroke="#00ff00"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#glow)"
            className={animate ? "night-path" : undefined}
          />
        )}
        {stops.map((s, i) => (
          <g key={`${s.zone.id}-${i}`}>
            <circle cx={s.zone.x + (i % 2 ? 8 : -8)} cy={s.zone.y - 6} r="9" fill="#00ff00" />
            <text x={s.zone.x + (i % 2 ? 8 : -8)} y={s.zone.y - 2.5} textAnchor="middle" fontSize="10" fontWeight="900" fill="#000">
              {i + 1}
            </text>
          </g>
        ))}
        {last && (
          <g>
            <circle cx={last.x} cy={last.y} r="10" fill="#00ff0033" className="night-pulse" />
            <circle cx={last.x} cy={last.y} r="4.5" fill="#fff" />
          </g>
        )}
      </svg>
      <style>{`
        .night-path { stroke-dasharray: 1; stroke-dashoffset: 1; animation: night-draw 3.2s cubic-bezier(.4,0,.2,1) .2s forwards; }
        @keyframes night-draw { to { stroke-dashoffset: 0; } }
        .night-pulse { transform-box: fill-box; transform-origin: center; animation: night-pulse 1.6s ease-out infinite; }
        @keyframes night-pulse { from { transform: scale(.6); opacity: 1 } to { transform: scale(2.2); opacity: 0 } }
        @media (prefers-reduced-motion: reduce) { .night-path { animation: none; stroke-dashoffset: 0 } .night-pulse { animation: none } }
      `}</style>
    </div>
  );
}

export function StopList({ stops }: { stops: Stop[] }) {
  return (
    <ol className="relative space-y-3 pl-6 before:absolute before:bottom-2 before:left-[9px] before:top-2 before:w-px before:bg-white/15">
      {stops.map((s, i) => {
        const here = concertsSeen([s]);
        return (
          <li key={`${s.zone.id}-${i}`} className="relative">
            <span className="absolute -left-6 top-0.5 grid h-[18px] w-[18px] place-items-center rounded-full bg-brand text-[10px] font-black text-black">{i + 1}</span>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-xs text-muted">{fmtTime(s.from)}</span>
              <span className="text-sm font-semibold">{s.zone.name}</span>
              <span className="text-[11px] text-muted">{Math.round(s.minutes)} min</span>
            </div>
            {here.length > 0 && (
              <div className="mt-1 flex flex-wrap gap-1">
                {here.map((c) => (
                  <span key={c.artist} className="rounded-full bg-brand-2/20 px-2 py-0.5 text-[11px] font-bold text-brand-2">
                    🎤 {c.artist}
                  </span>
                ))}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

// Everyone's nights at once: each zone glows by how long people stayed there.
export function CrowdMap({ zones, className = "" }: { zones: { zone: { id: string; x: number; y: number; r: number; name: string }; visitors: number; minutes: number }[]; className?: string }) {
  const { w, h } = VENUE.size;
  const max = Math.max(1, ...zones.map((z) => z.minutes));
  return (
    <div className={`relative overflow-hidden rounded-3xl bg-[#060806] ${className}`}>
      <svg viewBox={`0 0 ${w} ${h}`} className="block h-full w-full" role="img" aria-label="Unde a stat lumea">
        <defs>
          <radialGradient id="heat">
            <stop offset="0" stopColor="#e24cf8" stopOpacity="0.95" />
            <stop offset="0.5" stopColor="#e24cf8" stopOpacity="0.35" />
            <stop offset="1" stopColor="#e24cf8" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path d={`M330 0 C 342 120, 326 260, 342 380 S 330 ${h}, 336 ${h} L ${w} ${h} L ${w} 0 Z`} fill="#06131b" />
        {VENUE.zones.map((z) => (
          <circle key={z.id} cx={z.x} cy={z.y} r={z.r} fill="none" stroke="#ffffff22" strokeDasharray="3 4" />
        ))}
        {zones.map((z) => {
          const k = z.minutes / max;
          return <circle key={z.zone.id} cx={z.zone.x} cy={z.zone.y} r={z.zone.r * (1 + k * 1.2)} fill="url(#heat)" opacity={0.35 + k * 0.65} />;
        })}
        {VENUE.zones.map((z) => {
          const c = zones.find((x) => x.zone.id === z.id);
          return (
            <g key={z.id + "t"}>
              <text x={z.x} y={z.y + 3} textAnchor="middle" fontSize="10" fontWeight="800" fill="#fff" style={{ letterSpacing: "0.06em", textTransform: "uppercase" }}>
                {z.name}
              </text>
              {c && (
                <text x={z.x} y={z.y + 16} textAnchor="middle" fontSize="10" fontWeight="700" fill="#ffffffaa">
                  {num(c.visitors)} oameni
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
