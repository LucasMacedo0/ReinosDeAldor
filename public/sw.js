/* Service worker: deixa o jogo instalável e abre mais rápido.
   Imagens e sons ficam guardados; código e páginas sempre buscam a versão nova primeiro. */
const CACHE = 'aldor-v108';
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;   // o servidor (contas, saves) nunca passa pelo cache
  const asset = /\/assets\//.test(u.pathname);
  e.respondWith(asset
    ? caches.match(e.request).then(r => r || fetch(e.request).then(res => { if (res.ok) caches.open(CACHE).then(c => c.put(e.request, res.clone())); return res }))
    : fetch(e.request).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)) } return res }).catch(() => caches.match(e.request)));
});
/* avisos: tocar no aviso abre (ou traz para frente) o jogo */
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => { for (const c of cs) if ('focus' in c) return c.focus(); return self.clients.openWindow('./') }));
});
