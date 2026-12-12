/* Atalaya · service worker. Solo guarda archivos para usar sin internet; no corre nada en segundo plano. */
const V = 'atalaya-v7';
const LOCAL = ['./', './index.html', './rv1909.json'];
const CDN = [
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'
];
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(V);
    await Promise.all([...LOCAL, ...CDN].map(u => c.add(u).catch(() => {})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== V) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || r.headers.has('range')) return;
  const u = new URL(r.url);
  const mio = u.origin === self.location.origin;
  if (!mio && u.hostname !== 'cdnjs.cloudflare.com') return;
  e.respondWith((async () => {
    const c = await caches.open(V);
    const hit = await c.match(r, { ignoreSearch: true });
    const red = fetch(r).then(x => { if (x && x.ok) c.put(r, x.clone()); return x; }).catch(() => null);
    if (hit) { e.waitUntil(red); return hit; }
    const x = await red;
    if (x) return x;
    if (r.mode === 'navigate') { const p = await c.match('./index.html') || await c.match('./'); if (p) return p; }
    return new Response('Sin conexión', { status: 503 });
  })());
});
