// Keeps the Quests app usable without signal on the festival grounds.
// Pages: network first, the last copy when offline. Static files: cache first.
// Clips filmed offline wait in IndexedDB (see src/lib/outbox.ts), not here.
const CACHE = "fq-v1";
const STATIC = /^\/(_next\/static|media)\/|\.(?:woff2?|png|jpe?g|webp|svg|ico|css|js)$/;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  ),
);

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/dashboard") || /\.(mp4|mov|webm)$/.test(url.pathname)) return;

  if (STATIC.test(url.pathname)) {
    e.respondWith(
      caches.open(CACHE).then(async (c) => {
        const hit = await c.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok && res.status === 200) c.put(req, res.clone());
        return res;
      }),
    );
    return;
  }

  if (req.mode === "navigate" || req.headers.get("RSC") === "1") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(async () => {
          const c = await caches.open(CACHE);
          return (
            (await c.match(req)) ||
            (await c.match(url.pathname)) ||
            (req.mode === "navigate" ? await c.match("/app/quests") : undefined) ||
            Response.error()
          );
        }),
    );
  }
});

// The app asks to keep a fresh copy of the pages someone may open offline (quests, profile).
self.addEventListener("message", (e) => {
  if (e.data?.type !== "warm") return;
  e.waitUntil(
    caches.open(CACHE).then((c) =>
      Promise.all(
        (e.data.urls || []).map((u) =>
          fetch(u, { credentials: "include" })
            .then((r) => r.ok && c.put(u, r))
            .catch(() => {}),
        ),
      ),
    ),
  );
});
