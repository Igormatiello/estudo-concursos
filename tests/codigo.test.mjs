import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadPyodide } from 'pyodide';
import { PHP } from '@php-wasm/universal';
import { loadNodeRuntime } from '@php-wasm/node';
import codigos from './casos-codigo.mjs';
import calculos from './casos-calculo.mjs';

const { materias } = JSON.parse(readFileSync(new URL('../conteudo/materias.json', import.meta.url)));
const questoes = materias.flatMap((m) => JSON.parse(readFileSync(new URL(`../conteudo/questoes/${m.id}.json`, import.meta.url))));

test('cada questão "conferida por cálculo" bate com a conta', () => {
  const porId = new Map(questoes.map((q) => [q.id, q]));
  const casos = new Map(calculos);
  for (const q of questoes) {
    if (q.fontes[0].url?.endsWith('casos-calculo.mjs')) assert.ok(casos.has(q.id), `${q.id} sem caso de cálculo`);
  }
  for (const [id, esperado] of calculos) {
    const q = porId.get(id);
    if (typeof esperado === 'boolean') assert.equal(q.gabarito, esperado, id);
    else {
      const certa = q.alternativas.find((a) => a.correta).texto;
      assert.ok(certa.startsWith(esperado), `${id}: "${certa}" x "${esperado}"`);
    }
  }
});

test('trechos JavaScript, Python e PHP dão a saída esperada', async () => {
  const py = await loadPyodide();
  const php = new PHP(await loadNodeRuntime('8.3', { emscriptenOptions: { processId: process.pid } }));
  for (const c of codigos) {
    let saida = '';
    if (c.ling === 'js') {
      new Function('console', c.codigo)({ log: (...v) => { saida += `${v.join(' ')}\n`; } });
    } else if (c.ling === 'python') {
      py.setStdout({ batched: (s) => { saida += `${s}\n`; } });
      py.runPython(c.codigo, { globals: py.toPy({}) });
    } else {
      saida = (await php.run({ code: c.codigo })).text;
    }
    assert.equal(saida.trim(), c.saida, c.id);
  }
});

test('todo código mostrado em JS, Python ou PHP está entre os executados', () => {
  const executados = new Set(codigos.map((c) => c.codigo));
  for (const q of questoes) {
    if (q.codigo && ['programacao'].includes(q.materia)) assert.ok(executados.has(q.codigo), q.id);
  }
});
