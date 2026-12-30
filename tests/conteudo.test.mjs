import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const ler = (c) => JSON.parse(readFileSync(new URL(`../${c}`, import.meta.url)));
const { materias } = ler('conteudo/materias.json');

test('questões bem formadas', () => {
  const ids = new Set();
  for (const materia of materias) {
    const topicos = new Set(materia.topicos.map((t) => t.id));
    for (const q of ler(`conteudo/${materia.arquivo}`)) {
      assert.ok(!ids.has(q.id), `id repetido: ${q.id}`);
      ids.add(q.id);
      assert.equal(q.materia, materia.id, q.id);
      assert.ok(topicos.has(q.topico), `${q.id}: tópico`);
      assert.ok([1, 2, 3].includes(q.dificuldade), `${q.id}: dificuldade`);
      assert.ok(q.enunciado && q.banca, q.id);
      assert.ok(['conferida', 'nao-revisada'].includes(q.revisao), q.id);
      assert.ok(q.fontes.length && q.fontes[0].titulo, `${q.id}: fonte`);
      if (q.revisao === 'conferida') assert.ok(q.fontes[0].url && q.fontes[0].consultadoEm, `${q.id}: fonte conferida precisa de link e data`);
      if (q.tipo === 'certo-errado') {
        assert.equal(typeof q.gabarito, 'boolean', q.id);
        assert.ok(q.explicacao, q.id);
      } else {
        assert.equal(q.tipo, 'multipla', q.id);
        assert.equal(q.alternativas.length, 5, `${q.id}: 5 alternativas`);
        assert.equal(q.alternativas.filter((a) => a.correta).length, 1, `${q.id}: uma correta`);
        assert.equal(new Set(q.alternativas.map((a) => a.texto)).size, 5, `${q.id}: textos diferentes`);
        for (const a of q.alternativas) assert.ok(a.porque, `${q.id}: explicação em cada alternativa`);
      }
    }
  }
});

test('o app offline guarda todos os arquivos', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const lista = [...sw.matchAll(/'([^']+\.(?:js|json|css|html|png|webmanifest))'/g)].map((m) => m[1]);
  for (const arquivo of lista) assert.ok(existsSync(new URL(`../${arquivo}`, import.meta.url)), arquivo);
  for (const m of materias) assert.ok(lista.includes(`conteudo/${m.arquivo}`), m.arquivo);
});
