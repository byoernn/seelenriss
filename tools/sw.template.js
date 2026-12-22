// Service Worker von Seelenriss: hält alle Dateien für den Start ohne Netz.
// tools/build.mjs setzt VERSION und FILES ein. Eine neue Version löscht die alten Caches.
const VERSION = '__VERSION__';
const FILES = __FILES__;
const CACHE = 'seelenriss-' + VERSION;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('seelenriss-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Erst Cache, dann Netz. Nur Anfragen an den eigenen Host.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request)));
});
