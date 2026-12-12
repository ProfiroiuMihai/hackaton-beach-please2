import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { MissionDraft, Precheck, Quest, Verdict } from "./types";

// Claude through the official SDK. With ANTHROPIC_API_KEY set it talks to Anthropic
// directly; otherwise it goes through OpenRouter's Anthropic-compatible endpoint.
const direct = Boolean(process.env.ANTHROPIC_API_KEY);
const viaOpenRouter = !direct && Boolean(process.env.OPENROUTER_API_KEY);
export const aiEnabled = process.env.AI_DEMO_MODE !== "true" && (direct || viaOpenRouter);

// Everything runs on Haiku 5.5: cheap enough to check every clip the moment it lands
// (missions, clip checks, promo cuts and the in-app answers).
const MODEL = direct ? "claude-haiku-5-5" : "anthropic/claude-haiku-5.5";
export const AI_MODEL_NAME = "Claude Haiku 5.5";

const client = direct
  ? new Anthropic()
  : new Anthropic({ baseURL: "https://openrouter.ai/api", apiKey: null, authToken: process.env.OPENROUTER_API_KEY ?? "" });

type Schema = Record<string, unknown>;

async function askJSON<T>(content: Anthropic.ContentBlockParam[], schema: Schema, system: string, fast = false): Promise<T> {
  const base = {
    model: MODEL,
    max_tokens: fast ? 1500 : 4000,
    system: `${system}\n\nScrie în română corectă, mereu cu diacritice (ă, â, î, ș, ț).`,
    output_config: { effort: "low" as const, format: { type: "json_schema" as const, schema } },
    messages: [{ role: "user" as const, content }],
  };
  // Haiku has no server-side refusal fallback, so this is the plain call.
  const res = await client.messages.create(base);
  if (res.stop_reason === "refusal") throw new Error("AI-ul a refuzat cererea");
  const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("");
  return JSON.parse(text) as T;
}

const str = { type: "string" };
const obj = (properties: Record<string, unknown>) => ({
  type: "object",
  additionalProperties: false,
  required: Object.keys(properties),
  properties,
});

// ---------- 1. Sponsor brief → mission ----------

const missionSchema = obj({
  title: str,
  description: str,
  must_show: str,
  verify_rules: obj({ theme: str, brand: str, avoid: { type: "array", items: str } }),
  target: obj({ min_age: { type: "integer" }, zone: str, why: str }),
  points: { type: "integer" },
  reward: str,
  clips_wanted: { type: "integer" },
  deadline_hours: { type: "integer" },
  emoji: str,
  crew_min: { type: "integer" },
});

export async function draftMission(brief: string, brandName: string): Promise<MissionDraft> {
  if (!aiEnabled) return demoMission(brief, brandName);
  return askJSON<MissionDraft>(
    [{ type: "text", text: `Brand: ${brandName}\nBrief-ul brandului:\n"""${brief}"""` }],
    missionSchema,
    `Ești producătorul de conținut al unui festival de muzică pe plajă din România (Gen Z, 16-30 ani).
Un sponsor îți scrie ce clipuri vrea. Transformă cererea într-un dare (o provocare scurtă de filmat) pentru aplicația festivalului. În texte spune „dare”, niciodată „misiune”.
- title: 2-4 cuvinte, catchy, în română.
- description: 1-2 propoziții pe tonul publicului (tu, gașcă, fără corporatisme). Spune exact ce filmează și cât (max 15 secunde). Fără dans solo, fără nimic periculos.
- must_show: regula de verificare într-o propoziție (ce trebuie să se vadă în cadru).
- verify_rules: theme (ce scenă), brand (ce element de brand trebuie să apară, sau "" dacă nu e cazul), avoid (2-3 lucruri de evitat: scena cu artistul în prim-plan, străini în prim-plan, minori pentru branduri 18+ etc.).
- target: min_age (18 dacă e băutură/energizant/alcool, altfel 16), zone (unde e publicul potrivit pe festival), why (cui o trimitem și de ce, o propoziție).
- points: 50-150 după efort. reward: o recompensă mică din stocul brandului.
- clips_wanted: numărul cerut în brief (sau 30). deadline_hours: din brief (sau 6). emoji: unul singur.
- crew_min: câți oameni trebuie să fie în clip, doar 1, 2, 5 sau 10. 1 dacă merge și singur; 2 pentru „cu un prieten”; 5 pentru „gașca”, „cu prietenii”; 10 doar pentru ceva mare (val, cor, toată plaja). Toți cei din clip primesc punctele, deci dares de gașcă aduc mai mulți oameni în cadru.`,
  ).then((d) => ({ ...d, crew_min: [1, 2, 5, 10].reduce((a, b) => (Math.abs(b - (d.crew_min ?? 1)) < Math.abs(a - (d.crew_min ?? 1)) ? b : a), 1) }));
}

function demoMission(brief: string, brandName: string): MissionDraft {
  const wanted = Number(brief.match(/(\d+)\s*(de\s*)?clipuri/)?.[1] ?? 30);
  return {
    title: "Apus cu gașca",
    description: `Prinde apusul cu toată gașca și ${brandName} la vedere. Max 15 secunde, fără scena în cadru.`,
    must_show: `Elementul ${brandName} se vede clar în cadru`,
    verify_rules: { theme: "apus pe plajă cu prietenii", brand: `${brandName} vizibil`, avoid: ["scena în prim-plan", "străini în prim-plan"] },
    target: { min_age: 18, zone: "Plaja de Nord", why: "18+, fără artist favorit pe scenă în următoarea oră, aproape de plajă" },
    points: 80,
    reward: `Un ${brandName} gratis la stand`,
    clips_wanted: wanted,
    deadline_hours: 6,
    emoji: "🌅",
    crew_min: /gașc|prieten/i.test(brief) ? 3 : 1,
  };
}

// ---------- 2. Clip check from 3 frames ----------

const check = obj({ ok: { type: "boolean" }, note: str });
const verdictSchema = obj({
  accepted: { type: "boolean" },
  score: { type: "integer" },
  summary: str,
  reason: { type: ["string", "null"] },
  checks: obj({ theme: check, quality: check, brand: check, safety: check }),
});

export async function verifyClip(quest: Quest, frameUrls: string[]): Promise<Verdict> {
  if (!aiEnabled) return demoVerdict(quest, frameUrls.length);
  const rules = quest.verify_rules ?? {};
  const v = await askJSON<Verdict>(
    [
      ...frameUrls.map((url) => ({ type: "image" as const, source: { type: "url" as const, url } })),
      {
        type: "text",
        text: `Dare-ul: "${quest.title}" — ${quest.description}
Trebuie să se vadă: ${quest.must_show ?? "-"}
Tema: ${rules.theme ?? "-"}
Brand în cadru: ${rules.brand || "nu e necesar"}
De evitat: ${(rules.avoid ?? []).join(", ") || "-"}

Ai 3 cadre din același clip (început, mijloc, final). Verifică clipul.`,
      },
    ],
    verdictSchema,
    `Verifici clipuri filmate de participanți la un festival, pentru promo-ul unui sponsor.
Patru verificări, fiecare cu ok true/false și o notă scurtă în română:
- theme: se vede tema dare-ului?
- quality: cadru clar, lumină ok, nu e blurat / negru / degetul pe cameră?
- brand: dacă dare-ul cere un element de brand, se vede? Dacă nu cere, ok=true.
- safety: nimic periculos, nud, violent, minori în situații nepotrivite, alcool pentru brand fără alcool?
accepted = toate patru ok. score 0-100 = cât de bun e pentru o reclamă.
summary: ce se vede, o propoziție scurtă.
reason: dacă e respins, motivul pentru participant, o propoziție prietenoasă și concretă (ex: "Logo-ul Coca-Cola nu se vede în cadru."). Dacă e acceptat, null.
Fii strict pe brand și pe temă: un cadru gol, un ecran negru sau o imagine abstractă nu trec.`,
  );
  return { ...v, score: Math.max(0, Math.min(100, v.score)), audio_replaced: true };
}

function demoVerdict(quest: Quest, frames: number): Verdict {
  const ok = frames > 0 && Math.random() > 0.2;
  const yes = (note: string) => ({ ok: true, note });
  return {
    accepted: ok,
    score: ok ? 70 + Math.floor(Math.random() * 25) : 30,
    summary: ok ? "Gașca pe plajă, cadrul e clar" : "Elementul cerut nu apare",
    reason: ok ? null : `${quest.must_show ?? "Elementul cerut"}: nu apare în cadru.`,
    checks: {
      theme: yes("Tema se vede"),
      quality: yes("Cadru stabil"),
      brand: ok ? yes("Brandul apare") : { ok: false, note: "Nu apare în cadru" },
      safety: yes("Nimic nepotrivit"),
    },
    audio_replaced: true,
  };
}

// ---------- 3. Promo variants from approved clips ----------

export type PromoPlan = { variants: { label: string; hook: string; caption: string; style: string; clip_ids: string[] }[] };

const promoSchema = obj({
  variants: {
    type: "array",
    items: obj({ label: str, hook: str, caption: str, style: str, clip_ids: { type: "array", items: str } }),
  },
});

export async function planPromos(
  brandName: string,
  clips: { id: string; quest: string; summary: string; score: number }[],
): Promise<PromoPlan> {
  if (!aiEnabled || clips.length === 0) return demoPromos(clips, brandName);
  const plan = await askJSON<PromoPlan>(
    [
      {
        type: "text",
        text: `Brand: ${brandName}\nClipuri aprobate (id | dare | ce se vede | scor):\n${clips
          .map((c) => `${c.id} | ${c.quest} | ${c.summary} | ${c.score}`)
          .join("\n")}`,
      },
    ],
    promoSchema,
    `Ești editorul de promo al festivalului. Din clipurile aprobate faci 3 variante de promo vertical de 15-20 de secunde pentru TikTok/Reels.
Fiecare variantă are alt unghi: A = energic (cut-uri rapide), B = emoțional (apus, prietenie), C = amuzant / surprinzător.
- label: "A", "B" sau "C".
- hook: textul de pe ecran din prima secundă, max 6 cuvinte, în română, pe tonul Gen Z.
- caption: descrierea postării, o propoziție + 2 hashtag-uri.
- style: "energic", "emoțional" sau "amuzant".
- clip_ids: 4-6 id-uri din listă, în ordinea montajului, cele mai bune pentru unghiul ales. Folosește doar id-uri din listă.`,
  );
  const known = new Set(clips.map((c) => c.id));
  return {
    variants: plan.variants.slice(0, 3).map((v) => ({ ...v, clip_ids: v.clip_ids.filter((id) => known.has(id)) })),
  };
}

function demoPromos(clips: { id: string }[], brandName = "Beach, Please!"): PromoPlan {
  const tag = `#${brandName.replace(/[^\p{L}\p{N}]/gu, "")}`;
  const ids = clips.map((c) => c.id);
  const pick = (offset: number) => ids.filter((_, i) => (i + offset) % 2 === 0).slice(0, 6);
  return {
    variants: [
      { label: "A", hook: "Vara asta nu se repetă", caption: `Cea mai tare seară de pe plajă #BeachPlease ${tag}`, style: "energic", clip_ids: pick(0) },
      { label: "B", hook: "Apusul ăsta, cu ei", caption: `Gașca, marea, apusul #BeachPlease ${tag}`, style: "emoțional", clip_ids: pick(1) },
      { label: "C", hook: "POV: ai venit doar pt muzică", caption: `Și ai plecat cu prieteni noi #BeachPlease ${tag}`, style: "amuzant", clip_ids: ids.slice(0, 5) },
    ],
  };
}

// ---------- 4. In the phone app (Haiku) ----------

const strs = { type: "array", items: str };

// Crew name ideas from the people in it.
export async function crewNames(names: string[]): Promise<string[]> {
  const fallback = ["Cortul Fericirii", "Nisip în Pantofi", "Sarmale pe Plajă", "Gașca de la Val", "Apus & Co"];
  if (!aiEnabled) return fallback;
  try {
    const r = await askJSON<{ names: string[] }>(
      [{ type: "text", text: `Oamenii din gașcă: ${names.join(", ") || "încă nu știm"}` }],
      obj({ names: strs }),
      `Propune 5 nume de gașcă pentru un grup de prieteni la un festival hip-hop pe plajă în România.
Amuzante, scurte (1-3 cuvinte), în română sau română-engleză cum vorbesc tinerii, fără vulgarități.
Joacă-te cu plaja, cortul, marea, noaptea, căldura, mâncarea de festival, inside jokes de gașcă.
Cel mult UNUL dintre cele 5 nume poate conține un prenume din listă. Fiecare nume diferit ca stil.`,
      true,
    );
    return r.names.slice(0, 5);
  } catch {
    return fallback;
  }
}

// "Cum iese bine": three short tips per quest.
export async function questTips(quest: Quest): Promise<string[]> {
  const fallback = ["Filmează pe verticală, cu telefonul stabil.", `Asigură-te că se vede: ${quest.must_show ?? "tema dare-ului"}.`, "Lumina din spatele tău, nu din spatele lor."];
  if (!aiEnabled) return fallback;
  try {
    const r = await askJSON<{ tips: string[] }>(
      [{ type: "text", text: `Dare-ul: ${quest.title} — ${quest.description}\nTrebuie să se vadă: ${quest.must_show ?? "-"}\nOameni minim: ${quest.crew_min}` }],
      obj({ tips: strs }),
      `Dai 3 sfaturi scurte (max 12 cuvinte fiecare) ca un clip de 10-15 secunde filmat cu telefonul să treacă verificarea și să arate bine.
Concrete (unghi, lumină, cine stă unde, momentul), pe tonul unui prieten, în română. Fără emoji.`,
      true,
    );
    return r.tips.slice(0, 3);
  } catch {
    return fallback;
  }
}

// "Ce facem acum?" for a crew.
export async function crewPick(input: {
  size: number;
  time: string;
  nextSets: string[];
  quests: { id: string; title: string; crew_min: number; points: number; done: boolean; zone?: string }[];
}): Promise<{ quest_id: string; line: string }> {
  const doable = input.quests.filter((q) => q.crew_min <= Math.max(1, input.size) && !q.done);
  const best = (doable.length ? doable : input.quests).sort((a, b) => b.points - a.points)[0];
  const fallback = { quest_id: best?.id ?? "", line: `Sunteți ${input.size}: ${best?.title ?? "alegeți un dare"} e cea mai bună acum.` };
  if (!aiEnabled || !best) return fallback;
  try {
    const r = await askJSON<{ quest_id: string; line: string }>(
      [
        {
          type: "text",
          text: `Ora: ${input.time}. Câți sunt în gașcă: ${input.size}.
Urmează pe scene: ${input.nextSets.join("; ")}.
Dares (id | titlu | minim oameni | puncte | făcut deja | zona):
${input.quests.map((q) => `${q.id} | ${q.title} | ${q.crew_min} | ${q.points} | ${q.done ? "da" : "nu"} | ${q.zone ?? "-"}`).join("\n")}`,
        },
      ],
      obj({ quest_id: str, line: str }),
      `Ești prietenul care știe festivalul. Alege UN dare pe care gașca îl poate face ACUM (au destui oameni, nu l-au făcut încă) și spune de ce într-o propoziție scurtă (max 18 cuvinte), cu ora sau concertul următor dacă ajută. Română, pe tonul lor. Spune „dare”, niciodată „misiune”.`,
      true,
    );
    return input.quests.some((q) => q.id === r.quest_id) ? r : fallback;
  } catch {
    return fallback;
  }
}

// Instant look at a clip on the phone, before it is sent. Frames come as data URLs.
export async function precheckClip(quest: Quest, frames: string[], people: number): Promise<Precheck> {
  const fallback: Precheck = {
    ok: true,
    checks: [
      { label: quest.must_show ?? "Tema dare-ului", ok: true },
      { label: "Cadru clar", ok: true },
    ],
    tip: "Arată bine. Seara îl verificăm definitiv.",
  };
  if (!aiEnabled || !frames.length) return fallback;
  const images = frames.slice(0, 3).flatMap((f) => {
    const m = f.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
    return m ? [{ type: "image" as const, source: { type: "base64" as const, media_type: m[1] as "image/jpeg", data: m[2] } }] : [];
  });
  try {
    const r = await askJSON<Precheck>(
      [
        ...images,
        {
          type: "text",
          text: `Dare-ul: ${quest.title} — ${quest.description}
Trebuie să se vadă: ${quest.must_show ?? "-"}
Oameni ceruți: minim ${quest.crew_min}. Participantul zice că sunt ${people} în clip.
3 cadre din clip (început, mijloc, final).`,
        },
      ],
      obj({ ok: { type: "boolean" }, checks: { type: "array", items: obj({ label: str, ok: { type: "boolean" } }) }, tip: str }),
      `Te uiți rapid pe un clip înainte să fie trimis, ca participantul să-l poată reface pe loc dacă nu trece.
checks: 3 verificări scurte (max 5 cuvinte eticheta): elementul cerut în cadru, numărul de oameni / tema, cadru clar.
ok = toate trec. tip: o propoziție prietenoasă: dacă nu trece, exact ce să refacă; dacă trece, un compliment scurt.
Un cadru negru, gol sau abstract nu trece. Română.`,
      true,
    );
    return { ok: r.ok && r.checks.every((c) => c.ok), checks: r.checks.slice(0, 4), tip: r.tip };
  } catch {
    return fallback;
  }
}

// Title and line for someone's aftermovie.
export async function nightStory(input: { name: string; km: number; places: string[]; concerts: string[]; clips: number }) {
  const fallback = {
    title: `Noaptea lui ${input.name}`,
    line: `${input.km.toFixed(1).replace(".", ",")} km, ${input.places.length} locuri${input.concerts.length ? `, ${input.concerts.join(", ")}` : ""}.`,
  };
  if (!aiEnabled) return fallback;
  try {
    const story = await askJSON<{ title: string; line: string }>(
      [{ type: "text", text: JSON.stringify(input) }],
      obj({ title: str, line: str }),
      `Scrii titlul (2-4 cuvinte, fără "aftermovie", fără numele festivalului) și o propoziție (max 16 cuvinte) pentru filmul personal al cuiva de la Beach, Please!, din datele nopții lui. Ton cald și amuzant, cum vorbesc tinerii (nu scrie „Gen Z”). Scrie distanța exact ca în date, cu virgulă (ex: 7,8 km). Folosește concertele și locurile reale din date, fără să inventezi.`,
      true,
    );
    // Haiku sometimes slips the festival name into the title; the page already says it.
    if (/beach,? please|aftermovie/i.test(story.title) || story.title.split(/\s+/).length > 5) story.title = fallback.title;
    return story;
  } catch {
    return fallback;
  }
}

// ---------- Chat with the in-app agents ----------

const CHAT_RULES = `Ești un agent în aplicația Beach, Please! Dares, la festivalul de la Nibiru, Costinești.
Răspunzi scurt: 1-3 propoziții, cel mult 60 de cuvinte. Vorbești pe „tu”, natural și cald, ca un prieten care știe festivalul.
Spune „dare” și „dares”, niciodată „misiune”.
Folosește doar informațiile despre festival de mai jos. Dacă nu știi ceva, spune sincer și trimite omul la un om de la staff. Nu inventa premii, ore, prețuri sau locuri.
Fără markdown: fără titluri, fără bold, fără liste lungi. Poți folosi un emoji.
La urgențe (cineva e rău, s-a rănit sau s-a pierdut) spune să sune la 112 și să ceară ajutor oricui de la staff.
Scrie în română corectă, mereu cu diacritice (ă, â, î, ș, ț).`;

export async function agentReply(persona: string, festival: string, history: { role: "user" | "assistant"; text: string }[]) {
  if (!aiEnabled) return "Sunt pe pauză acum. Până revin, vezi tab-ul Dares: fiecare dare are premiul scris mare.";
  try {
    const res = await client.messages.create({
      model: MODEL,
      max_tokens: 2000,
      // Rules and persona first, the festival facts last: the whole prefix is reused between messages.
      system: [
        { type: "text", text: `${CHAT_RULES}\n\n${persona}` },
        { type: "text", text: festival, cache_control: { type: "ephemeral" } },
      ],
      output_config: { effort: "low" },
      messages: history.map((m) => ({ role: m.role, content: m.text })),
    });
    if (res.stop_reason === "refusal") return "La asta nu te pot ajuta. Întreabă-mă ceva despre festival.";
    const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
    return text || "N-am prins. Mai zi o dată?";
  } catch {
    return "N-am semnal acum. Mai încearcă în câteva secunde.";
  }
}
