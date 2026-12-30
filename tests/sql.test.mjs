import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { CASOS, DADOS } from './casos-sql.mjs';

const questoes = JSON.parse(readFileSync(new URL('../conteudo/questoes/banco-de-dados.json', import.meta.url)));

test('SQL das questões executado no PostgreSQL', async (t) => {
  const db = new PGlite();
  for (const caso of CASOS) {
    await t.test(caso.id, async () => {
      const q = questoes.find((x) => x.id === caso.id);
      assert.ok(q, 'questão existe');
      const correta = q.tipo === 'certo-errado' ? q.gabarito : q.alternativas.find((a) => a.correta).texto;
      assert.equal(correta, caso.resposta, 'gabarito da questão');
      await db.exec('ROLLBACK; DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
      if (caso.dados) await db.exec(DADOS);
      if (caso.setup) await db.exec(caso.setup);
      if (caso.falhaAntes) await assert.rejects(db.query(caso.falhaAntes));
      if (caso.erro) await assert.rejects(db.query(caso.sql), (e) => e.message.includes(caso.erro));
      else assert.deepEqual((await db.query(caso.sql)).rows, caso.linhas);
    });
  }
  await db.close();
});

// O SQL exibido na questão também precisa rodar como está escrito.
test('comandos mostrados nas questões são válidos', async () => {
  const db = new PGlite();
  for (const q of questoes.filter((x) => x.codigo?.startsWith('departamento('))) {
    const sql = q.codigo.slice(q.codigo.indexOf('\n\n') + 2);
    await db.exec('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
    await db.exec(DADOS);
    if (q.id === 'bd-sql-agregacao-06') await assert.rejects(db.exec(sql), q.id);
    else await db.exec(sql);
  }
  await db.close();
});
