/* Service worker: HANYA aset statis. API Google Apps Script, Google Sign-In, dan font tidak pernah dicache di sini.
   Naikkan VERSI setiap rilis agar pengguna mendapat berkas terbaru. */
const VERSI = 'rkas-bos-v1.0.0';
const ASET = ['./', './index.html', './css/style.css?v=1.0.0', './js/config.js?v=1.0.0', './js/ikon.js?v=1.0.0', './js/core.js?v=1.0.0',
  './js/halaman-1.js?v=1.0.0', './js/halaman-2.js?v=1.0.0', './js/halaman-3.js?v=1.0.0', './js/app.js?v=1.0.0', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSI).then((c) => c.addAll(ASET)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSI).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });

self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;       // GAS, Google, font: langsung ke jaringan
  if (req.mode === 'navigate') {                                                   // halaman: jaringan dulu, cadangan offline
    e.respondWith(fetch(req).then((r) => { const s = r.clone(); caches.open(VERSI).then((c) => c.put('./index.html', s)); return r; }).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => {                                  // aset: cache dulu, segarkan di latar
    const jaringan = fetch(req).then((r) => { if (r.ok) { const s = r.clone(); caches.open(VERSI).then((c) => c.put(req, s)); } return r; }).catch(() => hit);
    return hit || jaringan;
  }));
});
