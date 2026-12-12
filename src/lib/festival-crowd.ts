// The organizer's festival map: how many people are on the grounds and in each zone, hour by hour.
// The app only tracks people who turn on the night map (a handful in the demo), so the picture is
// scaled to the festival: tickets scanned at the gates set the size of the crowd, and each zone's
// share mixes how much of a pull the zone has at that hour with where the app users really stopped.
// Same numbers on every reload; organizer only, sponsors never see where people were.
// Pure, safe on server and client.
import { rng } from "./triage";
import { VENUE, tzParts } from "./venue";

export const TICKETS_TODAY = 98_412; // tickets scanned at the gates on day 2
export const APP_SHARE = 0.46; // of the people on the grounds, how many have the app
export const MAP_SHARE = 0.31; // of the app users, how many turned on the night map

// The night, 16:00 to 04:00 festival time, and how full the grounds are at each hour.
const NIGHT = [16, 17, 18, 19, 20, 21, 22, 23, 0, 1, 2, 3, 4];
const ON_SITE: Record<number, number> = { 16: 0.21, 17: 0.33, 18: 0.47, 19: 0.6, 20: 0.72, 21: 0.82, 22: 0.91, 23: 0.96, 0: 0.94, 1: 0.84, 2: 0.66, 3: 0.44, 4: 0.24 };

// How many people each zone holds at most, and how much it pulls at each hour.
const ZONES: Record<string, { cap: number; pull: (h: number) => number }> = {
  main: { cap: 45_000, pull: (h) => (h >= 21 || h <= 1 ? 44 : 20) },
  beach: { cap: 20_000, pull: (h) => (h >= 19 || h <= 2 ? 17 : 12) },
  food: { cap: 9_000, pull: (h) => (h >= 18 && h <= 21 ? 11 : 6) },
  nord: { cap: 12_000, pull: (h) => (h >= 16 && h <= 20 ? 12 : 6) },
  "coca-cola": { cap: 2_500, pull: (h) => (h >= 18 && h <= 23 ? 3 : 1.5) },
  vip: { cap: 3_000, pull: () => 2.6 },
  intrare: { cap: 6_000, pull: (h) => (h >= 16 && h <= 20 ? 7 : 1.2) },
  camping: { cap: 16_000, pull: (h) => (h >= 2 && h <= 4 ? 22 : h >= 16 && h <= 18 ? 10 : 3) },
  epava: { cap: 1_500, pull: () => 1.2 },
};

export type ZoneNow = { id: string; name: string; x: number; y: number; r: number; kind: string; people: number; cap: number; full: number };
export type CrowdHour = { h: number; label: string; onSite: number; zones: ZoneNow[] };
export type FestivalCrowd = {
  scanned: number;
  app: number;
  mapOn: number;
  hours: CrowdHour[];
  peak: CrowdHour;
  start: number; // the hour shown first: now during the festival, otherwise last night's peak
  live: boolean; // the festival is on right now
  real: number; // app users whose real night map feeds the zone shares
};

const label = (h: number) => `${String(h).padStart(2, "0")}:00`;

// `real`: minutes the app users spent in each zone (from their night maps).
export function festivalCrowd(real: { id: string; minutes: number }[], realPeople: number, now = new Date()): FestivalCrowd {
  const realTotal = real.reduce((a, z) => a + z.minutes, 0);
  const hours = NIGHT.map((h) => {
    const r = rng(`crowd:${h}`);
    const onSite = Math.round(TICKETS_TODAY * ON_SITE[h] * (0.985 + r() * 0.03));
    const pulls = VENUE.zones.map((z) => {
      const model = ZONES[z.id]?.pull(h) ?? 1;
      const seen = realTotal ? (real.find((x) => x.id === z.id)?.minutes ?? 0) / realTotal : 0;
      // Mostly the model, nudged by where the real app users went.
      return model * (0.85 + r() * 0.3) * (1 + seen * 0.6);
    });
    const sum = pulls.reduce((a, p) => a + p, 0);
    const zones = VENUE.zones.map((z, i) => {
      const cap = ZONES[z.id]?.cap ?? 2_000;
      const people = Math.min(Math.round(cap * 0.97), Math.round((onSite * pulls[i]) / sum));
      return { id: z.id, name: z.name, x: z.x, y: z.y, r: z.r, kind: z.kind, people, cap, full: people / cap };
    });
    return { h, label: label(h), onSite, zones: zones.sort((a, b) => b.people - a.people) };
  });
  const peak = hours.reduce((a, b) => (b.onSite > a.onSite ? b : a));
  const { h } = tzParts(now);
  const at = hours.findIndex((x) => x.h === h);
  const scanned = Math.round(TICKETS_TODAY * (at >= 0 ? Math.min(1, ON_SITE[h] / 0.9) : 1));
  return {
    scanned,
    app: Math.round(scanned * APP_SHARE),
    mapOn: Math.round(scanned * APP_SHARE * MAP_SHARE),
    hours,
    peak,
    start: at >= 0 ? at : hours.indexOf(peak),
    live: at >= 0,
    real: realPeople,
  };
}
