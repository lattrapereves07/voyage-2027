// Service worker : l'appli entière est gardée sur le téléphone, sans date d'expiration.
// Elle marche hors ligne même après des jours ou des semaines sans l'ouvrir.
// Pour publier une mise à jour : changer VERSION.
const VERSION = "v0.1.0";
const CACHE = "voyage2027-" + VERSION;
const FICHIERS = [
  "./", "index.html", "styles.css", "manifest.webmanifest",
  "js/app.js", "js/data-langues.js", "js/data-infos.js",
  "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  // On ne supprime l'ancienne version qu'une fois la nouvelle entièrement en cache.
  e.waitUntil(caches.keys().then((cles) => Promise.all(cles.filter((k) => k.startsWith("voyage2027-") && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  // Cache d'abord (instantané, hors ligne), mise à jour discrète en arrière-plan si le réseau répond.
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const enCache = await c.match(req, { ignoreSearch: true }) || (req.mode === "navigate" ? await c.match("index.html") : null);
    const reseau = fetch(req).then((r) => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => null);
    if (enCache) { e.waitUntil(reseau); return enCache; }
    return (await reseau) || new Response("Hors ligne", { status: 503 });
  }));
});
