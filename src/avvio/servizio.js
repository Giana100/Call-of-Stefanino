// Le risorse di gioco sono già gestite da archivio.js con verifica per blocco.
// Qui restano il documento, i due file del client e le icone della release.
const prefisso = 'stefanino-pagina-';
const nome = prefisso + '__LUCO_SHELL__';
const base = [/*STATICI*/];
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const deposito = await caches.open(nome);
      await deposito.addAll(
        ['/', ...base].map((path) => new Request(path, { cache: 'no-cache', credentials: 'same-origin' })),
      );
      await self.skipWaiting();
    })(),
  );
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith(prefisso) && key !== nome) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});
self.addEventListener('fetch', (event) => {
  const r = event.request;
  if (r.method !== 'GET') return;
  const url = new URL(r.url);
  if (url.origin !== self.location.origin) return;
  // Una stanza, un invito e la presenza in rete non entrano nella cache.
  if (r.mode === 'navigate' && (url.pathname === '/' || url.pathname === '/index.html')) {
    event.respondWith(
      (async () => {
        try {
          return await fetch(r);
        } catch {
          const deposito = await caches.open(nome);
          return (await deposito.match('/')) || Response.error();
        }
      })(),
    );
  } else if (!url.search && base.includes(url.pathname)) {
    event.respondWith(
      (async () => {
        const deposito = await caches.open(nome);
        return (await deposito.match(r)) || fetch(r);
      })(),
    );
  }
});
