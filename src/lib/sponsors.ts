// Sponsor-facing copy and helpers that are safe on both server and client.
// The brands are real Beach, Please! partners (beach-please.ro/partners); the quests,
// prizes and numbers built on them are simulated for the hackathon demo.
import { questCover } from "./festival";

export const DEMO_NOTE =
  "Prototip de hackathon: sponsorii sunt parteneri reali ai Beach, Please!, dar misiunile, premiile și cifrele de aici sunt simulate.";

// Every quest has a photo now (its own, or a crowd photo): see questCover in festival.ts.
export const questCoverAny = questCover;

// One example brief per sponsor, written the way that brand would ask for content.
export const BRIEF_EXAMPLES: Record<string, string> = {
  lidl: "Vrem 100 de clipuri cu prieteni care își fac cumpărăturile de festival la magazinul Lidl din Costinești, sacoșa Lidl la vedere. Până diseară la 22:00.",
  "coca-cola": "Vrem 40 de clipuri cu prieteni care ciocnesc o Coca-Cola rece între concerte, logo-ul spre cameră. Fără alcool în cadru.",
  orange: "Vrem 30 de clipuri cu gașca la apus, cu brățara sau steagul Orange în cadru. Până la 21:00.",
  takis: "Vrem 40 de clipuri cu reacțiile gaștii la Takis Fuego, punga la vedere. Distracție, fără să forțăm pe nimeni.",
  bt: "Vrem clipuri cu gășci de 5 care au venit cu mașina plină, lângă mașină, cu brățările la vedere. Doar 18+.",
  emag: "Vrem 60 de clipuri amuzante cu ce au oamenii în rucsac la festival. Fără acte sau carduri la vedere.",
  "kiss-fm": "Vrem 50 de dedicații scurte de la festival pentru emisiunea de mâine dimineață.",
  "5-to-go": "Vrem 80 de selfie-uri de dimineață cu paharul 5 to go, după noaptea de festival.",
  festival: "Vrem momente mari de gașcă pe plajă pentru promo-ul de mâine dimineață: cât mai mulți oameni în cadru.",
};
export const briefExample = (slug?: string, name?: string) =>
  (slug && BRIEF_EXAMPLES[slug]) || `Vrem 30 de clipuri cu apusul și gașca, cu ${name ?? "brandul"} în cadru, până diseară la 21:00. Fără scena în cadru.`;

// Daily raffle: every approved clip is one ticket.
export const RAFFLE = { prize: "Telefon OPPO Reno", brand: "OPPO", color: "#1BA784", at: "23:00", where: "pe ecranul de la Main Stage" };
// Daily crew prize: the top crew at closing time.
export const CREW_PRIZE = { prize: "masă VIP la Main Stage pentru toată gașca", at: "04:00" };

// Voucher shown at the sponsor's stand. Deterministic: same person + prize = same code.
export function voucherCode(brandSlug: string, personCode: string | null | undefined, cost: number) {
  const tag = brandSlug.replace(/[^a-z0-9]/gi, "").slice(0, 3).toUpperCase().padEnd(3, "X");
  return `${tag}-${(personCode ?? "DEMO").toUpperCase()}-${cost}`;
}
