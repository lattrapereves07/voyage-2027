// Service worker : l'appli entière est gardée sur le téléphone, sans date d'expiration.
// Elle marche hors ligne même après des jours ou des semaines sans l'ouvrir.
// Pour publier une mise à jour : changer VERSION.
const VERSION = "v0.36.0";
const CACHE = "voyage2027-" + VERSION;
const FICHIERS = [
  "./", "index.html", "styles.css", "manifest.webmanifest",
  "js/app.js", "js/data-langues.js", "js/data-langues-plus.js", "js/data-infos.js", "js/data-phrases.js",
  "js/config.js", "js/gommettes.js", "js/carnet-commun.js", "js/carnet-app.js", "js/vendor/mediabunny.min.mjs",
  "carnet.css", "carnet.html", "fonts/patrick-hand-latin.woff2", "fonts/patrick-hand-latin-ext.woff2", "fonts/Fredoka.woff2", "fonts/Nunito.woff2",
  "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    await c.addAll(FICHIERS.map((u) => new Request(u, { cache: "reload" })));
    // Voix natives : toutes gardées sur le téléphone pour marcher hors ligne
    try {
      const idx = await (await fetch("audio/index.json", { cache: "no-store" })).json();
      await c.put("audio/index.json", new Response(JSON.stringify(idx), { headers: { "Content-Type": "application/json" } }));
      await c.addAll([...new Set(Object.values(idx))].map((u) => new Request(u, { cache: "reload" })));
    } catch { /* pas encore de voix */ }
  }).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  // On ne supprime l'ancienne version qu'une fois la nouvelle entièrement en cache.
  e.waitUntil(caches.keys().then((cles) => Promise.all(cles.filter((k) => k.startsWith("voyage2027-v") && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const u = new URL(req.url);
  // Photos et vidéos du carnet : gardées sur le téléphone une fois vues (cache séparé, jamais vidé par une mise à jour)
  if (u.hostname.endsWith(".supabase.co") && u.pathname.includes("/storage/v1/object/public/")) {
    if (req.headers.has("range")) return; // lecture vidéo par morceaux : on laisse passer
    e.respondWith(caches.open("voyage2027-medias").then(async (c) => {
      const enCache = await c.match(req);
      if (enCache) return enCache;
      const r = await fetch(req);
      if (r.ok) c.put(req, r.clone());
      return r;
    }));
    return;
  }
  if (u.origin !== location.origin) return;
  // Cache d'abord (instantané, hors ligne), mise à jour discrète en arrière-plan si le réseau répond.
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const enCache = await c.match(req, { ignoreSearch: true }) || (req.mode === "navigate" ? await c.match("index.html") : null);
    const reseau = fetch(req).then((r) => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => null);
    if (enCache) { e.waitUntil(reseau); return enCache; }
    return (await reseau) || new Response("Hors ligne", { status: 503 });
  }));
});
