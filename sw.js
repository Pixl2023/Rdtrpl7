/* Road Trip Planner — offline service worker.
   When you upload a new version of index.html, change CACHE below (e.g. "road-trip-v2.2")
   so phones pick up the new version. */
const CACHE = "road-trip-v2.1";
const FILES = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== "road-trip-fonts").map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if(req.method !== "GET") return;
  const url = new URL(req.url);
  // Google Fonts: keep a copy so the fonts work offline too
  if(url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com"){
    e.respondWith(caches.open("road-trip-fonts").then(c => c.match(req).then(hit => {
      const net = fetch(req).then(res => { c.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    })));
    return;
  }
  if(url.origin !== location.origin) return; // map links etc. open normally
  // The planner itself: use the saved copy (works offline), refresh it in the background when online
  e.respondWith(caches.open(CACHE).then(c => c.match(req, {ignoreSearch:true}).then(hit => {
    const net = fetch(req).then(res => { if(res.ok) c.put(req, res.clone()); return res; }).catch(() => hit || c.match("index.html"));
    return hit || net;
  })));
});
