// Guarda o app e o conteúdo para uso offline.
// Com rede, busca a versão nova; sem rede, usa a cópia guardada.
const CACHE = 'estudo-ti-v1';
const ARQUIVOS = [
  './', 'index.html', 'estilo.css', 'manifest.webmanifest',
  'js/app.js', 'js/logica.js', 'js/db.js', 'js/ui.js', 'js/resolver.js',
  'conteudo/materias.json', 'conteudo/questoes/banco-de-dados.json', 'conteudo/questoes/portugues.json',
  'icones/icone-180.png', 'icones/icone-192.png', 'icones/icone-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((nomes) => Promise.all(nomes.filter((n) => n.startsWith('estudo-ti-') && n !== CACHE).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const resposta = await fetch(e.request, { cache: 'no-cache' });
      if (resposta.ok) await cache.put(e.request, resposta.clone());
      return resposta;
    } catch {
      return (await cache.match(e.request, { ignoreSearch: true })) ?? Response.error();
    }
  })());
});
