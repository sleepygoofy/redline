/* redline.lat offline cache.
   Serves the cached copy instantly, then refreshes it in the background, so the game opens offline
   and picks up a new build on the next launch. Bump VERSION to drop old caches. */
const VERSION = "wn-v9";
const FILES = [
  "./", "./index.html", "./index_school_start_fixed.html", "./manifest.webmanifest",
  "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png",
  "./account.js", "./owner.js", "./leaderboard.js", "./ui-fx.js", "./redesign.css",
  "./vendor/gsap.min.js", "./vendor/howler.min.js", "./vendor/phaser.min.js",
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async cache => {
    const hit = await cache.match(e.request, { ignoreSearch: true });
    const fresh = fetch(e.request).then(res => { if (res.ok) cache.put(e.request, res.clone()); return res; });
    if (hit) { e.waitUntil(fresh.catch(() => {})); return hit; }
    return fresh;
  }));
});
