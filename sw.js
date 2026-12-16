// Servizio dell'app installabile.
// - I dati (dati.json, admin.json, accessi/, ordini/) e GitHub non passano di qui: arrivano sempre da internet, aggiornati.
// - La pagina dell'app: prima da internet (così gli aggiornamenti arrivano subito), dalla copia salvata solo se manca la rete.
// - Icone e libreria PDF: dalla copia salvata, aggiornata in sottofondo.
const CACHE = "gruppi-servizio-v1";
const SHELL = ["./", "index.html", "jspdf.umd.min.js", "manifest.webmanifest",
  "icone/icon-192.png", "icone/icon-512.png", "icone/apple-touch-icon.png", "icone/favicon-32.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  const p = url.pathname.slice(new URL(self.registration.scope).pathname.length);
  if (/^(dati\.json|admin\.json|accessi\/|ordini\/)/.test(p)) return; // dati: sempre dalla rete
  if (req.mode === "navigate" || p === "" || p === "index.html") {
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(CACHE).then(k => k.put("index.html", c)); return r; })
      .catch(() => caches.match("index.html")));
    return;
  }
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(k => k.put(req, c)); } return r; }).catch(() => hit);
    return hit || net;
  }));
});
