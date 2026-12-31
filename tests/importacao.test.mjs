import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lerProva, lerGabarito, montarPagina, tirarRepetidas } from '../js/importacao.js';

test('lê questões de 5 alternativas, ignorando listas numeradas no enunciado', () => {
  const texto = `CONHECIMENTOS GERAIS
1. Considere as afirmativas:
1. primeira
Está correto o que se afirma em
(A) a
(B) b que continua
na outra linha
(C) c
(D) d
(E) e
2.
Segunda questão?
(A) um
(B) dois
(C) três
(D) quatro
(E) cinco`;
  const q = lerProva(texto);
  assert.deepEqual(q.map((x) => x.numero), [1, 2]);
  assert.equal(q[0].alternativas[1], 'b que continua na outra linha');
  assert.match(q[0].enunciado, /primeira/);
  assert.equal(q[1].enunciado, 'Segunda questão?');
});

test('lê gabarito em formatos comuns', () => {
  assert.deepEqual(lerGabarito('001 - A  002 - C\n3.E 4 B'), { 1: 'A', 2: 'C', 3: 'E', 4: 'B' });
});

test('lê a coluna da esquerda antes da direita', () => {
  const i = (x, y, texto) => ({ x, y, largura: 40, texto });
  const itens = [i(20, 700, 'esq1'), i(320, 700, 'dir1'), i(20, 680, 'esq2'), i(320, 680, 'dir2')];
  assert.equal(montarPagina(itens, 600), 'esq1\nesq2\ndir1\ndir2');
});

test('texto de apoio vira textoBase e cabeçalhos repetidos saem', () => {
  const alts = (n) => 'ABCDE'.split('').map((l) => `(${l}) alt ${l}${n}`).join('\n');
  const paginas = [
    `TRIBUNAL REGIONAL - Caderno 1\nAtenção: Para responder às questões de números 1 a 2, leia o texto.\nO texto de apoio.\n1. Primeira?\n${alts(1)}\nPágina 1`,
    `TRIBUNAL REGIONAL - Caderno 1\n2. Segunda?\n${alts(2)}\nPágina 2`,
  ];
  const q = lerProva(tirarRepetidas(paginas));
  assert.equal(q.length, 2);
  assert.match(q[1].textoBase, /texto de apoio/);
  assert.equal(q[0].alternativas[4], 'alt E1');
  assert.equal(q[1].alternativas[4], 'alt E2');
});
