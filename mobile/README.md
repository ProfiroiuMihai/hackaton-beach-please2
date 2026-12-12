# Festival Quests — phone app (React Native)

The festival phone app (`/app` on the web) as a React Native app you install on a phone. Built with Expo SDK 58 and Expo Router. The organizer and sponsor dashboard stays on the web, unchanged.

The app has no database keys of its own. It calls the web app's `/api/mobile` (`src/app/api/mobile/[...path]/route.ts`), which runs the same data functions and server actions as the web pages. The phone sends who is signed in as an `x-fq-participant` header; `src/proxy.ts` turns it into the web app's cookie for that route only.

## Run it on your phone (development)

1. In the repo root, start the web app: `pnpm dev` (port 3000, needs `.env.local`).
2. In `mobile/`: `npm install`, then `npx expo start`.
3. Install **Expo Go** on the phone and scan the QR code from the terminal. Phone and computer must be on the same Wi‑Fi; the app finds the server on the same computer that serves the app.

Everything the app uses (camera, video, location, gallery, files) is in Expo Go, so no native build is needed to try it.

## Install it as a real app

1. Deploy this branch of the web app (it adds `/api/mobile`).
2. Set the server address for the build: `EXPO_PUBLIC_API_URL=https://<your deployment>` (in `mobile/.env`, or as an Expo environment variable).
3. Build:
   - Android APK to install directly: `npx eas-cli@latest build --profile preview --platform android`
   - iPhone: `npx eas-cli@latest build --profile preview --platform ios` (needs an Apple Developer account; the phone must be registered for ad hoc installs), or `--profile production` and TestFlight.

## Where each web page went

| Web (`src/app/app/…`) | App (`mobile/src/app/…`) |
| --- | --- |
| `page.tsx` (Home) | `(tabs)/index.tsx` |
| `lineup/page.tsx` | `(tabs)/lineup.tsx` |
| `quests/page.tsx` | `(tabs)/quests/index.tsx` |
| `quests/[id]/page.tsx` + `capture.tsx` | `(tabs)/quests/[id].tsx` + `components/capture.tsx` |
| `quests/feed/page.tsx` | `(tabs)/quests/feed.tsx` |
| `quests/crew/…` | `(tabs)/quests/crew/…` |
| `map/page.tsx` | `(tabs)/map.tsx` |
| `me/page.tsx` | `(tabs)/me/index.tsx` |
| `film/page.tsx` | `(tabs)/me/film.tsx` |
| `vote/page.tsx` | `(tabs)/vote.tsx` |
| `friend/[code]`, `u/[code]` | `(tabs)/friend/[code].tsx`, `(tabs)/u/[code].tsx` |
| `join/page.tsx` | `join.tsx` |

Shared logic copied from the web app: `src/lib/types.ts`, `festival.ts`, `format.ts` (web `ui.ts`), `venue.ts`. Offline clips wait in the app's documents folder (`src/lib/outbox.ts`) and upload on their own when there is signal (`src/lib/net.tsx`).

## Checks

```bash
npx tsc --noEmit
npx expo lint
npx expo-doctor
```
