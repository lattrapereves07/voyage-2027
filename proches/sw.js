// Service worker de la page des proches : uniquement pour les notifications (aucun cache).
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("push", (e) => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch { d = { titre: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.titre || "Nouvelle page dans le carnet", {
    body: d.corps || "Les trois explorateurs ont écrit une nouvelle page",
    icon: "../icons/icon-192.png", badge: "../icons/icon-192.png", tag: "carnet", renotify: true, data: { url: d.url || "../carnet.html" }
  }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL(e.notification.data.url, self.location.href).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((ws) => {
    const w = ws.find((c) => c.url.split("#")[0] === url); if (w) { w.navigate(url); return w.focus(); }
    return self.clients.openWindow(url);
  }));
});
