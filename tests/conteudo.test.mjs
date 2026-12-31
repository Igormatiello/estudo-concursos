import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { grupoNaProva } from '../js/logica.js';

const ler = (c) => JSON.parse(readFileSync(new URL(`../${c}`, import.meta.url)));
const { materias } = ler('conteudo/materias.json');
const juntar = (pasta) => materias.flatMap((m) => ler(`conteudo/${pasta}/${m.id}.json`).map((x) => ({ ...x, pasta: m.id })));
const questoes = juntar('questoes');

function conferirBase(x, ids) {
  const materia = materias.find((m) => m.id === x.materia);
  assert.equal(x.materia, x.pasta, x.id);
  assert.ok(materia.topicos.some((t) => t.id === x.topico), `${x.id}: tópico`);
  assert.ok(!ids.has(x.id), `id repetido: ${x.id}`);
  ids.add(x.id);
}
function conferirFonte(x) {
  assert.ok(['conferida', 'nao-revisada'].includes(x.revisao), x.id);
  assert.ok(x.fontes.length && x.fontes[0].titulo, `${x.id}: fonte`);
  if (x.revisao === 'conferida') assert.ok(x.fontes[0].url && x.fontes[0].consultadoEm, `${x.id}: fonte conferida precisa de link e data`);
}

test('questões bem formadas', () => {
  const ids = new Set();
  for (const q of questoes) {
    conferirBase(q, ids);
    conferirFonte(q);
    assert.ok([1, 2, 3].includes(q.dificuldade) && q.enunciado && q.banca, q.id);
    if (q.tipo === 'certo-errado') {
      assert.equal(typeof q.gabarito, 'boolean', q.id);
      assert.ok(q.explicacao, q.id);
    } else {
      assert.equal(q.tipo, 'multipla', q.id);
      assert.equal(q.alternativas.length, 5, `${q.id}: 5 alternativas`);
      assert.equal(q.alternativas.filter((a) => a.correta).length, 1, `${q.id}: uma correta`);
      assert.equal(new Set(q.alternativas.map((a) => a.texto)).size, 5, `${q.id}: textos diferentes`);
      for (const a of q.alternativas) assert.ok(a.texto && a.porque, `${q.id}: explicação em cada alternativa`);
    }
  }
});

test('aulas e flashcards bem formados; todo tópico tem questão', () => {
  const ids = new Set();
  for (const a of juntar('aulas')) {
    conferirBase(a, ids);
    conferirFonte(a);
    assert.ok(a.titulo && a.exemplo && a.texto.length && a.pontos.length, a.id);
    assert.ok(a.minutos >= 5 && a.minutos <= 10, `${a.id}: 5 a 10 minutos`);
    assert.ok(questoes.filter((q) => q.materia === a.materia && q.topico === a.topico).length >= 1, `${a.id}: sem questões`);
  }
  for (const c of juntar('cartoes')) { conferirBase(c, ids); assert.ok(c.frente && c.verso, c.id); }
  for (const m of materias) for (const t of m.topicos) {
    assert.ok(questoes.some((q) => q.materia === m.id && q.topico === t.id), `${m.id}/${t.id} sem questões`);
  }
});

test('há questões suficientes para os dois modelos de simulado', () => {
  for (const modelo of ler('conteudo/concursos.json').modelos) {
    for (const g of modelo.grupos) {
      const n = questoes.filter((q) => grupoNaProva(materias.find((m) => m.id === q.materia), q.topico, modelo.id) === g.id).length;
      assert.ok(n >= g.quantidade, `${modelo.id}/${g.id}: ${n} de ${g.quantidade}`);
    }
  }
});

test('o plano e os concursos apontam para coisas que existem', () => {
  const c = ler('conteudo/concursos.json');
  for (const id of c.planoPadrao.flat()) assert.ok(materias.some((m) => m.id === id), id);
  for (const d of ler('conteudo/discursivas.json')) {
    assert.equal(d.criterios.reduce((s, x) => s + x.pontos, 0), 10, d.id);
  }
  for (const x of c.concursos) conferirFonte(x);
});

test('o app offline guarda todos os arquivos', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const lista = new Set([...sw.matchAll(/^ {2}'([^']+)',$/gm)].map((m) => m[1]));
  for (const arquivo of lista) assert.ok(existsSync(new URL(`../${arquivo}`, import.meta.url)), arquivo);
  const pastas = ['js', 'vendor', 'icones', 'conteudo', 'conteudo/questoes', 'conteudo/aulas', 'conteudo/cartoes'];
  for (const p of pastas) {
    for (const f of readdirSync(new URL(`../${p}`, import.meta.url), { withFileTypes: true })) {
      if (f.isFile() && /\.(js|mjs|json|png)$/.test(f.name)) assert.ok(lista.has(`${p}/${f.name}`), `${p}/${f.name} fora do sw.js`);
    }
  }
});
