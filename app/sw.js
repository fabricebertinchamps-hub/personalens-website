// Persona Lens service worker.
// Its job is to make the app installable ("Add to Home screen" / "Install app")
// and to open instantly. It never serves a stale app: the page always comes
// from the network first, and only falls back to the last copy when offline.
// API calls (workers.dev, Stripe, Telegram) are never touched.
const CACHE = "pl-app-v1";

self.addEventListener("install", e => { self.skipWaiting() });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;           // leave APIs and third parties alone
  if (!url.pathname.startsWith("/app/") && !url.pathname.startsWith("/assets/") && url.pathname !== "/style.css") return;
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok && (req.mode === "navigate" || url.pathname.startsWith("/assets/") || url.pathname === "/style.css")) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(req).then(hit => hit || caches.match("/app/")))
  );
});
