// AI triage of the festival's clip archive: what each brand looks for in a clip, how a
// clip read by the AI lands in a lane, and the festival-scale simulation the triage page
// shows. Pure functions, safe on server and client.

export type KeyElement = { name: string; required: boolean; brand?: boolean };

// What the AI reads out of one clip (3 frames).
export type ClipRead = {
  scene: string;
  frames: string[]; // what is in each frame: start, middle, end
  tags: string[];
  people: number;
  elements: { name: string; found: boolean; frame: number | null; note: string }[];
  risks: { label: string; blocker: boolean }[];
  quality: { light: number; sharpness: number; framing: number };
  hook: string;
  use: string;
  score: number;
};

export type Lane = "post" | "review" | "archive" | "drop";

export const LANES: Record<Lane, { label: string; hint: string; tone: string; bg: string; icon: string }> = {
  post: { label: "Gata de postat", hint: "Tot ce cere brandul se vede, fără riscuri, scor 80+", tone: "text-ok", bg: "bg-ok", icon: "✓" },
  review: { label: "De văzut de un om", hint: "Aproape: un risc mic sau un scor la limită", tone: "text-wait", bg: "bg-wait", icon: "?" },
  archive: { label: "Arhivă festival", hint: "Cadre bune, dar fără ce cere misiunea. Bune pentru promo-ul festivalului", tone: "text-text", bg: "bg-white/40", icon: "↓" },
  drop: { label: "Eliminate", hint: "Nu se pot folosi: calitate slabă, dubluri sau riscuri", tone: "text-bad", bg: "bg-bad", icon: "✗" },
};
export const LANE_ORDER: Lane[] = ["post", "review", "archive", "drop"];

export const POST_SCORE = 80;

// What each sponsor is really looking for in a clip, written from the mission's brief.
const KEY: Record<string, KeyElement[]> = {
  apus: [
    { name: "Apusul pe mare", required: true },
    { name: "Gașca în cadru (3+ oameni)", required: true },
    { name: "Brățara sau steagul Orange", required: true, brand: true },
    { name: "Fețe luminate de apus", required: false },
  ],
  piramida: [
    { name: "Două perechi în cursă", required: true },
    { name: "Cineva cărat în spate", required: true },
    { name: "Plaja și apa în cadru", required: false },
  ],
  toast: [
    { name: "Doză sau sticlă Coca-Cola", required: true, brand: true },
    { name: "Logo-ul spre cameră", required: true, brand: true },
    { name: "Ciocnit între prieteni", required: true },
    { name: "Filmat cu încetinitorul", required: false },
  ],
  lidl: [
    { name: "Doi prieteni în cadru", required: true },
    { name: "Sacoșa, bonul sau un produs Lidl", required: true, brand: true },
    { name: "Sacoșele ciocnite", required: false },
  ],
  val: [
    { name: "10+ oameni", required: true },
    { name: "Valul, unul după altul", required: true },
    { name: "Toți încap în cadru", required: false },
  ],
  takis: [
    { name: "Punga Takis Fuego", required: true, brand: true },
    { name: "Gașca mâncând", required: true },
    { name: "Reacția la iuțeală", required: false },
  ],
  bt: [
    { name: "5+ oameni lângă mașină", required: true },
    { name: "Brățările de festival", required: true, brand: true },
    { name: "Mașina în cadru", required: false },
  ],
  emag: [
    { name: "3 obiecte din rucsac, pe rând", required: true },
    { name: "Rucsacul în cadru", required: false },
    { name: "Un comentariu amuzant", required: false },
  ],
  kissfm: [
    { name: "Vorbește spre cameră", required: true },
    { name: "Fața se vede clar", required: true },
    { name: "Dedicație cu nume și piesă", required: false },
  ],
  "5togo": [
    { name: "Paharul 5 to go", required: true, brand: true },
    { name: "Fața ta lângă pahar", required: true },
    { name: "Lumină de dimineață", required: false },
  ],
};

type QuestLike = { code: string | null; must_show: string | null; verify_rules?: { theme?: string; brand?: string | null } | null };

// A mission made in the brief studio has no hand-written list: derive it from its rules.
export function keyElements(q: QuestLike): KeyElement[] {
  if (q.code && KEY[q.code]) return KEY[q.code];
  const out: KeyElement[] = [];
  if (q.verify_rules?.theme) out.push({ name: cap(q.verify_rules.theme), required: true });
  if (q.verify_rules?.brand) out.push({ name: cap(q.verify_rules.brand), required: true, brand: true });
  if (!out.length && q.must_show) out.push({ name: q.must_show, required: true });
  return out;
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// The AI reads; these rules decide. Same rules for every clip, so a lane is always explainable.
export function laneOf(read: ClipRead, elements: KeyElement[]): { lane: Lane; why: string } {
  const q = (read.quality.light + read.quality.sharpness + read.quality.framing) / 3;
  const blocker = read.risks.find((r) => r.blocker);
  if (blocker) return { lane: "drop", why: `Nu se poate posta: ${lower(blocker.label)}.` };
  if (q < 4) return { lane: "drop", why: "Calitate prea slabă: întunecat, mișcat sau încadrat greșit." };
  const missing = elements.filter((e) => e.required && !read.elements.find((x) => same(x.name, e.name))?.found);
  if (missing.length) {
    const list = missing.map((m) => lower(m.name)).join(", ");
    if (q >= 6) return { lane: "archive", why: `Cadre bune, dar lipsește: ${list}.` };
    return { lane: "drop", why: `Lipsește ${list}, iar calitatea nu ajunge pentru arhivă.` };
  }
  const soft = read.risks.filter((r) => !r.blocker);
  if (soft.length) return { lane: "review", why: `Tot ce cere brandul e acolo. De verificat: ${lower(soft[0].label)}.` };
  if (read.score < POST_SCORE) return { lane: "review", why: `Tot ce cere brandul e acolo, dar scorul e ${read.score} (pragul de postare e ${POST_SCORE}).` };
  return { lane: "post", why: `Tot ce cere brandul se vede, fără riscuri, scor ${read.score}.` };
}
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

// ---------- Festival-scale simulation ----------
// Three festival days of uploads, built from the real missions (their size, crew rules and
// what each brand asks for). Deterministic: the same missions always give the same numbers.

export type ScaleQuest = {
  id: string;
  code: string | null;
  title: string;
  emoji: string;
  brandName: string;
  brandColor: string;
  isFestival: boolean;
  wanted: number;
  crewMin: number;
  elements: KeyElement[];
};

export type Stage = { key: string; label: string; hint: string; kept: number; reasons: { label: string; n: number }[] };

export type QuestScale = {
  quest: ScaleQuest;
  uploads: number;
  lanes: Record<Lane, number>;
  elementRates: { name: string; required: boolean; brand: boolean; rate: number }[];
};

export type Archive = {
  days: number;
  uploads: number;
  people: number;
  stages: Stage[];
  lanes: Record<Lane, number>;
  perQuest: QuestScale[];
  seen: { label: string; n: number }[];
};

const REASONS: Record<string, [string, number][]> = {
  tech: [
    ["Mișcat sau neclar", 0.38],
    ["Prea întunecat", 0.27],
    ["Sub 3 secunde", 0.21],
    ["Degetul pe cameră, ecran negru", 0.14],
  ],
  unique: [
    ["Același moment, filmat de mai mulți", 0.81],
    ["Încărcat de două ori", 0.19],
  ],
  safe: [
    ["Artistul de pe scenă în prim-plan", 0.34],
    ["Fața unui străin în prim-plan", 0.26],
    ["Șters de autor", 0.16],
    ["Alcool în cadru", 0.15],
    ["Sub vârsta cerută de misiune", 0.09],
  ],
  brief: [
    ["Altceva decât cere misiunea", 0.57],
    ["Prea puțini oameni pentru misiune", 0.43],
  ],
  brand: [
    ["Produsul nu apare", 0.52],
    ["Logo întors sau tăiat", 0.36],
    ["Logo-ul unui concurent", 0.12],
  ],
  ready: [
    ["Început slab: nimic bun în primele 2 secunde", 0.46],
    ["Lumină plată", 0.29],
    ["Încadrare strâmbă", 0.25],
  ],
};

const STAGES: { key: string; label: string; hint: string }[] = [
  { key: "uploads", label: "Încărcate", hint: "Tot ce a urcat publicul în aplicație" },
  { key: "tech", label: "Se văd bine", hint: "Lumină, claritate, durată" },
  { key: "unique", label: "Unice", hint: "Din fiecare moment filmat de mai mulți, rămâne cel mai bun" },
  { key: "safe", label: "Sigure și cu drepturi", hint: "Fără artist pe scenă, străini, alcool sau minori" },
  { key: "brief", label: "Pe brief", hint: "Arată ce cere misiunea" },
  { key: "brand", label: "Brandul se vede", hint: "Produsul sau logo-ul, clar în cadru" },
  { key: "ready", label: "Gata de postat", hint: `Scor de postare ${POST_SCORE}+` },
];

// What the AI recognises in the clips, per mission: [tag, share of that mission's uploads].
const SEEN: Record<string, [string, number][]> = {
  apus: [["Apus pe mare", 0.71], ["Gașcă de 3+", 0.64], ["Plajă", 0.9], ["Brățară sau steag Orange", 0.33]],
  piramida: [["Plajă", 0.92], ["Gașcă de 3+", 0.58], ["Alergare, cursă", 0.61], ["Apă, valuri", 0.47]],
  toast: [["Doză sau sticlă Coca-Cola", 0.44], ["Ciocnit, toast", 0.52], ["Noapte, lumini de scenă", 0.38], ["Alcool în cadru", 0.07]],
  lidl: [["Sacoșă sau produs Lidl", 0.41], ["Doi prieteni", 0.66], ["Cumpărături", 0.39]],
  val: [["Plajă", 0.88], ["10+ oameni", 0.42], ["Mâini sus", 0.55]],
  takis: [["Pungă Takis", 0.46], ["Gașcă de 3+", 0.59], ["Mâncare", 0.62], ["Reacții, râsete", 0.48]],
  bt: [["Mașină", 0.57], ["Gașcă de 3+", 0.61], ["Brățări de festival", 0.36], ["Număr de înmatriculare", 0.18]],
  emag: [["Rucsac", 0.62], ["Obiecte arătate spre cameră", 0.55], ["Vorbește spre cameră", 0.41]],
  kissfm: [["Vorbește spre cameră", 0.78], ["Selfie", 0.64], ["Noapte, lumini de scenă", 0.33]],
  "5togo": [["Pahar de cafea", 0.58], ["Selfie", 0.71], ["Dimineață, camping", 0.49]],
};
const SEEN_ALL: [string, number][] = [
  ["Scena cu artistul", 0.11],
  ["Fețe clare spre cameră", 0.46],
];

export function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function simulateArchive(quests: ScaleQuest[]): Archive {
  const removed: Record<string, Map<string, number>> = {};
  for (const k of Object.keys(REASONS)) removed[k] = new Map();
  const kept: Record<string, number> = Object.fromEntries(STAGES.map((s) => [s.key, 0]));
  const lanes: Record<Lane, number> = { post: 0, review: 0, archive: 0, drop: 0 };
  const seen = new Map<string, number>();

  const perQuest = quests.map((quest) => {
    const r = rng(quest.code ?? quest.id);
    const span = (a: number, b: number) => a + (b - a) * r();
    const hasBrand = quest.elements.some((e) => e.brand);
    const brandStrict = quest.elements.filter((e) => e.brand).length > 1; // e.g. product AND logo to camera
    const rates: Record<string, number> = {
      tech: span(0.66, 0.74),
      unique: span(0.76, 0.82),
      safe: quest.code === "bt" ? 0.8 : quest.code === "toast" ? 0.83 : span(0.84, 0.88),
      brief: quest.crewMin >= 5 ? span(0.58, 0.64) : span(0.68, 0.74),
      brand: !hasBrand ? 1 : brandStrict ? span(0.44, 0.5) : span(0.55, 0.65),
      ready: span(0.2, 0.26),
    };
    const uploads = Math.round(quest.wanted * span(44, 62));
    let n = uploads;
    kept.uploads += n;
    const at: Record<string, number> = { uploads: n };
    for (const key of ["tech", "unique", "safe", "brief", "brand", "ready"]) {
      const next = Math.round(n * rates[key]);
      const gone = n - next;
      for (const [label, share] of REASONS[key]) removed[key].set(label, (removed[key].get(label) ?? 0) + Math.round(gone * share));
      n = next;
      at[key] = n;
      kept[key] += n;
    }
    const post = at.ready;
    const review = Math.round((at.brand - at.ready) * span(0.22, 0.3));
    const archive = Math.round((at.safe - at.brand) * span(0.5, 0.6));
    const q: QuestScale = {
      quest,
      uploads,
      lanes: { post, review, archive, drop: uploads - post - review - archive },
      // How often each key element shows up in the clips that are on brief.
      elementRates: quest.elements.map((e, i) => ({
        name: e.name,
        required: e.required,
        brand: Boolean(e.brand),
        rate: e.brand ? (i % 2 ? span(0.4, 0.5) : span(0.55, 0.68)) : e.required ? span(0.72, 0.9) : span(0.25, 0.5),
      })),
    };
    for (const l of LANE_ORDER) lanes[l] += q.lanes[l];
    for (const [label, p] of [...(SEEN[quest.code ?? ""] ?? []), ...SEEN_ALL]) seen.set(label, (seen.get(label) ?? 0) + Math.round(uploads * p * span(0.9, 1.1)));
    return q;
  });

  const stages: Stage[] = STAGES.map((s) => ({
    ...s,
    kept: kept[s.key],
    reasons: s.key === "uploads" ? [] : [...removed[s.key].entries()].map(([label, n]) => ({ label, n })).sort((a, b) => b.n - a.n),
  }));
  const uploads = kept.uploads;
  return {
    days: 3,
    uploads,
    people: Math.round(uploads / 3.4),
    stages,
    lanes,
    perQuest,
    seen: [...seen.entries()].map(([label, n]) => ({ label, n })).sort((a, b) => b.n - a.n),
  };
}

// Seconds a person spends deciding on one clip (watch it, check the brief, tag it).
export const HUMAN_SECONDS_PER_CLIP = 20;

export const num = (n: number) => new Intl.NumberFormat("ro-RO").format(Math.round(n));
export const pct = (x: number) => `${Math.round(x * 100)}%`;
// Romanian counts: "1 oră", "6 ore", "24.723 de clipuri" ("de" when the last two digits are 00 or 20-99).
export function ro(n: number, one: string, many: string) {
  const r = Math.round(n);
  if (r === 1) return `1 ${one}`;
  return `${num(r)} ${r > 0 && (r % 100 === 0 || r % 100 >= 20) ? "de " : ""}${many}`;
}

// Claude API list price, USD per million tokens. Haiku 5.5 reads every upload, as on the clips below.
export const PRICE = { haiku: { in: 0.1, out: 0.5 } };
export const PARALLEL_READS = 50;

export function aiCost(archive: Archive, tokens: { in: number; out: number }) {
  const per = (p: { in: number; out: number }) => (tokens.in * p.in + tokens.out * p.out) / 1e6;
  const firstPass = archive.uploads;
  const deepRead = archive.stages.find((s) => s.key === "unique")?.kept ?? archive.uploads;
  const total = firstPass * per(PRICE.haiku);
  return { total, perClip: total / Math.max(1, archive.uploads), deepRead };
}

export const usd = (n: number) => `$${n >= 100 ? num(n) : n.toFixed(n < 1 ? 3 : 2).replace(".", ",")}`;
