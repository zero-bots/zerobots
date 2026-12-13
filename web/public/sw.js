// ZeroBots service worker: app shell offline, live data always from the network.
// Navigations and /api/*: network first (fallback: cached page, then /offline.html). Hashed build files and fonts: cache first; images: stale-while-revalidate.
const V = "zb-v5"; // v5: logo moved to new file names (/logo/zerobots-logo_*.svg) so no stale copy can show
const SHELL = ["/app", "/offline.html", "/logo/zerobots-logo_dark.svg", "/icons/icon-192.png", "/icons/icon-512.png", "/manifest.webmanifest"];

self.addEventListener("install", (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

const put = (req, res) => { if (res.ok && res.type !== "opaqueredirect") caches.open(V).then((c) => c.put(req, res.clone())); return res; };

self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET") return;
  const fonts = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (url.origin !== location.origin && !fonts) return;
  if (url.pathname.startsWith("/brand")) return; // private hub: straight to the network, never cached
  if (url.pathname.startsWith("/api/")) { // live chain data: never served stale unless offline
    e.respondWith(fetch(req).catch(() => caches.match(req).then((r) => r || new Response(JSON.stringify({ error: "You're offline" }), { status: 503, headers: { "content-type": "application/json" } }))));
    return;
  }
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then((r) => put(req, r)).catch(() => caches.match(req).then((r) => r || caches.match("/offline.html"))));
    return;
  }
  if (fonts || url.pathname.startsWith("/_next/static/")) { // hashed / immutable: cache first
    e.respondWith(caches.match(req).then((r) => r || fetch(req).then((res) => put(req, res))));
  } else if (/^\/(icons|3d|eco)\/|\.(svg|png|webp|woff2?)$/.test(url.pathname)) { // same name can change (logo): cached copy now, fresh copy for next time
    e.respondWith(caches.match(req).then((r) => { const f = fetch(req).then((res) => put(req, res)); return r || f; }));
  }
});
