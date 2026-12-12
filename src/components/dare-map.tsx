"use client";

import { ChevronRight, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import venue from "@/lib/venue-zones.json";

// One live dare, already placed on the map by the server.
export type MapDare = {
  id: string;
  title: string;
  emoji: string;
  points: number;
  zone: string | null;
  prize: string | null;
  photo: string;
  tag: string | null;
  best: boolean;
  ended: boolean;
};

// Where you walked, already placed on the drawing (only the walk page passes one).
export type MapWalk = { points: [number, number][] };

type Zone = (typeof venue.zones)[number];
const W = venue.size.w;
const H = venue.size.h;

// Same numbers on the server and in the browser, so the drawing never jumps on load.
// Every computed coordinate is rounded: phones and servers disagree on the last decimals of sin/cos.
const f = (n: number) => Math.round(n * 100) / 100;

function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Crowd in front of a stage: denser close to it. `dir` is where the crowd stands (radians).
function crowd(seed: number, cx: number, cy: number, n: number, rx: number, ry: number, dir: number, spread: number) {
  const r = rng(seed);
  return Array.from({ length: n }, () => {
    const a = dir + (r() - 0.5) * spread;
    const d = Math.sqrt(r()) * 0.95 + 0.08;
    return { x: f(cx + Math.cos(a) * rx * d), y: f(cy + Math.sin(a) * ry * d), phone: r() < 0.12, hue: r() };
  });
}

const MAIN_CROWD = crowd(11, 150, 104, 230, 50, 74, Math.PI / 2, 2.3);
const BEACH_CROWD = crowd(23, 296, 318, 120, 54, 40, Math.PI, 2.1);

const TENTS = (() => {
  const r = rng(7);
  const colors = ["#ff7a00", "#00d4ff", "#e24cf8", "#ffc94d", "#3dff3d", "#ff453a"];
  const out: { x: number; y: number; c: string; rot: number }[] = [];
  for (let y = 430; y <= 500; y += 9)
    for (let x = 60; x <= 134; x += 10) {
      const jx = x + (r() - 0.5) * 4;
      const jy = y + (r() - 0.5) * 3;
      if (Math.hypot(jx - 96, jy - 464) > 40 || r() < 0.12) continue;
      out.push({ x: f(jx), y: f(jy), c: colors[Math.floor(r() * colors.length)], rot: f((r() - 0.5) * 30) });
    }
  return out;
})();

const CARS = (() => {
  const r = rng(5);
  const colors = ["#d8d8d8", "#2b6cff", "#ff453a", "#f2f2f2", "#ffc94d", "#555", "#00d4ff"];
  const out: { x: number; y: number; c: string }[] = [];
  for (const row of [352, 372, 392])
    for (let x = 26; x <= 70; x += 6) if (r() < 0.7) out.push({ x, y: row, c: colors[Math.floor(r() * colors.length)] });
  return out;
})();

const TREES: [number, number, number][] = [
  [28, 70, 9], [66, 42, 8], [98, 22, 7], [26, 148, 8], [28, 236, 7], [178, 332, 7], [168, 418, 8], [204, 468, 9], [150, 504, 7], [226, 150, 6], [214, 384, 6],
];

// Walkways between the zones (drawn under everything else) and people walking on them.
const PATHS = [
  "M46 300 Q78 322 112 330",
  "M112 330 Q160 300 196 246",
  "M196 246 Q176 214 160 178",
  "M150 84 Q176 66 205 58",
  "M196 246 Q226 288 252 316",
  "M196 128 Q228 116 258 120",
  "M112 362 Q104 392 98 424",
  "M46 326 L46 346",
  "M16 300 L34 300",
];
const BOARDWALK = "M284 282 Q300 220 294 154";
const WALKERS = PATHS.slice(0, 7).flatMap((d, i) => [
  { d, dur: 14 + i * 3, begin: -i * 2, c: "#fff" },
  { d, dur: 19 + i * 2, begin: -i * 5 - 7, c: "#00ff00" },
]);

const BEAM_COLORS = ["#00ff00", "#e24cf8", "#ffffff", "#00d4ff"];
const SHORE = "M306 0 C310 40 318 90 322 130 S332 250 332 300 S324 440 318 520";
const zoneById = (id: string) => venue.zones.find((z) => z.id === id) as Zone;

export function DareMap({ dares, walk, below }: { dares: MapDare[]; walk?: MapWalk; below?: React.ReactNode }) {
  const [open, setOpen] = useState<string | null>(null);
  const walkPath = walk && walk.points.length > 1 ? `M${walk.points.map(([x, y]) => `${x} ${y}`).join(" L")}` : null;
  const walkEnd = walk?.points[walk.points.length - 1];
  const byZone = new Map<string, MapDare[]>();
  for (const d of dares) if (d.zone) byZone.set(d.zone, [...(byZone.get(d.zone) ?? []), d]);
  const anywhere = dares.filter((d) => !d.zone);
  const zone = open ? zoneById(open) : null;
  const here = open ? (byZone.get(open) ?? []) : [];
  // With no dares (the walk page) the map is only a picture: tapping a place opens nothing.
  const pick = (id: string) => dares.length > 0 && setOpen((o) => (o === id ? null : id));

  return (
    <>
      <div className="relative overflow-hidden rounded-[28px] bg-[#070b08] shadow-[0_30px_60px_-30px_rgba(0,255,0,0.35)] ring-1 ring-white/10">
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full select-none" role="img" aria-label="Harta festivalului cu dares">
          <defs>
            <linearGradient id="dm-sand" x1="0" x2="1">
              <stop offset="0" stopColor="#2b2416" />
              <stop offset="0.7" stopColor="#4a3c24" />
              <stop offset="1" stopColor="#5e4b2c" />
            </linearGradient>
            <linearGradient id="dm-sea" x1="0" x2="1">
              <stop offset="0" stopColor="#0b3b4f" />
              <stop offset="0.35" stopColor="#06222f" />
              <stop offset="1" stopColor="#020a10" />
            </linearGradient>
            <linearGradient id="dm-led" x1="0" x2="1">
              <stop offset="0" stopColor="#e24cf8" />
              <stop offset="0.5" stopColor="#00ff00" />
              <stop offset="1" stopColor="#00d4ff" />
            </linearGradient>
            {BEAM_COLORS.map((c, i) => (
              <g key={c}>
                <linearGradient id={`dm-bv-${i}`} x1="0" y1="1" x2="0" y2="0">
                  <stop offset="0" stopColor={c} stopOpacity="0.6" />
                  <stop offset="1" stopColor={c} stopOpacity="0" />
                </linearGradient>
                <linearGradient id={`dm-bh-${i}`} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor={c} stopOpacity="0.55" />
                  <stop offset="1" stopColor={c} stopOpacity="0" />
                </linearGradient>
              </g>
            ))}
            <radialGradient id="dm-moon" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#cfe9ff" stopOpacity="0.35" />
              <stop offset="1" stopColor="#cfe9ff" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="dm-floor" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#1d2a1a" />
              <stop offset="1" stopColor="#0c140d" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="dm-fire" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#ffb347" stopOpacity="0.9" />
              <stop offset="1" stopColor="#ff5a00" stopOpacity="0" />
            </radialGradient>
            <pattern id="dm-grass" width="7" height="7" patternUnits="userSpaceOnUse">
              <circle cx="1.5" cy="1.5" r="0.6" fill="#1a2a1a" />
              <circle cx="5" cy="4.5" r="0.5" fill="#142114" />
            </pattern>
            <pattern id="dm-ripple" width="24" height="10" patternUnits="userSpaceOnUse">
              <path d="M0 6 Q6 3 12 6 T24 6" fill="none" stroke="#7a6440" strokeOpacity="0.25" strokeWidth="0.6" />
            </pattern>
            <filter id="dm-glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="2.2" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="dm-soft" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="5" />
            </filter>
          </defs>

          {/* Ground: night grass, trees, the road and the car park. */}
          <rect width={W} height={H} fill="#0a100b" />
          <rect width={W} height={H} fill="url(#dm-grass)" />
          {TREES.map(([x, y, r], i) => (
            <g key={i}>
              <circle cx={x + 2} cy={y + 3} r={r} fill="#000" opacity="0.45" />
              <circle cx={x} cy={y} r={r} fill="#10261a" />
              <circle cx={x - r * 0.45} cy={y - r * 0.3} r={r * 0.62} fill="#173523" />
              <circle cx={x + r * 0.4} cy={y + r * 0.15} r={r * 0.5} fill="#132d1e" />
            </g>
          ))}
          <rect x="0" width="16" height={H} fill="#151617" />
          <line x1="8" y1="0" x2="8" y2={H} stroke="#e8e2a8" strokeOpacity="0.35" strokeWidth="0.8" strokeDasharray="6 6" />
          <rect x="16" y="294" width="20" height="12" fill="#151617" />
          <rect x="20" y="342" width="56" height="60" rx="3" fill="#121314" stroke="#2a2b2d" strokeWidth="0.8" />
          {[352, 372, 392].map((y) =>
            Array.from({ length: 9 }, (_, k) => (
              <line key={`${y}-${k}`} x1={23 + k * 6} y1={y - 5} x2={23 + k * 6} y2={y + 5} stroke="#fff" strokeOpacity="0.18" strokeWidth="0.5" />
            )),
          )}
          {CARS.map((c, i) => (
            <rect key={i} x={c.x - 1.9} y={c.y - 3.4} width="3.8" height="6.8" rx="1.2" fill={c.c} opacity="0.85" />
          ))}
          <text x="48" y="414" textAnchor="middle" className="dm-label" fontSize="6.5" fill="#9aa0a6">
            PARCARE
          </text>

          {/* Beach, then the Black Sea with the moon on it. */}
          <path d={`M240 0 C250 60 236 120 240 180 S226 300 232 360 S244 470 250 520 L${W} ${H} L${W} 0 Z`} fill="url(#dm-sand)" />
          <path d={`M240 0 C250 60 236 120 240 180 S226 300 232 360 S244 470 250 520 L${W} ${H} L${W} 0 Z`} fill="url(#dm-ripple)" />
          <path d={`${SHORE} L${W} ${H} L${W} 0 Z`} fill="url(#dm-sea)" />
          <path d={SHORE} fill="none" stroke="#6b5534" strokeOpacity="0.55" strokeWidth="9" transform="translate(-5 0)" />
          <ellipse cx="346" cy="250" rx="10" ry="90" fill="url(#dm-moon)" />
          <g className="map-wave">
            {[7, 15, 25].map((dx, i) => (
              <path key={dx} d={SHORE} fill="none" stroke="#8fdcff" strokeOpacity={0.22 - i * 0.05} strokeWidth="0.9" transform={`translate(${dx} 0)`} strokeDasharray="14 9" />
            ))}
          </g>
          <path d={SHORE} fill="none" stroke="#dff6ff" strokeOpacity="0.7" strokeWidth="1.4" className="map-foam" />
          <text x="348" y="430" className="dm-label" fontSize="7" fill="#8fdcff" fillOpacity="0.45" transform="rotate(-90 348 430)" letterSpacing="3">
            MAREA NEAGRĂ
          </text>

          {/* Walkways and the wooden boardwalk on the sand. */}
          {PATHS.map((d) => (
            <g key={d}>
              <path d={d} fill="none" stroke="#1c1f1a" strokeWidth="10" strokeLinecap="round" />
              <path d={d} fill="none" stroke="#2b2f27" strokeWidth="6" strokeLinecap="round" />
            </g>
          ))}
          <path d={BOARDWALK} fill="none" stroke="#5a3d22" strokeWidth="8" strokeLinecap="round" />
          <path d={BOARDWALK} fill="none" stroke="#2a1a0c" strokeWidth="8" strokeDasharray="1 3" />

          {/* The shipwreck off the beach, Costinești's landmark. */}
          <g>
            <ellipse cx="322" cy="36" rx="22" ry="11" fill="none" stroke="#dff6ff" strokeOpacity="0.25" className="map-foam" />
            <g transform="translate(322 36) rotate(-28)">
              <path d="M-16 0 Q-14 7 0 8 L18 6 Q23 0 18 -6 L0 -8 Q-14 -7 -16 0 Z" fill="#6e4426" stroke="#2a160a" strokeWidth="1" />
              <path d="M-10 -4 L14 -3 M-10 4 L14 3 M-2 -7 L-2 7 M8 -6 L8 6" stroke="#3b2210" strokeWidth="0.8" />
              <rect x="-6" y="-3" width="8" height="6" fill="#4a2c16" />
            </g>
            <text x="322" y="60" textAnchor="middle" className="dm-label" fontSize="6.5" fill="#d9b48a">
              EPAVA
            </text>
          </g>

          {/* Main Stage: truss, LED wall, light beams, the crowd's phones. */}
          <ellipse cx="150" cy="140" rx="58" ry="62" fill="url(#dm-floor)" />
          {[-34, -17, 0, 17, 34].map((dx, i) => (
            <polygon
              key={dx}
              points={`${150 + dx - 1.5},92 ${150 + dx + 1.5},92 ${150 + dx * 1.6 + 14},10 ${150 + dx * 1.6 - 14},10`}
              fill={`url(#dm-bv-${[0, 1, 2, 1, 3][i]})`}
              className="map-beam"
              style={{ transformOrigin: `${150 + dx}px 92px`, animationDelay: `${-i * 1.3}s`, mixBlendMode: "screen" }}
            />
          ))}
          <g>
            {MAIN_CROWD.map((p, i) => (
              <circle
                key={i}
                cx={p.x}
                cy={p.y}
                r={p.phone ? 0.9 : 1.1}
                fill={p.phone ? "#fff" : p.hue < 0.5 ? "#c9e6c9" : "#8fa88f"}
                opacity={p.phone ? 1 : 0.55}
                className={p.phone ? "map-twinkle" : undefined}
                style={p.phone ? { animationDelay: `${-(i % 9) * 0.2}s` } : undefined}
              />
            ))}
          </g>
          <rect x="112" y="82" width="76" height="7" rx="1" fill="#24242e" stroke="#3d3d4c" strokeWidth="0.6" />
          <rect x="118" y="88" width="64" height="14" rx="2" fill="#16161c" />
          <rect x="128" y="90" width="44" height="7" rx="1" fill="url(#dm-led)" filter="url(#dm-glow)" />
          <rect x="106" y="90" width="7" height="11" rx="1" fill="#e24cf8" opacity="0.8" filter="url(#dm-glow)" />
          <rect x="187" y="90" width="7" height="11" rx="1" fill="#00d4ff" opacity="0.8" filter="url(#dm-glow)" />
          <rect x="145" y="168" width="10" height="7" rx="1" fill="#22252a" stroke="#3a3f45" strokeWidth="0.5" />

          {/* VIP deck. */}
          <rect x="183" y="44" width="44" height="28" rx="6" fill="#251e08" stroke="#ffd60a" strokeOpacity="0.7" strokeWidth="1" />
          {[[192, 52], [204, 52], [216, 52], [192, 63], [204, 63], [216, 63]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="2.6" fill="#ffd60a" opacity="0.75" />
          ))}

          {/* Ferris wheel by the entrance. */}
          <line x1="64" y1="206" x2="55" y2="228" stroke="#555" strokeWidth="1.4" />
          <line x1="64" y1="206" x2="73" y2="228" stroke="#555" strokeWidth="1.4" />
          <g className="map-wheel" style={{ transformOrigin: "64px 206px" }}>
            <circle cx="64" cy="206" r="18" fill="none" stroke="#e24cf8" strokeWidth="1.6" filter="url(#dm-glow)" />
            {Array.from({ length: 10 }, (_, k) => {
              const a = (k / 10) * Math.PI * 2;
              const x = f(64 + Math.cos(a) * 18);
              const y = f(206 + Math.sin(a) * 18);
              return (
                <g key={k}>
                  <line x1="64" y1="206" x2={x} y2={y} stroke="#e24cf8" strokeOpacity="0.45" strokeWidth="0.6" />
                  <circle cx={x} cy={y} r="2.1" fill={["#00ff00", "#ffc94d", "#00d4ff", "#ff453a", "#fff"][k % 5]} />
                </g>
              );
            })}
          </g>
          <text x="64" y="238" textAnchor="middle" className="dm-label" fontSize="6.5" fill="#e9a6f5">
            ROATA
          </text>

          {/* Entrance gate. */}
          <rect x="33" y="288" width="4" height="18" fill="#2b2f2b" />
          <rect x="55" y="288" width="4" height="18" fill="#2b2f2b" />
          <path d="M33 289 Q46 276 59 289" fill="none" stroke="#00ff00" strokeWidth="1.6" filter="url(#dm-glow)" />
          {[39, 43, 47, 51].map((x) => (
            <line key={x} x1={x} y1="296" x2={x} y2="306" stroke="#fff" strokeOpacity="0.35" strokeWidth="0.6" />
          ))}

          {/* Coca-Cola stand. */}
          <circle cx="196" cy="246" r="16" fill="#e41e2b" opacity="0.18" filter="url(#dm-soft)" />
          <rect x="185" y="239" width="22" height="14" rx="2" fill="#e41e2b" />
          <path d="M187 247 Q196 241 205 247" fill="none" stroke="#fff" strokeWidth="1.1" />
          {[[178, 236], [214, 238], [180, 258], [212, 258]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="4" fill="#c4161f" stroke="#fff" strokeOpacity="0.6" strokeWidth="0.5" />
          ))}

          {/* Food court: trucks round the tables, string lights over them. */}
          {Array.from({ length: 7 }, (_, k) => {
            const a = Math.PI * (0.95 + k * 0.18);
            const x = f(112 + Math.cos(a) * 24);
            const y = f(330 + Math.sin(a) * 22);
            return (
              <rect
                key={k}
                x={x - 6}
                y={y - 3.5}
                width="12"
                height="7"
                rx="1.2"
                fill={["#ffc94d", "#ff7a00", "#00d4ff", "#e24cf8", "#3dff3d", "#ff453a", "#fff"][k]}
                opacity="0.9"
                transform={`rotate(${f((a * 180) / Math.PI + 90)} ${x} ${y})`}
              />
            );
          })}
          {[[104, 334], [114, 340], [122, 330], [108, 346]].map(([x, y]) => (
            <rect key={`${x}-${y}`} x={x} y={y} width="7" height="3" rx="0.8" fill="#6b4a2a" />
          ))}
          <path d="M90 322 L100 330 L110 322 L120 330 L132 322" fill="none" stroke="#ffe08a" strokeOpacity="0.4" strokeWidth="0.5" />
          {[90, 95, 100, 105, 110, 115, 120, 126, 132].map((x, i) => (
            <circle key={x} cx={x} cy={i % 2 ? 326 : 322 + (i % 4 === 2 ? 8 : 0)} r="1" fill="#ffe08a" className="map-twinkle" style={{ animationDelay: `${-i * 0.35}s` }} />
          ))}

          {/* Camping: tents and two campfires. */}
          {[[88, 452], [110, 478]].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="9" fill="url(#dm-fire)" className="map-twinkle" />
          ))}
          {TENTS.map((t, i) => (
            <g key={i} transform={`rotate(${t.rot} ${t.x} ${t.y})`}>
              <path d={`M${t.x - 3.6} ${t.y + 2.6} L${t.x} ${t.y - 3} L${t.x + 3.6} ${t.y + 2.6} Z`} fill={t.c} opacity="0.85" />
              <line x1={t.x} y1={t.y - 3} x2={t.x} y2={t.y + 2.6} stroke="#000" strokeOpacity="0.35" strokeWidth="0.5" />
            </g>
          ))}

          {/* Plaja de Nord: parasols and sunbeds. */}
          {Array.from({ length: 14 }, (_, k) => {
            const x = 268 + (k % 4) * 13 + (Math.floor(k / 4) % 2) * 6;
            const y = 98 + Math.floor(k / 4) * 13;
            return (
              <g key={k}>
                <rect x={x + 3} y={y + 2} width="2.4" height="5" rx="0.6" fill="#e8dcc0" opacity="0.6" />
                <circle cx={x} cy={y} r="4.4" fill={["#00ff00", "#e24cf8", "#ffc94d", "#00d4ff"][k % 4]} opacity="0.85" />
                <circle cx={x} cy={y} r="0.9" fill="#000" opacity="0.5" />
              </g>
            );
          })}

          {/* Beach Stage: on the sand, lights over the water, crowd on the beach. */}
          {[-18, 0, 18].map((dy, i) => (
            <polygon
              key={dy}
              points={`306,${318 + dy - 1.5} 306,${318 + dy + 1.5} 358,${318 + dy * 1.8 + 12} 358,${318 + dy * 1.8 - 12}`}
              fill={`url(#dm-bh-${[1, 0, 3][i]})`}
              className="map-beam"
              style={{ transformOrigin: `306px ${318 + dy}px`, animationDelay: `${-i * 1.7}s`, mixBlendMode: "screen" }}
            />
          ))}
          {BEACH_CROWD.map((p, i) => (
            <circle
              key={i}
              cx={p.x}
              cy={p.y}
              r={p.phone ? 0.9 : 1.05}
              fill={p.phone ? "#fff" : "#e6d6b8"}
              opacity={p.phone ? 1 : 0.5}
              className={p.phone ? "map-twinkle" : undefined}
              style={p.phone ? { animationDelay: `${-(i % 7) * 0.25}s` } : undefined}
            />
          ))}
          <rect x="298" y="296" width="12" height="44" rx="2" fill="#16161c" stroke="#3d3d4c" strokeWidth="0.6" />
          <rect x="300" y="302" width="5" height="32" rx="1" fill="url(#dm-led)" filter="url(#dm-glow)" />

          {/* People walking between the zones. */}
          {WALKERS.map((w, i) => (
            <circle key={i} r="1.3" fill={w.c} opacity="0.9">
              <animateMotion dur={`${w.dur}s`} begin={`${w.begin}s`} repeatCount="indefinite" path={w.d} />
            </circle>
          ))}

          {/* Where you walked: a glowing green line, ending in a pulsing dot. */}
          {walkPath && walkEnd && (
            <g pointerEvents="none">
              <path d={walkPath} fill="none" stroke="#00ff00" strokeOpacity="0.25" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" filter="url(#dm-soft)" />
              <path d={walkPath} fill="none" stroke="#00ff00" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" opacity="0.9" />
              <path d={walkPath} fill="none" stroke="#eaffea" strokeWidth="1" strokeLinecap="round" strokeDasharray="2 10" className="map-march" />
              <circle cx={walk!.points[0][0]} cy={walk!.points[0][1]} r="3" fill="#0a100b" stroke="#00ff00" strokeWidth="1.6" />
              <circle cx={walkEnd[0]} cy={walkEnd[1]} r="7" fill="#00ff00" className="map-pulse" />
              <circle cx={walkEnd[0]} cy={walkEnd[1]} r="4.2" fill="#00ff00" stroke="#fff" strokeWidth="1.6" />
            </g>
          )}

          {/* Zone names; tapping a zone opens what's there. */}
          {venue.zones.map((z) => (
            <g key={z.id} onClick={() => pick(z.id)} className="cursor-pointer">
              <circle cx={z.x} cy={z.y} r={z.r} fill="transparent" />
              {open === z.id && (
                <circle cx={z.x} cy={z.y} r={z.r + 2} fill="none" stroke="#00ff00" strokeWidth="1.4" strokeDasharray="4 4" className="map-march" />
              )}
              {z.id !== "epava" && (
                <text x={z.x} y={labelY(z)} textAnchor="middle" className="dm-label" fontSize={z.kind === "stage" ? 9 : 7.5} fill={z.kind === "stage" ? "#fff" : "#d6dbd6"}>
                  {z.name.toUpperCase()}
                </text>
              )}
            </g>
          ))}

          {/* Dare pins: the prize's emoji, how many dares are there, a pulse when one is live. */}
          {[...byZone.entries()].map(([id, list]) => {
            const z = zoneById(id);
            if (!z) return null;
            const live = list.filter((d) => !d.ended);
            const [px, py] = pinAt(z);
            return (
              <g key={id} onClick={() => pick(id)} className="cursor-pointer">
                {live.length > 0 && <circle cx={px} cy={py} r="9" fill="#00ff00" className="map-pulse" />}
                <path
                  d={`M${px} ${py + 17} C${px - 3} ${py + 10} ${px - 11} ${py + 6} ${px - 11} ${py - 2} A11 11 0 1 1 ${px + 11} ${py - 2} C${px + 11} ${py + 6} ${px + 3} ${py + 10} ${px} ${py + 17} Z`}
                  fill={live.length ? "#00ff00" : "#5a5f5a"}
                  stroke="#000"
                  strokeOpacity="0.5"
                  filter={live.length ? "url(#dm-glow)" : undefined}
                />
                <text x={px} y={py + 2} textAnchor="middle" fontSize="11">
                  {(live[0] ?? list[0]).emoji}
                </text>
                {list.length > 1 && (
                  <g>
                    <circle cx={px + 10} cy={py - 10} r="6" fill="#000" stroke="#00ff00" strokeWidth="1" />
                    <text x={px + 10} y={py - 7.6} textAnchor="middle" fontSize="7" fontWeight="900" fill="#fff">
                      {list.length}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* North arrow and scale, like a real map. */}
          <g transform="translate(30 24)">
            <circle r="10" fill="#000" fillOpacity="0.5" stroke="#fff" strokeOpacity="0.25" />
            <path d="M0 -7 L3.5 3 L0 1 L-3.5 3 Z" fill="#00ff00" />
            <text y="-12" textAnchor="middle" className="dm-label" fontSize="6" fill="#fff">
              N
            </text>
          </g>
          <g transform="translate(26 508)">
            <line x1="0" y1="0" x2="40" y2="0" stroke="#fff" strokeOpacity="0.6" strokeWidth="1.2" />
            <line x1="0" y1="-3" x2="0" y2="3" stroke="#fff" strokeOpacity="0.6" />
            <line x1="40" y1="-3" x2="40" y2="3" stroke="#fff" strokeOpacity="0.6" />
            <text x="20" y="-5" textAnchor="middle" className="dm-label" fontSize="6" fill="#fff" fillOpacity="0.7">
              100 m
            </text>
          </g>
        </svg>
      </div>

      {below}

      {anywhere.length > 0 && (
        <section className="mt-6">
          <h2 className="font-display text-[28px] leading-none">Oriunde pe festival</h2>
          <div className="mt-3 space-y-2">
            {anywhere.map((d) => (
              <DareRow key={d.id} d={d} />
            ))}
          </div>
        </section>
      )}

      {zone && (
        <div className="glass fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+6.5rem)] z-40 mx-auto max-h-[52vh] max-w-md overflow-y-auto rounded-[28px] p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="caps text-[10px] text-brand">{here.length ? `${here.length} ${here.length === 1 ? "dare" : "dares"} aici` : "Niciun dare aici acum"}</div>
              <div className="font-display mt-0.5 text-[32px] leading-none">{zone.name}</div>
            </div>
            <button onClick={() => setOpen(null)} aria-label="Închide" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10">
              <X size={16} />
            </button>
          </div>
          <div className="mt-3 space-y-2">
            {here.map((d) => (
              <DareRow key={d.id} d={d} />
            ))}
          </div>
        </div>
      )}
    </>
  );
}

function DareRow({ d }: { d: MapDare }) {
  return (
    <Link href={`/app/quests/${d.id}`} className={`card flex items-center gap-3 rounded-2xl p-2.5 pr-3 ${d.ended ? "opacity-50" : ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={d.photo} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
      <span className="min-w-0 flex-1">
        {d.prize && <span className="line-clamp-2 block text-[14px] font-extrabold leading-tight">{d.prize}</span>}
        <span className="block truncate text-[12px] text-muted">
          {d.emoji} {d.title}
        </span>
        <span className={`caps mt-0.5 block text-[9px] ${d.best ? "text-[#ffc94d]" : "text-brand"}`}>
          {d.ended ? "S-a încheiat" : `+${d.points} pct${d.tag ? ` · ${d.tag}` : ""}`}
        </span>
      </span>
      <ChevronRight size={17} className="shrink-0 text-brand" />
    </Link>
  );
}

// Labels sit under each zone; the main stage's goes above its crowd.
function labelY(z: Zone) {
  if (z.id === "main") return 78;
  if (z.id === "beach") return 356;
  return z.y + z.r + 9;
}

// Where the pin goes: top-right of the zone, clear of the drawing.
function pinAt(z: Zone): [number, number] {
  if (z.id === "main") return [100, 100];
  if (z.id === "beach") return [258, 284];
  return [z.x + z.r * 0.55, z.y - z.r * 0.75];
}
