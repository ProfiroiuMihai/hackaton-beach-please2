// The AI read of one clip for the triage page: what is in it, which of the brand's key
// elements show up and in which frame, risks, quality, the best opening moment.
// No "server-only" import, so scripts/triage-real.ts can run it outside Next. It only reads
// secret env vars, so it is never useful in a browser bundle; keep it out of client components.
import Anthropic from "@anthropic-ai/sdk";
import type { ClipRead, KeyElement } from "./triage";

const direct = Boolean(process.env.ANTHROPIC_API_KEY);
const viaOpenRouter = !direct && Boolean(process.env.OPENROUTER_API_KEY);
export const readEnabled = process.env.AI_DEMO_MODE !== "true" && (direct || viaOpenRouter);
export const READ_MODEL = direct ? "claude-haiku-5-5" : "anthropic/claude-haiku-5.5";

let client: Anthropic | null = null;
const getClient = () =>
  (client ??= direct
    ? new Anthropic()
    : new Anthropic({ baseURL: "https://openrouter.ai/api", apiKey: null, authToken: process.env.OPENROUTER_API_KEY ?? "" }));

const str = { type: "string" };
const int = { type: "integer" };
const bool = { type: "boolean" };
const obj = (properties: Record<string, unknown>) => ({ type: "object", additionalProperties: false, required: Object.keys(properties), properties });
const list = (items: unknown) => ({ type: "array", items });

const schema = obj({
  scene: str,
  frames: list(str),
  tags: list(str),
  people: int,
  elements: list(obj({ name: str, found: bool, frame: { type: ["integer", "null"] }, note: str })),
  risks: list(obj({ label: str, blocker: bool })),
  quality: obj({ light: int, sharpness: int, framing: int }),
  hook: str,
  use: str,
  score: int,
});

const SYSTEM = `Lucrezi în echipa de conținut a unui festival de muzică pe plajă din România. Publicul trimite zeci de mii de clipuri pentru dares-urile sponsorilor (provocări scurte de filmat); tu le citești pe toate, ca echipa să se uite doar la ce merită.
Primești 3 cadre din același clip (început, mijloc, final), dare-ul și elementele cheie pe care le caută brandul.
- scene: ce se întâmplă, o propoziție concretă (cine, unde, ce fac).
- frames: exact 3 descrieri scurte, câte una pentru fiecare cadru, în ordine.
- tags: 4-7 etichete de 1-3 cuvinte despre ce se vede (loc, moment al zilei, câți oameni, obiecte, emoție).
- people: câți oameni se văd.
- elements: pentru fiecare element cheie, în aceeași ordine și cu exact același nume: found, frame (1, 2 sau 3, unde se vede cel mai bine; null dacă nu se vede), note (ce ai văzut sau ce lipsește, scurt). Fii strict: un produs fără logo sau ambalaj recunoscut nu e brandul; o culoare nu e un logo.
- risks: doar ce vezi efectiv: lucrurile de evitat din dare, artistul de pe scenă în prim-plan, fața unui străin în prim-plan, minori, alcool, acte sau carduri, numere de înmatriculare. blocker=true dacă din cauza lui clipul nu se poate posta deloc. Listă goală dacă nu e nimic.
- quality: 0-10 pentru lumină, claritate, încadrare.
- hook: cel mai bun moment pentru primele 2 secunde ale unui reel și în ce cadru e.
- use: cum l-ar folosi echipa de social, o propoziție (format, pentru cine). Dacă lipsește brandul, spune la ce e bun totuși.
- score 0-100: cât de bun e pentru o postare a brandului; fără elementele cheie ale brandului nu trece de 60.
Scrie în română corectă, cu diacritice (ă, â, î, ș, ț). Scurt și concret.`;

export type ReadMission = {
  title: string;
  description: string;
  brandName: string;
  elements: KeyElement[];
  avoid: string[];
};

export type ReadResult = { read: ClipRead; ms: number; inputTokens: number; outputTokens: number };

export async function readClip(m: ReadMission, frameUrls: string[]): Promise<ReadResult> {
  const t0 = Date.now();
  if (!readEnabled) return { read: demoRead(m), ms: 0, inputTokens: 0, outputTokens: 0 };
  const content: Anthropic.ContentBlockParam[] = [
    ...frameUrls.map((url) => ({ type: "image" as const, source: { type: "url" as const, url } })),
    {
      type: "text",
      text: `Dare-ul: "${m.title}" (${m.brandName}) — ${m.description}
Elementele cheie:
${m.elements.map((e, i) => `${i + 1}. ${e.name}${e.required ? " (obligatoriu)" : " (bonus)"}`).join("\n")}
De evitat: ${m.avoid.join(", ") || "-"}`,
    },
  ];
  const base = {
    model: READ_MODEL,
    max_tokens: 4000,
    system: SYSTEM,
    output_config: { effort: "low" as const, format: { type: "json_schema" as const, schema } },
    messages: [{ role: "user" as const, content }],
  };
  // Haiku has no server-side refusal fallback, so this is the plain call.
  const res = await getClient().messages.create(base);
  if (res.stop_reason === "refusal") throw new Error("AI-ul a refuzat cererea");
  const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("");
  return { read: clean(JSON.parse(text) as ClipRead, m.elements), ms: Date.now() - t0, inputTokens: res.usage.input_tokens, outputTokens: res.usage.output_tokens };
}

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(Number(n) || 0)));

// Keep the read in the shape the page expects, whatever the model returned at the edges.
function clean(r: ClipRead, elements: KeyElement[]): ClipRead {
  return {
    ...r,
    frames: r.frames.slice(0, 3),
    tags: r.tags.slice(0, 7),
    people: clamp(r.people, 0, 999),
    elements: elements.map((e, i) => {
      const got = r.elements.find((x) => x.name.trim().toLowerCase() === e.name.toLowerCase()) ?? r.elements[i];
      return { name: e.name, found: Boolean(got?.found), frame: got?.frame ? clamp(got.frame, 1, 3) : null, note: got?.note ?? "" };
    }),
    quality: { light: clamp(r.quality.light, 0, 10), sharpness: clamp(r.quality.sharpness, 0, 10), framing: clamp(r.quality.framing, 0, 10) },
    score: clamp(r.score, 0, 100),
  };
}

// With AI off (AI_DEMO_MODE=true or no key): a plausible read so the page still works offline.
function demoRead(m: ReadMission): ClipRead {
  return {
    scene: `Clip pentru „${m.title}”, citit în modul demo (fără AI).`,
    frames: ["Începutul clipului", "Mijlocul clipului", "Finalul clipului"],
    tags: ["mod demo", "plajă", "gașcă"],
    people: 3,
    elements: m.elements.map((e) => ({ name: e.name, found: true, frame: 2, note: "Mod demo: presupus vizibil" })),
    risks: [],
    quality: { light: 7, sharpness: 7, framing: 7 },
    hook: "Cadrul din mijloc",
    use: "Mod demo: pornește AI-ul ca să vezi citirea reală.",
    score: 78,
  };
}
