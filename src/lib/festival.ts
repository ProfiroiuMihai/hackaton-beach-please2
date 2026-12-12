// Static festival content for the non-Dares tabs.
// Media in /public/media/bp comes from beach-please.ro (the festival's own assets, demo use only).

export const FESTIVAL = {
  name: "Beach, Please!",
  dates: "7–11 July 2027",
  place: "Nibiru, Costinești",
  tagline: "The world's largest hip-hop festival",
};

// The 2027 line-up as shown in the app. Lil Uzi Vert, Yeat, Swae Lee and Trippie Redd are the real
// 2027 announcements (photos from beach-please.ro). Every other act is invented for the demo, with a
// Freepik stock photo (public/media/freepik/artists, ids in scripts/fetch-freepik.mjs). Set times are demo times.
export type Artist = { name: string; photo: string; real?: boolean; genre: string; from: string; bio: string };

const A = (name: string, slug: string, genre: string, from: string, bio: string): Artist => ({
  name,
  photo: `/media/freepik/artists/${slug}.jpg`,
  genre,
  from,
  bio,
});

export const artists: Artist[] = [
  { name: "Lil Uzi Vert", photo: "/media/bp/lineup/lil-uzi-vert.webp", real: true, genre: "Rap", from: "Philadelphia, US", bio: "Primul nume mare anunțat pentru 2027. Închide seara a doua pe Main Stage." },
  { name: "Yeat", photo: "/media/bp/lineup/yeat.webp", real: true, genre: "Rage rap", from: "Portland, US", bio: "Revine la Beach, Please! după show-ul care a umplut plaja în 2026." },
  { name: "Swae Lee", photo: "/media/bp/lineup/swae-lee.webp", real: true, genre: "Hip-hop, R&B", from: "Tupelo, US", bio: "Refrene pe care le cântă toată plaja. Setul de la apus, pe Main Stage." },
  { name: "Trippie Redd", photo: "/media/bp/lineup/trippie-redd.webp", real: true, genre: "Rap, rock", from: "Canton, US", bio: "Seara a doua, chiar înainte de Lil Uzi Vert." },
  A("Blvck Sand", "blvck-sand", "Trap", "București", "Headliner-ul primei seri. Bass greu, lumini roșii, mosh pit."),
  A("Mamba Coast", "mamba-coast", "Drill", "Londra, UK", "Prima dată în România. Închide sâmbăta pe Main Stage."),
  A("Raza", "raza", "Pop-rap", "Cluj-Napoca", "Închide festivalul, duminică noaptea, cu artificii."),
  A("Nova Wave", "nova-wave", "Afrobeats", "Paris, FR", "Deschide Main Stage-ul în seara a doua."),
  A("Luna Rosa", "luna-rosa", "Latin trap", "Madrid, ES", "Setul de miezul nopții de pe Beach Stage."),
  A("DJ Saltwater", "dj-saltwater", "House", "Constanța", "Primele beat-uri ale serii, cu picioarele în nisip."),
  A("Echo Dunes", "echo-dunes", "Techno", "Berlin, DE", "Setul de după concerte, până răsare soarele."),
  A("Kid Lagună", "kid-laguna", "Rap", "Mangalia", "Băiatul de la mare care a ajuns pe Main Stage."),
  A("Mara Vibe", "mara-vibe", "R&B", "Iași", "Voce caldă la apus, pe Beach Stage."),
  A("Tavi Neon", "tavi-neon", "Hyperpop", "Timișoara", "Lumini neon, beat-uri rapide, public care sare."),
  A("Sora Blaze", "sora-blaze", "Rap", "Milano, IT", "Cea mai energică prezență de pe Beach Stage."),
  A("Zefir", "zefir", "Lo-fi, house", "Brașov", "Deschide seara a treia pe nisip."),
  A("Lady Ozon", "lady-ozon", "Dancehall", "Kingston, JM", "Dancehall la malul mării, pe Main Stage."),
  A("Nisip Gang", "nisip-gang", "Trap", "Constanța", "Gașca locală care umple Beach Stage-ul."),
  A("Kaya Moon", "kaya-moon", "Afro-house", "Lisabona, PT", "Set de miezul nopții, cu percuție live."),
  A("Golden Hour Club", "golden-hour-club", "Disco house", "Amsterdam, NL", "Apusul de duminică, pe Beach Stage."),
];

export const artistOf = (name: string) => artists.find((a) => a.name === name);

export const headliners = ["Lil Uzi Vert", "Yeat", "Swae Lee", "Trippie Redd"].map((n) => ({ artist: n, photo: artistOf(n)!.photo }));

export type Slot = { artist: string; stage: string; time: string; day: number; photo?: string };

// Day 1 = Wed 7 July ... day 5 = Sun 11 July. Times after midnight belong to the night before.
export const DAYS = [
  { day: 1, label: "Miercuri", date: "7 July" },
  { day: 2, label: "Joi", date: "8 July" },
  { day: 3, label: "Vineri", date: "9 July" },
  { day: 4, label: "Sâmbătă", date: "10 July" },
  { day: 5, label: "Duminică", date: "11 July" },
];

// The demo runs as the night of day 2 (see TONIGHT).
export const TONIGHT = 2;

export const program: Slot[] = (
  [
    [1, "Beach Stage", "18:00", "Mara Vibe"],
    [1, "Main Stage", "19:30", "Kid Lagună"],
    [1, "Main Stage", "21:00", "Tavi Neon"],
    [1, "Beach Stage", "22:30", "Sora Blaze"],
    [1, "Main Stage", "00:00", "Blvck Sand"],
    [2, "Beach Stage", "17:30", "DJ Saltwater"],
    [2, "Main Stage", "19:00", "Nova Wave"],
    [2, "Main Stage", "20:30", "Swae Lee"],
    [2, "Beach Stage", "22:00", "Luna Rosa"],
    [2, "Main Stage", "23:30", "Trippie Redd"],
    [2, "Main Stage", "01:00", "Lil Uzi Vert"],
    [2, "Beach Stage", "02:30", "Echo Dunes"],
    [3, "Beach Stage", "18:00", "Zefir"],
    [3, "Main Stage", "19:30", "Lady Ozon"],
    [3, "Beach Stage", "21:00", "Nisip Gang"],
    [3, "Main Stage", "23:30", "Yeat"],
    [3, "Beach Stage", "01:30", "Kaya Moon"],
    [4, "Beach Stage", "18:30", "Golden Hour Club"],
    [4, "Main Stage", "20:00", "Kid Lagună"],
    [4, "Beach Stage", "22:00", "Sora Blaze"],
    [4, "Main Stage", "00:00", "Mamba Coast"],
    [5, "Beach Stage", "18:00", "Mara Vibe"],
    [5, "Main Stage", "19:30", "Tavi Neon"],
    [5, "Beach Stage", "21:30", "Echo Dunes"],
    [5, "Main Stage", "23:30", "Raza"],
  ] as const
).map(([day, stage, time, artist]) => ({ day, stage, time, artist, photo: artistOf(artist)?.photo }));

// Tonight's sets, in order (Home, the night map and the crew pick use these).
export const lineup: Slot[] = program.filter((s) => s.day === TONIGHT);

// "Acum pe scenă" on Home.
export const nowPlaying = lineup[2];

export const news = [
  {
    date: "11 DEC, 2026",
    title: "🎬 Dares e live în aplicație",
    body: "Fă dares de la sponsori, ia premiul pe loc și primește la final filmul tău de festival.",
    image: "/media/bp/news/flames.webp",
    href: "/app/quests",
  },
  {
    date: "LINE-UP 2027",
    title: "🔥 Lil Uzi Vert vine la Beach, Please! 2027",
    body: "Primul nume mare pentru ediția 2027, alături de Yeat, Swae Lee și Trippie Redd.",
    image: "/media/bp/news/stage-day.webp",
    href: "/app/lineup",
  },
  {
    date: "10 NOV, 2026",
    title: "🗺️ Harta festivalului",
    body: "Scenele, standurile sponsorilor și zonele unde se fac dares, toate pe hartă.",
    image: "/media/bp/news/fireworks.webp",
    href: "/app/map",
  },
];

export const stories = [
  { name: "DJ Moon", from: "🇺🇸 United States", video: "/media/bp/stories/djmoon.mp4", poster: "/media/bp/stories/djmoon.webp" },
  { name: "Liam", from: "🇮🇪 Ireland", video: "/media/bp/stories/liam.mp4", poster: "/media/bp/stories/liam.webp" },
  { name: "Chloe & Jack", from: "🇬🇧 United Kingdom", video: "/media/bp/stories/uk-couple.mp4", poster: "/media/bp/stories/uk-couple.webp" },
  { name: "Yanis", from: "🇫🇷 France", video: "/media/bp/stories/france.mp4", poster: "/media/bp/stories/france.webp" },
  { name: "Ollie", from: "🇬🇧 United Kingdom", video: "/media/bp/stories/uk-friends.mp4", poster: "/media/bp/stories/uk-friends.webp" },
  { name: "Alessio", from: "🇮🇹 Italy", video: "/media/bp/stories/alessio.mp4", poster: "/media/bp/stories/alessio.webp" },
];

// Freepik stock footage (see public/media/freepik/manifest.json for ids and titles).
export const festivalClips = [
  { label: "Main Stage", video: "/media/freepik/confetti-stage-lights.mp4", poster: "/media/freepik/confetti-stage-lights.jpg" },
  { label: "Apus pe plajă", video: "/media/freepik/sunset-crowd-aerial.mp4", poster: "/media/freepik/sunset-crowd-aerial.jpg" },
  { label: "Confetti", video: "/media/freepik/friends-confetti-sunset.mp4", poster: "/media/freepik/friends-confetti-sunset.jpg" },
  { label: "Artificii", video: "/media/freepik/fireworks-crowd.mp4", poster: "/media/freepik/fireworks-crowd.jpg" },
  { label: "Mâinile sus", video: "/media/freepik/hands-up.mp4", poster: "/media/freepik/hands-up.jpg" },
];

// Quest cover photo: the one saved on the quest (target.cover), else the prepared photo for its code.
// Every quest made in the dashboard gets a cover when it is published.
const COVERS: Record<string, string> = {
  apus: "/media/freepik/quests/apus.jpg",
  piramida: "/media/freepik/quests/piramida.jpg",
  toast: "/media/freepik/quests/toast.jpg",
  lidl: "/media/freepik/quests/lidl.jpg",
  val: "/media/freepik/quests/val.jpg",
  takis: "/media/freepik/quests/takis.jpg",
  bt: "/media/freepik/quests/bt.jpg",
  emag: "/media/freepik/quests/emag.jpg",
  kissfm: "/media/freepik/quests/kissfm.jpg",
  "5togo": "/media/freepik/quests/5togo.jpg",
  uzi: "/media/bp/lineup/lil-uzi-vert.webp",
  trippie: "/media/bp/lineup/trippie-redd.webp",
  swae: "/media/bp/lineup/swae-lee.webp",
  yeat: "/media/bp/lineup/yeat.webp",
};
// Crowd photos for a challenge that has no photo of its own yet (same one each time for the same challenge).
const FALLBACK = [
  "/media/freepik/friends-confetti-sunset.jpg",
  "/media/freepik/hands-up.jpg",
  "/media/freepik/confetti-crowd.jpg",
  "/media/freepik/sunset-crowd-aerial.jpg",
  "/media/freepik/fireworks-crowd.jpg",
];
type Coverable = { id?: string; code?: string | null; title?: string; target?: { cover?: string } | null } | null | undefined;
export const questCover = (q: Coverable): string => {
  const own = q?.target?.cover ?? (q?.code ? COVERS[q.code] : undefined);
  if (own) return own;
  const key = q?.id ?? q?.title ?? "";
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) | 0;
  return FALLBACK[Math.abs(h) % FALLBACK.length];
};

// Photos a new challenge can get when it is published, with the words that point to each.
// Chosen once at publish time and saved on the quest (no AI call, no image generation).
const COVER_LIBRARY: { file: string; words: string[] }[] = [
  { file: "/media/freepik/quests/apus.jpg", words: ["apus", "soare", "sunset", "golden"] },
  { file: "/media/freepik/quests/piramida-gascii.jpg", words: ["piramid", "umeri"] },
  { file: "/media/freepik/quests/piramida.jpg", words: ["spate", "cursa", "cursă", "alerg", "fug"] },
  { file: "/media/freepik/quests/toast.jpg", words: ["ciocn", "doz", "cheers", "toast", "suc", "răcor", "bautur", "băutur"] },
  { file: "/media/freepik/quests/val.jpg", words: ["val", "mulțime", "multime", "mâinile", "mainile", "sari", "sări"] },
  { file: "/media/freepik/quests/takis.jpg", words: ["picant", "gust", "chips", "snack", "mânc", "manc"] },
  { file: "/media/freepik/quests/bt.jpg", words: ["mașin", "masin", "drum", "parcar"] },
  { file: "/media/freepik/quests/emag.jpg", words: ["rucsac", "bagaj", "geant"] },
  { file: "/media/freepik/quests/kissfm.jpg", words: ["cânt", "cant", "dedica", "piesă", "piesa", "radio", "karaoke"] },
  { file: "/media/freepik/quests/5togo.jpg", words: ["cafea", "dimineaț", "dimineat", "camping", "cort"] },
  { file: "/media/freepik/quests/lidl.jpg", words: ["cumpăr", "cumpar", "magazin", "coș", "cos", "sacoș"] },
];

export function pickCover(text: string) {
  const t = text.toLowerCase();
  let best = { file: "/media/freepik/friends-confetti-sunset.jpg", hits: 0 };
  for (const c of COVER_LIBRARY) {
    const hits = c.words.filter((w) => t.includes(w)).length;
    if (hits > best.hits) best = { file: c.file, hits };
  }
  return best.file;
}

export const tickerItems = ["Dares e live", "Fă un dare", "Ia premiul pe loc", "Filmul tău de festival", "7–11 July 2027"];

// Who gets the prize. Being early only matters when a quest has a set number of prizes (target.prizes);
// everywhere else anyone who does it gets it, so the app never says "be first".
export function prizeRule(q: { reward: string | null; target?: { prizes?: number } | null }, people: number) {
  if (!q.reward) return null;
  const n = q.target?.prizes;
  if (!n) return { limited: false, left: null, short: "Premiu pentru toți", line: "Îl primește oricine face dare-ul, nu contează când." };
  const left = Math.max(0, n - people);
  return {
    limited: true,
    left,
    short: left ? `Mai sunt ${left} premii` : "Premiile s-au dat",
    line: left ? `Doar primii ${n} primesc premiul · mai sunt ${left}.` : `S-au dat toate cele ${n} de premii. Punctele le primești oricum.`,
  };
}

// The grand prize, when the sponsor picks the best clip(s) by hand.
export function bestPrize(q: { target?: { best?: { prize: string; winners: number; picked?: string[] } } | null; brand?: { name: string; is_festival?: boolean } | null }) {
  const b = q.target?.best;
  if (!b) return null;
  const who = q.brand && !q.brand.is_festival ? q.brand.name : "Festivalul";
  const picked = b.picked ?? [];
  const which = b.winners === 1 ? "cel mai bun clip" : `cele mai bune ${b.winners} clipuri`;
  return {
    prize: b.prize,
    winners: b.winners,
    picked,
    who,
    line: picked.length ? `${who} a ales ${picked.length === 1 ? "câștigătorul" : `${picked.length} câștigători`}.` : `${who} alege ${which}. Contează cât de bun e clipul, nu cât de repede îl faci.`,
  };
}

// What a dare gives you: the prize everyone who does it gets (reward), or, when there is none, the
// grand prize the sponsor gives the best clip. Every live dare has one of the two.
// The photo is the prize itself when we have one, else the dare's own cover.
const PRIZE_PHOTOS: Record<string, string> = {
  lidl: "/media/freepik/rewards/slapi.jpg",
  apus: "/media/freepik/rewards/powerbank.jpg",
  piramida: "/media/freepik/rewards/fastlane.jpg",
  takis: "/media/freepik/rewards/takis.jpg",
  emag: "/media/freepik/rewards/emag.jpg",
  "5togo": "/media/freepik/rewards/coffee.jpg",
  val: "/media/freepik/rewards/vip.jpg",
  yeat: "/media/freepik/rewards/vip.jpg",
};
type Prizeable = {
  id?: string;
  code?: string | null;
  title?: string;
  reward: string | null;
  target?: { cover?: string; prizes?: number; best?: { prize: string; winners: number } } | null;
};
export type DarePrize = { title: string; photo: string; kind: "all" | "limited" | "best"; tag: string };
export function darePrize(q: Prizeable): DarePrize | null {
  const best = q.target?.best;
  // Asides like "(cât ține stocul)" are dropped: the card says only what you get.
  const raw = (q.reward ?? best?.prize)?.replace(/\s*\([^)]*\)/g, "").trim();
  if (!raw) return null;
  const title = raw[0].toUpperCase() + raw.slice(1);
  const n = q.target?.prizes;
  const kind = q.reward ? (n ? "limited" : "all") : "best";
  const tag = kind === "best" ? (best!.winners === 1 ? "Cel mai tare clip" : `Top ${best!.winners} clipuri`) : kind === "limited" ? `Primii ${n}` : "Pentru toți";
  return { title, photo: (q.code && PRIZE_PHOTOS[q.code]) || questCover(q), kind, tag };
}

// Where a dare happens on the festival map: the zone saved on it, else a guess from its place text.
// null = anywhere on the grounds.
const ZONE_WORDS: [string, string[]][] = [
  ["coca-cola", ["coca-cola", "coca cola"]],
  ["main", ["main stage", "scena mare"]],
  ["beach", ["beach stage", "toată plaja"]],
  ["nord", ["plaja de nord", "nord"]],
  ["food", ["food", "mâncare", "lidl"]],
  ["camping", ["camping", "cort"]],
  ["vip", ["vip"]],
  ["intrare", ["intrare", "parcare"]],
];
export function dareZone(target: { zone?: string; zone_id?: string } | null | undefined): string | null {
  if (target?.zone_id) return target.zone_id;
  const t = (target?.zone ?? "").toLowerCase();
  if (!t || t.includes("oriunde")) return null;
  return ZONE_WORDS.find(([, words]) => words.some((w) => t.includes(w)))?.[0] ?? null;
}
