/* Service worker: deixa o site abrir rápido e funcionar como app instalado (PWA). */
const CACHE = 'ts-v1';
const ASSETS = ['./', 'index.html', 'css/style.css', 'js/data.js', 'js/core.js', 'js/client.js', 'js/admin.js', 'js/main.js', 'logo-t.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
