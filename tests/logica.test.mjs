import { test } from 'node:test';
import assert from 'node:assert/strict';
import { proximaRevisao, sequencia, somaDias, montarSessaoRapida, filtrar } from '../js/logica.js';
import { corrigirSimulado, respostaCerta, sortearEquilibrado, proximoCartao, contarLinhas, diasAte, materiasDoDia } from '../js/logica.js';

test('datas atravessam mês e ano', () => {
  assert.equal(somaDias('2026-12-30', 3), '2027-01-02');
  assert.equal(somaDias('2027-01-01', -1), '2026-12-31');
});

test('revisão espaçada dos erros', () => {
  assert.equal(proximaRevisao(undefined, 'q', true, '2026-12-30'), null);
  let r = proximaRevisao(undefined, 'q', false, '2026-12-30');
  assert.deepEqual(r, { qid: 'q', caixa: 0, vence: '2026-12-31' });
  assert.equal(proximaRevisao(r, 'q', true, '2026-12-30'), r, 'antes do prazo não avança');
  for (const esperado of [3, 7, 16, 35]) {
    const hoje = r.vence;
    r = proximaRevisao(r, 'q', true, hoje);
    assert.equal(r.vence, somaDias(hoje, esperado));
  }
  assert.equal(proximaRevisao(r, 'q', true, r.vence), null, 'sai da fila');
  assert.equal(proximaRevisao({ qid: 'q', caixa: 3, vence: '2027-02-01' }, 'q', false, '2026-12-30').caixa, 0);
});

test('sequência de dias', () => {
  assert.equal(sequencia([], '2026-12-30'), 0);
  assert.equal(sequencia(['2026-12-28', '2026-12-29'], '2026-12-30'), 2, 'ontem mantém');
  assert.equal(sequencia(['2026-12-29', '2026-12-30', '2026-12-30'], '2026-12-30'), 2);
  assert.equal(sequencia(['2026-12-27'], '2026-12-30'), 0);
});

test('sessão rápida prioriza revisão e inéditas', () => {
  const qs = ['a', 'b', 'c', 'd'].map((id) => ({ id }));
  const s = montarSessaoRapida(qs, [{ qid: 'a' }, { qid: 'b' }], [{ qid: 'b', vence: '2026-12-30' }], '2026-12-30', 3);
  assert.equal(s[0].id, 'b');
  assert.deepEqual(s.slice(1).map((q) => q.id).sort(), ['c', 'd']);
});

test('filtro por situação usa a última resposta', () => {
  const qs = [{ id: 'a' }, { id: 'b' }];
  const resp = [{ qid: 'a', acertou: false }, { qid: 'a', acertou: true }];
  assert.deepEqual(filtrar(qs, { situacao: 'erradas' }, resp), []);
  assert.deepEqual(filtrar(qs, { situacao: 'ineditas' }, resp), [{ id: 'b' }]);
});

test('simulado: média ponderada, em branco e erro que anula', () => {
  const q = (id) => ({ id, materia: 'x', tipo: 'certo-errado', gabarito: true });
  const grupos = [{ nome: 'g', peso: 1, questoes: [q('a'), q('b')] }, { nome: 'e', peso: 3, questoes: [q('c'), q('d')] }];
  const r = corrigirSimulado(grupos, { a: true, c: true, d: true });
  assert.equal(r.partes[0].nota, 5);
  assert.equal(r.partes[0].brancos, 1);
  assert.equal(r.media, (5 + 30) / 4);
  assert.ok(r.passou);
  assert.equal(corrigirSimulado(grupos, { c: true, d: false }, { anulaErrada: true }).partes[1].nota, 0);
  assert.equal(respostaCerta({ tipo: 'multipla', alternativas: [{ correta: false }, { correta: true }] }, 1), true);
  assert.equal(respostaCerta({ tipo: 'multipla', alternativas: [{ correta: true }] }, undefined), false);
});

test('sorteio equilibrado, flashcards, linhas e datas', () => {
  const qs = [...Array(10)].map((_, i) => ({ id: i, materia: i < 8 ? 'a' : 'b' }));
  const s = sortearEquilibrado(qs, 4);
  assert.equal(s.filter((x) => x.materia === 'b').length, 2);
  assert.equal(new Set(sortearEquilibrado(qs, 99).map((x) => x.id)).size, 10);
  assert.equal(proximoCartao(undefined, 'c', true, '2026-12-30').vence, '2026-12-31');
  assert.equal(proximoCartao({ caixa: 1 }, 'c', true, '2026-12-30').vence, '2027-01-06');
  assert.equal(proximoCartao({ caixa: 3 }, 'c', false, '2026-12-30').caixa, 0);
  assert.equal(contarLinhas(''), 0);
  assert.equal(contarLinhas(`${'a'.repeat(71)}\nb`), 3);
  assert.equal(diasAte('2027-01-31', '2026-12-30'), 32);
  assert.deepEqual(materiasDoDia([[], ['x']], '2027-01-04'), ['x']);
});
