import { test } from 'node:test';
import assert from 'node:assert/strict';
import { proximaRevisao, sequencia, somaDias, montarSessaoRapida, filtrar } from '../js/logica.js';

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
