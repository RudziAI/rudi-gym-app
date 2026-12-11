// Gym log service worker: keeps the app shell on the phone so it opens with no signal.
// Bump CACHE when index.html changes; the new copy is fetched in the background
// and used from the next open.
const CACHE = "rudi-gym-shell-pwa-1";
const SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icons/icon-192.svg",
  "./icons/icon-512.svg",
  "./icons/icon-maskable-512.svg"
];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith("rudi-gym-shell-") && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Google Script calls go straight to the network
  const key = req.mode === "navigate" ? "./index.html" : req;
  event.respondWith(
    caches.open(CACHE).then(cache =>
      cache.match(key, { ignoreSearch: req.mode === "navigate" }).then(hit => {
        const fresh = fetch(req).then(res => {
          if (res && res.ok) cache.put(key, res.clone());
          return res;
        }).catch(() => null);
        if (hit) {
          event.waitUntil(fresh);
          return hit;
        }
        return fresh.then(res => res || new Response("Offline", { status: 503 }));
      })
    )
  );
});
