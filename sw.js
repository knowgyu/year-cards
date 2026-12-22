// 한 번 열면 인터넷이 끊겨도 동작하도록 저장해 둔다. 사진은 저장본, 나머지는 최신본 우선.
importScripts("photos.js");
const C = "year-cards-v4";
const FILES = ["./", "style.css", "app.js", "games.js", "fx.js", "games2.js", "photos.js", "questions.js", "manifest.webmanifest", "icons/192.png",
  ...PHOTOS.flatMap(p => [`photos/s/${p.id}.webp`, `photos/l/${p.id}.webp`])];
self.addEventListener("install", e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith("year-cards-") && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const keep = r => { if (r.ok || r.type === "opaque") { const copy = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, copy))); } return r; };
  const net = () => (e.request.url.startsWith(self.location.origin) ? fetch(e.request, { cache: "no-cache" }) : fetch(e.request)).then(keep); // 고친 파일이 바로 보이게
  e.respondWith(e.request.url.includes("/photos/") ? caches.match(e.request).then(r => r || net()) : net().catch(() => caches.match(e.request)));
});
