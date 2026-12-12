// The festival grounds as a drawing, and how phone GPS lands on it.
// Real GPS inside the grounds is placed by its coordinates. GPS from anywhere else
// (the hackathon room) is moved onto the grounds around its own centre, so a demo
// walk still draws a path.
import venue from "./venue-zones.json";
import { lineup } from "./festival";

export type Zone = (typeof venue.zones)[number];
export type TrailPoint = { lat: number; lng: number; at: string };
export type MapPoint = { x: number; y: number; at: string; zone: Zone | null };
export type Stop = { zone: Zone; from: string; to: string; minutes: number };

export const VENUE = venue;

// Everything on the night map is in festival time, whatever the server's clock zone is.
const TZ = "Europe/Bucharest";
export function tzParts(d: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(d);
  const g = (t: string) => Number(parts.find((x) => x.type === t)?.value ?? 0);
  return { y: g("year"), m: g("month"), d: g("day"), h: g("hour") % 24, min: g("minute") };
}
// The instant when the festival clock shows this date and time.
export function atLocal(y: number, m: number, d: number, h: number, min: number) {
  const guess = Date.UTC(y, m - 1, d, h, min);
  const p = tzParts(new Date(guess));
  return new Date(guess - (Date.UTC(p.y, p.m - 1, p.d, p.h, p.min) - guess));
}
export const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString("ro-RO", { hour: "2-digit", minute: "2-digit", timeZone: TZ });
const { bounds: B, size: S } = venue;

export function toMap(lat: number, lng: number) {
  return {
    x: ((lng - B.west) / (B.east - B.west)) * S.w,
    y: ((B.north - lat) / (B.north - B.south)) * S.h,
  };
}

const inside = (lat: number, lng: number) => lat <= B.north && lat >= B.south && lng >= B.west && lng <= B.east;

export function zoneAt(x: number, y: number): Zone | null {
  let best: Zone | null = null;
  let bestD = Infinity;
  for (const z of venue.zones) {
    const d = Math.hypot(z.x - x, z.y - y);
    if (d <= z.r + 14 && d < bestD) {
      best = z;
      bestD = d;
    }
  }
  return best;
}

export function project(points: TrailPoint[]): MapPoint[] {
  if (!points.length) return [];
  const allInside = points.every((p) => inside(p.lat, p.lng));
  let shift = { dLat: 0, dLng: 0 };
  if (!allInside) {
    // Off-site: centre the walk on the middle of the grounds.
    const lat = points.reduce((a, p) => a + p.lat, 0) / points.length;
    const lng = points.reduce((a, p) => a + p.lng, 0) / points.length;
    shift = { dLat: (B.north + B.south) / 2 - lat, dLng: (B.east + B.west) / 2 - lng };
  }
  return points.map((p) => {
    const { x, y } = toMap(p.lat + shift.dLat, p.lng + shift.dLng);
    const cx = Math.max(8, Math.min(S.w - 8, x));
    const cy = Math.max(8, Math.min(S.h - 8, y));
    return { x: cx, y: cy, at: p.at, zone: zoneAt(cx, cy) };
  });
}

// Places where someone stayed at least `min` minutes, in order.
export function stops(points: MapPoint[], min = 8): Stop[] {
  const out: Stop[] = [];
  let cur: { zone: Zone; from: string; to: string } | null = null;
  for (const p of points) {
    const gap = cur ? +new Date(p.at) - +new Date(cur.to) : 0;
    if (p.zone && cur && cur.zone.id === p.zone.id && gap < 20 * 60000) {
      cur.to = p.at;
      continue;
    }
    if (cur) out.push({ ...cur, minutes: (+new Date(cur.to) - +new Date(cur.from)) / 60000 });
    cur = p.zone ? { zone: p.zone, from: p.at, to: p.at } : null;
  }
  if (cur) out.push({ ...cur, minutes: (+new Date(cur.to) - +new Date(cur.from)) / 60000 });
  // Merge repeats of the same place split by a short walk.
  const merged: Stop[] = [];
  for (const s of out) {
    const last = merged[merged.length - 1];
    if (last && last.zone.id === s.zone.id && +new Date(s.from) - +new Date(last.to) < 20 * 60000) {
      last.to = s.to;
      last.minutes = (+new Date(last.to) - +new Date(last.from)) / 60000;
    } else merged.push({ ...s });
  }
  return merged.filter((s) => s.minutes >= min);
}

const STAGE_ZONE: Record<string, string> = { "Main Stage": "main", "Beach Stage": "beach" };

// Sets someone was at: in the stage's zone within the set (start .. +60 min).
export function concertsSeen(st: Stop[]) {
  const seen: { artist: string; stage: string; time: string; photo?: string }[] = [];
  for (const slot of lineup) {
    const zoneId = STAGE_ZONE[slot.stage];
    const [h, m] = slot.time.split(":").map(Number);
    const hit = st.find((s) => {
      if (s.zone.id !== zoneId) return false;
      // The night a stop belongs to: 18:00-04:00 shifted back 6 h lands on one calendar day.
      const day = tzParts(new Date(+new Date(s.from) - 6 * 3600_000));
      const start = +atLocal(day.y, day.m, day.d + (h < 12 ? 1 : 0), h, m);
      return +new Date(s.from) < start + 60 * 60000 && +new Date(s.to) > start;
    });
    if (hit && !seen.some((x) => x.artist === slot.artist)) seen.push(slot);
  }
  return seen;
}

export function distanceKm(points: TrailPoint[]) {
  let m = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const dLat = ((b.lat - a.lat) * Math.PI) / 180;
    const dLng = ((b.lng - a.lng) * Math.PI) / 180;
    const x = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
    m += 6371000 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  }
  return m / 1000;
}

// A believable night on the grounds, for seed people and the "demo night" button.
// Times follow the day-2 line-up; `seed` varies the path a little per person.
export function demoNight(seed: number, endAt = new Date()): TrailPoint[] {
  const rnd = mulberry(seed);
  // The last night that has ended (18:00 to 04:00, festival time).
  const now = tzParts(endAt);
  const base = atLocal(now.y, now.m, now.d - (now.h >= 4 ? 1 : 2), 18, 0);
  const plan: [string, number, number][] = [
    ["intrare", 0, 15],
    ["coca-cola", 25, 20],
    ["nord", 60, 50],
    ["main", 145, 65], // Swae Lee 20:30
    ["food", 215, 25],
    ["beach", 240, 70], // Luna Rosa 22:00
    ["main", 325, 130], // Trippie Redd 23:30, Lil Uzi Vert 01:00
    ["beach", 510, 45], // Echo Dunes 02:30
    ["camping", 590, 20],
  ];
  const skip = rnd() < 0.5 ? 1 : -1; // some skip the sunset, some skip the food court
  const zoneById = (id: string) => venue.zones.find((z) => z.id === id)!;
  const pts: TrailPoint[] = [];
  let prev: { x: number; y: number } | null = null;
  plan.forEach(([id, startMin, stay], i) => {
    if ((skip === 1 && i === 2) || (skip === -1 && i === 4)) return;
    const z = zoneById(id);
    const at = (min: number) => new Date(+base + min * 60000).toISOString();
    if (prev) {
      // A short walk of 4 points from the previous stop.
      for (let k = 1; k <= 4; k++) {
        const t = k / 5;
        const x = prev.x + (z.x - prev.x) * t + (rnd() - 0.5) * 18;
        const y = prev.y + (z.y - prev.y) * t + (rnd() - 0.5) * 18;
        pts.push({ ...fromMap(x, y), at: at(startMin - 10 + k * 2) });
      }
    }
    for (let m = 0; m <= stay; m += 5) {
      const x = z.x + (rnd() - 0.5) * z.r * 0.9;
      const y = z.y + (rnd() - 0.5) * z.r * 0.9;
      pts.push({ ...fromMap(x, y), at: at(startMin + m) });
    }
    prev = { x: z.x, y: z.y };
  });
  return pts;
}

export function fromMap(x: number, y: number) {
  return { lng: B.west + (x / S.w) * (B.east - B.west), lat: B.north - (y / S.h) * (B.north - B.south) };
}

function mulberry(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The night a moment belongs to: shift back 6 h so 18:00-04:00 lands on one calendar day.
export function nightKey(iso: string) {
  const p = tzParts(new Date(+new Date(iso) - 6 * 3600_000));
  return `${p.y}-${String(p.m).padStart(2, "0")}-${String(p.d).padStart(2, "0")}`;
}

export function nightLabel(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  const s = new Intl.DateTimeFormat("ro-RO", { weekday: "long", day: "numeric", month: "short", timeZone: TZ }).format(atLocal(y, m, d, 12, 0));
  return s[0].toUpperCase() + s.slice(1);
}

// A walk split into nights, newest first.
export function byNight(points: TrailPoint[]) {
  const map = new Map<string, TrailPoint[]>();
  for (const p of points) {
    const k = nightKey(p.at);
    map.set(k, [...(map.get(k) ?? []), p]);
  }
  return [...map.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1)).map(([key, pts]) => ({ key, label: nightLabel(key), points: pts }));
}

export const hashSeed = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7);
