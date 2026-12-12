// Re-fetch the Freepik demo media from the ids below.
//   node --env-file=.env.local scripts/fetch-freepik.mjs            (everything)
//   node --env-file=.env.local scripts/fetch-freepik.mjs clips      (or: festival, covers, artists, rewards, people)
// - clips    → demo-clips/*.mp4 (then: pnpm seed:clips demo-clips --reset)
// - festival → public/media/freepik/*.mp4 + posters + manifest.json
// - covers   → public/media/freepik/quests/*.jpg
// - artists  → public/media/freepik/artists/*.jpg
// - rewards  → public/media/freepik/rewards/*.jpg
// - people   → public/media/freepik/people/*.jpg + crews/*.jpg (then: node --env-file=.env.local scripts/seed-demo-photos.mjs)
// Needs FREEPIK_API_KEY and ffmpeg. Every download counts against the Freepik API plan, so the
// originals (4K, large) are cached outside the repo in FREEPIK_CACHE (default <tmp>/freepik-originals).

import { spawnSync } from "node:child_process";
import { createWriteStream, existsSync, mkdirSync, renameSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

const API = "https://api.freepik.com/v1";
const KEY = process.env.FREEPIK_API_KEY;
const CACHE = process.env.FREEPIK_CACHE ?? join(tmpdir(), "freepik-originals");
const CLIP_DIR = "demo-clips";
const MEDIA_DIR = "public/media/freepik";

// Quest clips. The file name picks the quest (see seed-clips.mjs).
// `start` (seconds into the original) pins the cut; without it the liveliest stretch is used.
const CLIPS = [
  { file: "apus-01.mp4", id: 5448068 }, // Friends watching sunset on the beach
  { file: "apus-02.mp4", id: 7225991 }, // Silhouetted friends celebrating on a beach at sunset
  { file: "apus-03.mp4", id: 4830834 }, // Friends having fun at the beach
  { file: "apus-04.mp4", id: 9710988 }, // Friends dancing with sparklers at sunset
  { file: "apus-05.mp4", id: 8414322 }, // Group of friends dancing on the beach at sunset
  { file: "apus-06.mp4", id: 6316814 }, // Two friends at sunset on the beach
  { file: "apus-07.mp4", id: 8900792 }, // Friends taking a selfie at sunset
  { file: "apus-08.mp4", id: 9861095 }, // Friends running through the surf at sunset
  // No real beach human-pyramid footage exists on Freepik: these are group piggyback / stunt clips.
  { file: "piramida-01.mp4", id: 9701551 },
  { file: "piramida-02.mp4", id: 9693544 },
  { file: "piramida-03.mp4", id: 7338218 },
  { file: "piramida-04.mp4", id: 6294015 },
  { file: "piramida-05.mp4", id: 4830879 },
  // No beer, no real brand logos.
  { file: "toast-01.mp4", id: 8027034 }, // Cold unbranded cans splashed with water (5783679 dropped: dark, no toast)
  { file: "toast-02.mp4", id: 9676343 },
  { file: "toast-03.mp4", id: 7458412 },
  { file: "toast-04.mp4", id: 6799711 },
  { file: "toast-05.mp4", id: 11019122 },
  { file: "toast-06.mp4", id: 6806735 },
];

// Festival footage for the app UI. use: hero | background | card
const FESTIVAL = [
  { file: "stage-fireworks.mp4", id: 6739206, use: "hero" }, // Concert at night, fireworks over the stage
  { file: "confetti-stage-lights.mp4", id: 9916853, use: "hero" }, // Crowd cheering, confetti and stage lights
  { file: "confetti-crowd.mp4", id: 9916348, use: "background" }, // Confetti falling over the crowd
  { file: "fireworks-crowd.mp4", id: 7468402, use: "background" }, // Red fireworks over a cheering crowd
  { file: "sunset-crowd-aerial.mp4", id: 7103525, use: "card" }, // Aerial: festival crowd at sunset
  { file: "friends-confetti-sunset.mp4", id: 8236776, use: "card" }, // Friends cheering in confetti at sunset
  { file: "main-stage-night.mp4", id: 7535378, use: "card" }, // Main stage at night, phone-filmed feel
  { file: "hands-up.mp4", id: 9718263, use: "card" }, // Hands up in the crowd at night
];

// Quest cover photos (landscape 1200x800).
const COVERS = [
  { file: "quests/apus.jpg", id: 104950972 }, // Friends jumping on the beach at sunset
  { file: "quests/piramida.jpg", id: 26409845 }, // Piggyback race in the surf
  { file: "quests/toast.jpg", id: 49780525 }, // Friends clinking unbranded soda cans and juice
  { file: "quests/lidl.jpg", id: 175572233 }, // Two friends waving from a supermarket aisle with a cart
  { file: "quests/val.jpg", id: 278590842 }, // Big group jumping arms-up on the beach
  { file: "quests/takis.jpg", id: 30042787 }, // Friends eating street food at a block party with bunting
  { file: "quests/bt.jpg", id: 426799872 }, // Friends in an open-top 4x4, two standing up and waving
  { file: "quests/emag.jpg", id: 415974247 }, // Backpack, camera, phone and clothes laid out on the floor
  { file: "quests/kissfm.jpg", id: 9901615 }, // Two friends in headphones, eyes closed, enjoying music outdoors
  { file: "quests/5togo.jpg", id: 435144213 }, // Two friends with metal mugs at their tent
  // No beach human pyramid on Freepik: friends stacked in a pyramid on grass, white background.
  { file: "quests/piramida-gascii.jpg", id: 424206128 },
];

// Prize photos (900x600), one per reward. Slugs match REWARD_PHOTOS in mobile/src/lib/festival.ts.
const REWARDS = [
  { slug: "coffee", id: 221252585 }, // Two friends walking with coffee to go
  { slug: "takis", id: 379073866 }, // Hands full of crisps
  { slug: "powerbank", id: 31936078 }, // Young woman outdoors with phone and headphones
  { slug: "fastlane", id: 355021634 }, // Festival wristband, crowd behind
  { slug: "slapi", id: 123717323 }, // Couple in flip-flops on the sand
  { slug: "emag", id: 428567981 }, // Woman opening a delivery box
  { slug: "adidasi", id: 434145458 }, // Friends' sneakers and a skateboard
  { slug: "cazare", id: 137443037 }, // Friends at their tents, festival camping
  { slug: "vip", id: 429639939 }, // Friends toasting in a bar
  { slug: "bilet", id: 361391130 }, // Colourful wristband at a summer festival
  { slug: "ochelari", id: 144655322 }, // Friends in sunglasses taking a selfie on the beach
];

// Faces for the demo people (480x480) and photos for the demo gangs (1200x800). Slugs are the
// names without diacritics; scripts/seed-demo-photos.mjs uploads them as profile and gang photos.
const PEOPLE = [
  { slug: "ilinca", id: 103016941 },
  { slug: "alexia", id: 27684669 },
  { slug: "carla", id: 227349637 },
  { slug: "irina", id: 27893695 },
  { slug: "sara", id: 1859313 },
  { slug: "daria", id: 35067767 },
  { slug: "ioana", id: 30144291 },
  { slug: "mara", id: 112214082 },
  { slug: "bianca", id: 86295501 },
  { slug: "tudor", id: 267696601 },
  { slug: "luca", id: 127168036 },
  { slug: "paul", id: 110051877 },
  { slug: "andrei", id: 99918127 },
  { slug: "mihnea", id: 50303444 },
  { slug: "sebi", id: 18272935 },
  { slug: "vlad", id: 49385735 },
  { slug: "radu", id: 418222195 },
  { slug: "matei", id: 119870722 },
];
const CREWS = [
  { slug: "cortul-7", id: 2948589 }, // Friends taking a selfie at their tents (no drinks: the app has under-18s)
  { slug: "nisip-in-pantofi", id: 3963956 }, // Four friends waving on the beach
  { slug: "sarmale-pe-plaja", id: 32260665 }, // Friends laughing on a picnic blanket on the beach
  { slug: "duo-dinamita", id: 41374218 }, // Two friends dancing at a festival
];

// Invented line-up portraits (900x1200). Slugs match `artists` in mobile/src/lib/festival.ts.
// `y` moves the crop when the face is off-centre (0 = keep the top, 1 = keep the bottom).
const ARTISTS = [
  { slug: "blvck-sand", id: 136695222 }, // Man in a leather jacket and shutter shades, red smoke
  { slug: "mamba-coast", id: 16695264 }, // Young man in a dark hood, studio portrait
  { slug: "raza", id: 27741371 }, // Young man in a leather jacket under a curtain of lights
  { slug: "nova-wave", id: 15958358 }, // Singer in an orange suit on stage, LED wall behind
  { slug: "luna-rosa", id: 26670770 }, // Woman in a hoodie with a chain, pink and purple light
  { slug: "dj-saltwater", id: 428912682 }, // DJ in a cap at the decks by the water at sunset
  { slug: "echo-dunes", id: 4899277 }, // DJ in headphones, red and green lights, dark club
  { slug: "kid-laguna", id: 2556517 }, // Young man singing into a mic, spotlight and smoke
  { slug: "mara-vibe", id: 124082133 }, // Woman singing at the mic stand in warm orange light
  { slug: "tavi-neon", id: 22771747 }, // Young man in a leather jacket, neon pink and blue light
  { slug: "sora-blaze", id: 416989688 }, // Woman in a cap crouching with a mic, red smoke
  { slug: "zefir", id: 157281325, y: 0 }, // DJ at a turntable outdoors, greenery behind
  { slug: "lady-ozon", id: 434892840 }, // Woman with curly hair singing into a mic, close-up
  { slug: "nisip-gang", id: 10227735 }, // Two rappers in caps and gold chains, wall of stage bulbs
  { slug: "kaya-moon", id: 60192506 }, // Woman singing at her DJ set on a club stage
  { slug: "golden-hour-club", id: 32471233 }, // Two women at the decks on a rooftop in golden light
];

let downloads = 0;

async function api(path) {
  const r = await fetch(`${API}${path}`, { headers: { "x-freepik-api-key": KEY } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${path}: HTTP ${r.status} ${j.message ?? JSON.stringify(j).slice(0, 200)}`);
  return j.data;
}

// Downloads the original once; later runs reuse the cached copy.
async function original(kind, id) {
  mkdirSync(CACHE, { recursive: true });
  const ext = kind === "video" ? ".mov" : ".jpg";
  const dest = join(CACHE, `${kind}-${id}${ext}`);
  if (existsSync(dest) && statSync(dest).size > 0) return dest;
  const path = kind === "video" ? `/videos/${id}/download` : `/resources/${id}/download?image_size=large`;
  const { url } = await api(path);
  downloads++;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`download ${id}: HTTP ${r.status}`);
  await pipeline(Readable.fromWeb(r.body), createWriteStream(`${dest}.part`));
  renameSync(`${dest}.part`, dest);
  return dest;
}

function run(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`${cmd} failed: ${r.stderr.slice(-800)}`);
  return r;
}

function duration(src) {
  return Number(run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", src]).stdout.trim());
}

// Start of the `len`-second window with the most movement (mean frame difference).
function liveliest(src, len) {
  const total = duration(src);
  if (total <= len + 0.6) return 0;
  const r = run("ffmpeg", [
    "-hide_banner", "-i", src, "-an",
    "-vf", "fps=5,scale=128:-2,tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG",
    "-f", "null", "-",
  ]);
  const samples = [];
  let t = null;
  for (const line of r.stderr.split("\n")) {
    const pts = line.match(/pts_time:([\d.]+)/);
    if (pts) t = Number(pts[1]);
    const y = line.match(/lavfi\.signalstats\.YAVG=([\d.]+)/);
    if (y && t !== null) samples.push([t, Number(y[1])]);
  }
  let best = 0.3;
  let bestScore = -1;
  for (let s = 0.3; s + len <= total - 0.3; s += 0.2) {
    const win = samples.filter(([at]) => at >= s && at < s + len);
    const score = win.reduce((a, [, v]) => a + v, 0) / Math.max(1, win.length);
    if (score > bestScore) [best, bestScore] = [s, score];
  }
  return Math.round(best * 10) / 10;
}

function cutVertical(src, out, start, len) {
  run("ffmpeg", [
    "-hide_banner", "-loglevel", "error", "-y", "-ss", String(start), "-t", String(len), "-i", src, "-an",
    "-vf", "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,setsar=1,fps=30",
    // Capped bitrate keeps confetti/fireworks shots near 1-3 MB, light enough for phones on festival data.
    "-c:v", "libx264", "-preset", "slow", "-crf", "24", "-maxrate", "2500k", "-bufsize", "5000k",
    "-pix_fmt", "yuv420p", "-movflags", "+faststart", out,
  ]);
}

function poster(video, out) {
  run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-ss", String(duration(video) / 2), "-i", video,
    "-frames:v", "1", "-vf", "scale=720:-2", "-q:v", "4", out]);
}

const kb = (f) => `${Math.round(statSync(f).size / 1024)} KB`;

async function clips() {
  mkdirSync(CLIP_DIR, { recursive: true });
  for (const c of CLIPS) {
    const src = await original("video", c.id);
    const len = Math.min(7, duration(src));
    const start = c.start ?? liveliest(src, len);
    const out = join(CLIP_DIR, c.file);
    cutVertical(src, out, start, len);
    console.log(`✓ ${out}  ${c.id}  from ${start}s  ${kb(out)}`);
  }
}

async function festival() {
  mkdirSync(MEDIA_DIR, { recursive: true });
  const manifest = [];
  for (const f of FESTIVAL) {
    const src = await original("video", f.id);
    const info = await api(`/videos/${f.id}`);
    const len = Math.min(f.len ?? 9, duration(src));
    const start = f.start ?? liveliest(src, len);
    const out = join(MEDIA_DIR, f.file);
    const posterFile = f.file.replace(/\.mp4$/, ".jpg");
    cutVertical(src, out, start, len);
    poster(out, join(MEDIA_DIR, posterFile));
    manifest.push({ file: `/media/freepik/${f.file}`, poster: `/media/freepik/${posterFile}`, freepik_id: f.id, title: info.name, use: f.use });
    console.log(`✓ ${out}  ${f.id}  from ${start}s  ${kb(out)}`);
  }
  writeFileSync(join(MEDIA_DIR, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
}

async function covers() {
  mkdirSync(join(MEDIA_DIR, "quests"), { recursive: true });
  for (const c of COVERS) {
    const src = await original("photo", c.id);
    const out = join(MEDIA_DIR, c.file);
    run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", src,
      "-vf", "scale=1200:800:force_original_aspect_ratio=increase,crop=1200:800,setsar=1", "-q:v", "4", out]);
    console.log(`✓ ${out}  ${c.id}  ${kb(out)}`);
  }
}

async function rewards() {
  mkdirSync(join(MEDIA_DIR, "rewards"), { recursive: true });
  for (const r of REWARDS) {
    const src = await original("photo", r.id);
    const out = join(MEDIA_DIR, "rewards", `${r.slug}.jpg`);
    run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", src,
      "-vf", "scale=900:600:force_original_aspect_ratio=increase,crop=900:600,setsar=1", "-q:v", "4", out]);
    console.log(`✓ ${out}  ${r.id}  ${kb(out)}`);
  }
}

async function people() {
  mkdirSync(join(MEDIA_DIR, "people"), { recursive: true });
  mkdirSync(join(MEDIA_DIR, "crews"), { recursive: true });
  for (const p of PEOPLE) {
    const src = await original("photo", p.id);
    const out = join(MEDIA_DIR, "people", `${p.slug}.jpg`);
    // Square from the top third, where the face is in a portrait.
    run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", src,
      "-vf", "scale=480:480:force_original_aspect_ratio=increase,crop=480:480:(iw-480)/2:(ih-480)*0.2,setsar=1", "-q:v", "4", out]);
    console.log(`✓ ${out}  ${p.id}  ${kb(out)}`);
  }
  for (const c of CREWS) {
    const src = await original("photo", c.id);
    const out = join(MEDIA_DIR, "crews", `${c.slug}.jpg`);
    run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", src,
      "-vf", "scale=1200:800:force_original_aspect_ratio=increase,crop=1200:800,setsar=1", "-q:v", "4", out]);
    console.log(`✓ ${out}  ${c.id}  ${kb(out)}`);
  }
}

// setsar=1 keeps the JPEG header sane: without it some files carried a negative pixel density
// and iPhone showed them as black boxes.
async function artists() {
  mkdirSync(join(MEDIA_DIR, "artists"), { recursive: true });
  for (const a of ARTISTS) {
    const src = await original("photo", a.id);
    const out = join(MEDIA_DIR, "artists", `${a.slug}.jpg`);
    run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", src,
      "-vf", `scale=900:1200:force_original_aspect_ratio=increase,crop=900:1200:(iw-900)/2:(ih-1200)*${a.y ?? 0.5},setsar=1`,
      "-q:v", "4", out]);
    console.log(`✓ ${out}  ${a.id}  ${kb(out)}`);
  }
}

if (!KEY) throw new Error("FREEPIK_API_KEY is not set (run with --env-file=.env.local)");
const want = process.argv.slice(2);
const all = want.length === 0;
if (all || want.includes("clips")) await clips();
if (all || want.includes("festival")) await festival();
if (all || want.includes("covers")) await covers();
if (all || want.includes("artists")) await artists();
if (all || want.includes("rewards")) await rewards();
if (all || want.includes("people")) await people();
console.log(`Done. New downloads from Freepik: ${downloads} (cache: ${CACHE})`);
