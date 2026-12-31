// Guarda o app e o conteúdo para uso offline.
// Com rede, busca a versão nova; sem rede, usa a cópia guardada.
const CACHE = 'estudo-ti-v2';
const ARQUIVOS = [
  './',
  'index.html',
  'estilo.css',
  'manifest.webmanifest',
  'js/app.js',
  'js/db.js',
  'js/discursivas.js',
  'js/estudar.js',
  'js/importacao.js',
  'js/importar.js',
  'js/logica.js',
  'js/nucleo.js',
  'js/resolver.js',
  'js/simulado.js',
  'js/ui.js',
  'vendor/pdf.min.mjs',
  'vendor/pdf.worker.min.mjs',
  'conteudo/materias.json',
  'conteudo/concursos.json',
  'conteudo/discursivas.json',
  'conteudo/normas.json',
  'conteudo/questoes/banco-de-dados.json',
  'conteudo/questoes/cidadania.json',
  'conteudo/questoes/ciencia-dados-ia.json',
  'conteudo/questoes/devops-nuvem.json',
  'conteudo/questoes/eng-software.json',
  'conteudo/questoes/governanca.json',
  'conteudo/questoes/ingles-tecnico.json',
  'conteudo/questoes/legislacao-servidor.json',
  'conteudo/questoes/portugues.json',
  'conteudo/questoes/programacao.json',
  'conteudo/questoes/raciocinio-logico.json',
  'conteudo/questoes/redes.json',
  'conteudo/questoes/seguranca.json',
  'conteudo/questoes/sistemas-operacionais.json',
  'conteudo/questoes/web-apis.json',
  'conteudo/aulas/banco-de-dados.json',
  'conteudo/aulas/cidadania.json',
  'conteudo/aulas/ciencia-dados-ia.json',
  'conteudo/aulas/devops-nuvem.json',
  'conteudo/aulas/eng-software.json',
  'conteudo/aulas/governanca.json',
  'conteudo/aulas/ingles-tecnico.json',
  'conteudo/aulas/legislacao-servidor.json',
  'conteudo/aulas/portugues.json',
  'conteudo/aulas/programacao.json',
  'conteudo/aulas/raciocinio-logico.json',
  'conteudo/aulas/redes.json',
  'conteudo/aulas/seguranca.json',
  'conteudo/aulas/sistemas-operacionais.json',
  'conteudo/aulas/web-apis.json',
  'conteudo/cartoes/banco-de-dados.json',
  'conteudo/cartoes/cidadania.json',
  'conteudo/cartoes/ciencia-dados-ia.json',
  'conteudo/cartoes/devops-nuvem.json',
  'conteudo/cartoes/eng-software.json',
  'conteudo/cartoes/governanca.json',
  'conteudo/cartoes/ingles-tecnico.json',
  'conteudo/cartoes/legislacao-servidor.json',
  'conteudo/cartoes/portugues.json',
  'conteudo/cartoes/programacao.json',
  'conteudo/cartoes/raciocinio-logico.json',
  'conteudo/cartoes/redes.json',
  'conteudo/cartoes/seguranca.json',
  'conteudo/cartoes/sistemas-operacionais.json',
  'conteudo/cartoes/web-apis.json',
  'icones/icone-180.png',
  'icones/icone-192.png',
  'icones/icone-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS.map((a) => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting()));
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
      const guardada = await cache.match(e.request, { ignoreSearch: true });
      const resposta = await fetch(e.request, { cache: 'no-cache', signal: guardada ? AbortSignal.timeout(3000) : undefined });
      if (resposta.ok) await cache.put(e.request, resposta.clone());
      return resposta;
    } catch {
      return (await cache.match(e.request, { ignoreSearch: true })) ?? Response.error();
    }
  })());
});
