// What each place on the grounds is, for the map's info sheet, and how a challenge's free-text
// place ("Barurile de lângă Main Stage") lands on one of them.
// Hours, one-liners and brand stands are invented for the demo; the brands match the seeded quests.
import { lineup, nowPlaying, type Slot } from "./festival";
import { VENUE, type Zone } from "./venue";

export type ZoneInfo = {
  label: string; // what kind of place, in a word ("Scenă", "Activare")
  hours: string; // shown as "Deschis <hours>"
  about: string; // one line
  stands?: { brand: string; what: string }[]; // brand activations at this place
  // Word starts that point here from a challenge's place text (lowercase, no diacritics):
  // "parcar" catches "Parcarea festivalului".
  words?: string[];
};

export const ZONE_INFO: Record<string, ZoneInfo> = {
  intrare: {
    label: "Intrare",
    hours: "16:00 – 04:00",
    about: "Scanezi brățara și intri. Fast Lane pe dreapta, parcarea chiar în spate.",
    words: ["intrar", "poart", "parcar", "fast lane"],
  },
  main: {
    label: "Scenă",
    hours: "18:30 – 03:00",
    about: "Scena mare, cu headlinerii serii. Barurile sunt pe laterale.",
    words: ["scena mare"],
  },
  beach: {
    label: "Scenă",
    hours: "17:00 – 05:00",
    about: "Scena de pe nisip: DJ la apus și seturi până răsare soarele.",
    stands: [{ brand: "Breeze", what: "Standul Breeze, cu răcoritoare reci" }],
    words: ["breeze"],
  },
  "coca-cola": {
    label: "Activare",
    hours: "14:00 – 04:00",
    about: "Doze reci, photo booth și DJ între concerte.",
    stands: [{ brand: "Coca-Cola", what: "Photo booth și doze reci" }],
    words: ["coca"],
  },
  food: {
    label: "Mâncare",
    hours: "12:00 – 05:00",
    about: "Burgeri, pizza, shaorma și variante vegane. Mese la umbră.",
    stands: [
      { brand: "Lidl", what: "Magazinul Lidl din festival" },
      { brand: "Takis", what: "Colțul Takis Fuego" },
    ],
    words: ["mancar", "lidl", "takis"],
  },
  nord: {
    label: "Plajă",
    hours: "non-stop",
    about: "Plaja liniștită, pentru apus și pauze pe nisip între concerte.",
    stands: [{ brand: "Orange", what: "Stația de încărcare Orange" }],
    words: ["plaj", "orange"],
  },
  vip: {
    label: "VIP",
    hours: "18:00 – 04:00",
    about: "Lounge cu vedere spre Main Stage. Intri cu brățara VIP sau cu upgrade-ul din Quests.",
    words: ["vip"],
  },
  epava: {
    label: "Reper",
    hours: "non-stop",
    about: "Epava de pe mal. Cel mai bun loc de poze la răsărit și de găsit gașca.",
    words: ["epav", "vapor"],
  },
  camping: {
    label: "Camping",
    hours: "non-stop",
    about: "Corturile, dușurile și cafeaua de dimineață.",
    stands: [{ brand: "5 to go", what: "Cafeneaua 5 to go" }],
    words: ["cort", "5 to go"],
  },
};

const KIND_LABEL: Record<string, string> = {
  stage: "Scenă",
  sponsor: "Activare",
  food: "Mâncare",
  beach: "Plajă",
  camp: "Camping",
  gate: "Intrare",
  vip: "VIP",
  landmark: "Reper",
};

// A zone added to venue-zones.json later still gets a label from its kind.
export const infoOf = (zone: Zone): ZoneInfo => ZONE_INFO[zone.id] ?? { label: KIND_LABEL[zone.kind] ?? "Loc", hours: "", about: "" };

export const zoneById = (id: string | null | undefined) => (id ? (VENUE.zones.find((z) => z.id === id) ?? null) : null);

// Lowercase, no diacritics, words split by single spaces: "Lângă standul Breeze" -> "langa standul breeze".
const plain = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const hasWordStart = (text: string, word: string) => ` ${text}`.includes(` ${plain(word)}`);

// Where a challenge happens on the map, or null when it has no fixed place ("Oriunde pe festival").
// target.zone_id wins when the dashboard set one; otherwise the free text is matched, first against
// zone names ("Barurile de lângă Main Stage" -> Main Stage), then against the words above.
export function zoneOfTarget(target: { zone?: string | null; zone_id?: string | null } | null | undefined): Zone | null {
  const byId = zoneById(target?.zone_id);
  if (byId) return byId;
  const text = plain(target?.zone ?? "");
  if (!text || /\b(oriunde|peste tot)\b/.test(text)) return null;
  const named = VENUE.zones.filter((z) => hasWordStart(text, z.name)).sort((a, b) => b.name.length - a.name.length)[0];
  if (named) return named;
  return VENUE.zones.find((z) => ZONE_INFO[z.id]?.words?.some((w) => hasWordStart(text, w))) ?? null;
}

// Stage names in the line-up and the zones they play on.
export const STAGE_ZONE: Record<string, string> = { "Main Stage": "main", "Beach Stage": "beach" };

// Tonight's sets after the one on now (sets before it are over).
export const comingUp: Slot[] = lineup.slice(lineup.indexOf(nowPlaying) + 1);

// The stage that is playing right now, for the pulse on the map.
export const liveStageZone = STAGE_ZONE[nowPlaying.stage];

// One stage tonight: the set on now (if it is this stage's) and the ones still to come.
export function stageTonight(zoneId: string) {
  const here = (s: Slot) => STAGE_ZONE[s.stage] === zoneId;
  return { now: here(nowPlaying) ? nowPlaying : null, next: comingUp.filter(here) };
}
