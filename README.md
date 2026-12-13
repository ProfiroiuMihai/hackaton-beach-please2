# Festival Dares (Hackstage)

Festival app module where sponsors write the clips they want, the crowd films them as quests, AI checks every clip, cuts promo variants and tests them on the crowd before posting.

- `/app` — the festival phone app (mobile first). New **Dares** tab, camera, points, leaderboard, vote feed, personal film.
- `/dashboard` — organizer and sponsor view: brief → mission, AI triage of the whole archive, AI clip check ("Vine seara"), promo cuts + live votes, sponsor report.

- `mobile/` — the same phone app in React Native (Expo), to install on a phone. It talks to this web app through `/api/mobile`. See `mobile/README.md`.

## Run

```bash
pnpm install
pnpm dev
```

Needs `.env.local` (see `.env.example`). AI goes through OpenRouter (Claude Opus 5.5) unless `ANTHROPIC_API_KEY` is set. `AI_DEMO_MODE=true` gives canned AI answers with no network.

## Data

Everything lives in the `quests` schema of the shared Supabase project (nothing in `public`). Clips are in the `quest-clips` storage bucket.

- `supabase/migrations/20261211140000_quests_schema.sql` — tables
- `supabase/seed.sql` — invented brand "Breeze", 3 quests, rewards, 18 demo people (wipes the schema first)
- `pnpm seed:clips <folder> [--reset]` — uploads prepared clips as approved. File names pick the quest: `apus-01.mp4`, `piramida-02.mov`, `toast-03.mp4`
- `pnpm triage:real [--all]` — Claude reads every clip in the database (scene, the brand's key elements per frame, risks, quality) and saves the reads to `src/lib/triage-real.json`, so `/dashboard/triage` opens with them. New clips can also be read live from that page.
- `scripts/make-demo-clips.sh` — placeholder clips (gradients) until real footage exists
- `node --env-file=.env.local scripts/fetch-freepik.mjs [clips|festival|covers]` — re-downloads the Freepik stock media (quest clips into `demo-clips/`, festival footage + quest covers into `public/media/freepik/`) from the ids listed in the script; needs `FREEPIK_API_KEY` and ffmpeg

## Demo path

1. Dashboard → Brief nou: write the brief, AI makes the mission, publish.
   Dashboard → Triere AI: the funnel from ~25k simulated uploads to what is ready to post, what each brand looks for, and the real clips sorted into lanes by Claude's read.
2. Jurors scan the QR (dashboard home) → join → film → "+80 puncte, în verificare".
3. Dashboard → Verificare AI → "Vine seara": AI accepts / rejects with a reason.
4. Dashboard → Promo & test → "Montează 3 variante"; jurors vote in the app; the winner moves live.
5. Dashboard → Raport; each juror opens Profil → Filmul tău.

"Resetează demo-ul" on the dashboard home removes everything the audience created and keeps the prepared data.

`/app/demo` logs you in as Alex, a ready-made account: crew "Gașca de pe Dig" (5 people, code DEMO), dares done alone and with the crew, 340 confirmed points and 120 waiting for the evening check. Each visit puts the account back as it was (`src/lib/demo-account.ts`). `?next=/app/quests/crew` opens the crew page instead of the profile.

Phone cameras need HTTPS (deploy to Vercel). On plain http the app falls back to the phone's own camera app.

## Install on a phone (testers)

`/app` is an installable web app: no store, no download link. Open the public (Vercel) address on the phone, then:

- **iPhone (Safari):** Share → Add to Home Screen.
- **Android (Chrome):** menu ⋮ → Install app (or the install banner).

It opens full screen from its own icon. On iPhone the installed app keeps its own login, so testers join again inside it. Icons are in `public/icons/` and `src/app/apple-icon.png`, the install settings in `src/app/manifest.ts`.
