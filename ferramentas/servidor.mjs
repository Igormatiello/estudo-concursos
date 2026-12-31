// Servidor local só para testar no computador: node ferramentas/servidor.mjs
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const tipos = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.png': 'image/png',
};
const porta = Number(process.env.PORT) || 8123;

createServer(async (req, res) => {
  const caminho = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const arquivo = normalize(join(raiz, caminho.endsWith('/') ? `${caminho}index.html` : caminho));
  const relativo = arquivo.slice(raiz.length).split(sep);
  // Só os arquivos do app: nada fora da pasta, oculto ou de uso local.
  const permitido = arquivo.startsWith(raiz) && tipos[extname(arquivo)] && !relativo.some((p) => p.startsWith('.') || p === 'node_modules' || p === 'privado');
  try {
    if (!permitido) throw new Error('fora');
    const corpo = await readFile(arquivo);
    res.writeHead(200, { 'content-type': tipos[extname(arquivo)], 'cache-control': 'no-cache' }).end(corpo);
  } catch {
    res.writeHead(404).end('não encontrado');
  }
}).listen(porta, '127.0.0.1', () => console.log(`http://localhost:${porta}`));
