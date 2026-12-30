// Gera os ícones PNG (o iPhone não aceita SVG como ícone da tela de início).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function bloco(tipo, dados) {
  const corpo = Buffer.concat([Buffer.from(tipo), dados]);
  const tam = Buffer.alloc(4); tam.writeUInt32BE(dados.length);
  const soma = Buffer.alloc(4); soma.writeUInt32BE(crc32(corpo));
  return Buffer.concat([tam, corpo, soma]);
}

// Desenho em coordenadas de 0 a 100: um "visto" branco sobre fundo azul.
const distancia = (px, py, ax, ay, bx, by) => {
  const t = Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
  return Math.hypot(px - ax - t * (bx - ax), py - ay - t * (by - ay));
};
const noVisto = (x, y) => Math.min(distancia(x, y, 26, 52, 43, 69), distancia(x, y, 43, 69, 76, 33)) < 7;

function png(lado) {
  const linhas = Buffer.alloc(lado * (1 + lado * 3));
  for (let y = 0; y < lado; y++) {
    for (let x = 0; x < lado; x++) {
      const cor = noVisto((x * 100) / lado, (y * 100) / lado) ? [255, 255, 255] : [31, 78, 121];
      linhas.set(cor, y * (1 + lado * 3) + 1 + x * 3);
    }
  }
  const cab = Buffer.alloc(13);
  cab.writeUInt32BE(lado, 0); cab.writeUInt32BE(lado, 4); cab[8] = 8; cab[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    bloco('IHDR', cab), bloco('IDAT', deflateSync(linhas)), bloco('IEND', Buffer.alloc(0))]);
}

mkdirSync('icones', { recursive: true });
for (const lado of [180, 192, 512]) writeFileSync(`icones/icone-${lado}.png`, png(lado));
