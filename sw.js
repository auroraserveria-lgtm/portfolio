/* Alexandre Ferreira — Portfolio
   Service worker: network-first para HTML (garante que a versao nova
   apareca na primeira visita) e cache de apoio para imagens/estaticos. */
const VERSAO = 'portfolio-v3-2026-12-11';
const CACHE = 'portfolio-cache-' + VERSAO;
const FALLBACK = ['./index.html'];

self.addEventListener('install', (evento) => {
  self.skipWaiting();
  evento.waitUntil(caches.open(CACHE).then((c) => c.addAll(FALLBACK).catch(() => {})));
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((chaves) => Promise.all(chaves.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (evento) => {
  const req = evento.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // Navegacao / HTML: sempre tenta a rede primeiro, sem cache do navegador.
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    evento.respondWith(
      fetch(req, { cache: 'no-store' })
        .then((resposta) => {
          const copia = resposta.clone();
          caches.open(CACHE).then((c) => c.put('./index.html', copia)).catch(() => {});
          return resposta;
        })
        .catch(() => caches.match('./index.html').then((r) => r || caches.match(req)))
    );
    return;
  }

  // Estaticos: rede primeiro, cache como reserva.
  evento.respondWith(
    fetch(req)
      .then((resposta) => {
        if (resposta && resposta.status === 200) {
          const copia = resposta.clone();
          caches.open(CACHE).then((c) => c.put(req, copia)).catch(() => {});
        }
        return resposta;
      })
      .catch(() => caches.match(req))
  );
});
