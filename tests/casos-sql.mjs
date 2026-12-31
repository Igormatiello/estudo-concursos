// Cada caso executa o SQL de uma questão num PostgreSQL de verdade (PGlite)
// e confere se o resultado bate com a alternativa marcada como correta.
// linhas: resultado esperado. erro: trecho da mensagem esperada. resposta: alternativa correta (ou true/false).

export const DADOS = `
CREATE TABLE departamento (id int PRIMARY KEY, nome text);
CREATE TABLE funcionario (id int PRIMARY KEY, nome text, dep_id int REFERENCES departamento, salario int, chefe_id int);
INSERT INTO departamento VALUES (1,'TI'),(2,'RH'),(3,'Jurídico');
INSERT INTO funcionario VALUES (1,'Ana',1,9000,NULL),(2,'Bruno',1,7000,1),(3,'Carla',2,6000,1),(4,'Davi',NULL,5000,1),(5,'Eva',1,NULL,2);
`;

const conta = (sql) => `SELECT count(*)::int AS n FROM (${sql}) x`;
const n = (v) => [{ n: v }];
const FK = (acao) => `CREATE TABLE pai (id int PRIMARY KEY);
CREATE TABLE filho (id int PRIMARY KEY, pai_id int REFERENCES pai ${acao});
INSERT INTO pai VALUES (1),(2);
INSERT INTO filho VALUES (10,1),(11,1),(12,2);`;

export const CASOS = [
  // consultas
  { id: 'bd-sql-consultas-01', dados: true, sql: conta('SELECT nome FROM funcionario WHERE salario BETWEEN 6000 AND 9000'), linhas: n(3), resposta: '3' },
  { id: 'bd-sql-consultas-02', dados: true, sql: conta('SELECT nome FROM funcionario WHERE salario > 5000 OR salario <= 5000'), linhas: n(4), resposta: '4' },
  { id: 'bd-sql-consultas-03', dados: true, sql: 'SELECT nome FROM funcionario ORDER BY salario DESC LIMIT 1', linhas: [{ nome: 'Eva' }], resposta: 'Eva' },
  { id: 'bd-sql-consultas-04', dados: true, sql: conta('SELECT dep_id FROM funcionario WHERE dep_id IS NOT NULL UNION SELECT id FROM departamento'), linhas: n(3), resposta: '3' },
  { id: 'bd-sql-consultas-05', dados: true, sql: 'SELECT nome FROM departamento WHERE id NOT IN (SELECT dep_id FROM funcionario)', linhas: [], resposta: 'nenhuma linha.' },
  { id: 'bd-sql-consultas-06', dados: true, sql: 'SELECT d.nome FROM departamento d WHERE NOT EXISTS (SELECT 1 FROM funcionario f WHERE f.dep_id = d.id)', linhas: [{ nome: 'Jurídico' }], resposta: true },
  { id: 'bd-sql-consultas-07', dados: true, sql: 'SELECT nome FROM funcionario WHERE dep_id = NULL', linhas: [], resposta: false },
  { id: 'bd-sql-consultas-08', dados: true, sql: conta('SELECT nome FROM funcionario WHERE salario > (SELECT AVG(salario) FROM funcionario)'), linhas: n(2), resposta: '2' },
  { id: 'bd-sql-consultas-09', setup: 'CREATE TABLE nota (valor int); INSERT INTO nota VALUES (10),(10),(8);', sql: 'SELECT r, d FROM (SELECT valor, RANK() OVER (ORDER BY valor DESC)::int r, DENSE_RANK() OVER (ORDER BY valor DESC)::int d FROM nota) x WHERE valor = 8', linhas: [{ r: 3, d: 2 }], resposta: '3 e 2.' },
  { id: 'bd-sql-consultas-10', setup: 'CREATE TABLE t (a int); CREATE VIEW v AS SELECT a FROM t WHERE a > 0; INSERT INTO t VALUES (1);', sql: 'SELECT a FROM v', linhas: [{ a: 1 }], resposta: true },
  // junções
  { id: 'bd-sql-juncoes-01', dados: true, sql: conta('SELECT f.nome, d.nome AS d FROM funcionario f JOIN departamento d ON d.id = f.dep_id'), linhas: n(4), resposta: '4' },
  { id: 'bd-sql-juncoes-02', dados: true, sql: conta('SELECT d.nome, f.nome AS f FROM departamento d LEFT JOIN funcionario f ON f.dep_id = d.id'), linhas: n(5), resposta: '5' },
  { id: 'bd-sql-juncoes-03', dados: true, sql: conta('SELECT f.nome, d.nome AS d FROM funcionario f FULL JOIN departamento d ON d.id = f.dep_id'), linhas: n(6), resposta: '6' },
  { id: 'bd-sql-juncoes-04', dados: true, sql: `SELECT (${conta('SELECT 1 FROM departamento d LEFT JOIN funcionario f ON f.dep_id = d.id AND f.salario > 6500')}) a, (${conta('SELECT 1 FROM departamento d LEFT JOIN funcionario f ON f.dep_id = d.id WHERE f.salario > 6500')}) b`, linhas: [{ a: 4, b: 2 }], resposta: '4 e 2.' },
  { id: 'bd-sql-juncoes-05', dados: true, sql: conta('SELECT f.nome, c.nome AS chefe FROM funcionario f JOIN funcionario c ON c.id = f.chefe_id'), linhas: n(4), resposta: '4' },
  { id: 'bd-sql-juncoes-06', dados: true, sql: conta('SELECT f.id, d.id AS d FROM funcionario f CROSS JOIN departamento d'), linhas: n(15), resposta: true },
  { id: 'bd-sql-juncoes-07', dados: true, sql: 'SELECT d.nome FROM departamento d LEFT JOIN funcionario f ON f.dep_id = d.id WHERE f.id IS NULL', linhas: [{ nome: 'Jurídico' }], resposta: true },
  { id: 'bd-sql-juncoes-08', setup: 'CREATE TABLE a (x int); CREATE TABLE b (x int); INSERT INTO a VALUES (1); INSERT INTO b VALUES (2);', sql: 'SELECT a.x AS a, b.x AS b FROM a RIGHT JOIN b ON a.x = b.x', linhas: [{ a: null, b: 2 }], resposta: false },
  // agregação
  { id: 'bd-sql-agregacao-01', dados: true, sql: 'SELECT COUNT(*)::int a, COUNT(dep_id)::int b, COUNT(DISTINCT dep_id)::int c FROM funcionario', linhas: [{ a: 5, b: 4, c: 2 }], resposta: '5, 4 e 2.' },
  { id: 'bd-sql-agregacao-02', dados: true, sql: 'SELECT AVG(salario)::int AS n FROM funcionario', linhas: n(6750), resposta: '6750' },
  { id: 'bd-sql-agregacao-03', dados: true, sql: conta('SELECT dep_id, SUM(salario) FROM funcionario GROUP BY dep_id'), linhas: n(3), resposta: '3' },
  { id: 'bd-sql-agregacao-04', dados: true, sql: conta('SELECT dep_id, COUNT(*) FROM funcionario GROUP BY dep_id HAVING COUNT(*) > 1'), linhas: n(1), resposta: '1' },
  { id: 'bd-sql-agregacao-05', dados: true, sql: 'SELECT dep_id FROM funcionario WHERE COUNT(*) > 1 GROUP BY dep_id', erro: 'aggregate functions are not allowed in WHERE', resposta: false },
  { id: 'bd-sql-agregacao-06', dados: true, sql: 'SELECT dep_id, nome, COUNT(*) FROM funcionario GROUP BY dep_id', erro: 'must appear in the GROUP BY', resposta: false },
  { id: 'bd-sql-agregacao-07', dados: true, sql: 'SELECT AVG(COALESCE(salario, 0))::int AS n FROM funcionario', linhas: n(5400), resposta: '5400' },
  { id: 'bd-sql-agregacao-08', setup: 'CREATE TABLE v (valor int);', sql: 'SELECT COUNT(*)::int c, SUM(valor) s FROM v', linhas: [{ c: 0, s: null }], resposta: true },
  // DDL e restrições
  { id: 'bd-ddl-restricoes-01', setup: 'CREATE TABLE t (idade int CHECK (idade >= 18)); INSERT INTO t VALUES (NULL);', sql: 'SELECT idade FROM t', linhas: [{ idade: null }], resposta: 'é aceito, porque a restrição CHECK é satisfeita quando a expressão resulta em NULL.' },
  { id: 'bd-ddl-restricoes-02', setup: 'CREATE TABLE u (a int UNIQUE); INSERT INTO u VALUES (NULL),(NULL);', sql: conta('SELECT * FROM u'), linhas: n(2), resposta: 'é permitida, pois por padrão os nulos não são considerados iguais entre si.' },
  { id: 'bd-ddl-restricoes-03', setup: 'CREATE TABLE p (id int PRIMARY KEY);', sql: 'INSERT INTO p VALUES (NULL)', erro: 'not-null', resposta: true },
  { id: 'bd-ddl-restricoes-04', setup: FK('ON DELETE CASCADE') + 'DELETE FROM pai WHERE id = 1;', sql: conta('SELECT * FROM filho'), linhas: n(1), resposta: '1' },
  { id: 'bd-ddl-restricoes-05', setup: FK(''), sql: 'DELETE FROM pai WHERE id = 1', erro: 'foreign key', resposta: 'Ela falha, porque há linhas em filho referenciando o registro.' },
  { id: 'bd-ddl-restricoes-06', setup: FK('ON DELETE SET NULL') + 'DELETE FROM pai WHERE id = 1;', sql: 'SELECT count(*)::int total, count(*) FILTER (WHERE pai_id IS NULL)::int nulos FROM filho', linhas: [{ total: 3, nulos: 2 }], resposta: true },
  { id: 'bd-ddl-restricoes-07', setup: 'BEGIN; CREATE TABLE temp_x (a int); ROLLBACK;', sql: "SELECT to_regclass('temp_x') IS NULL AS sumiu", linhas: [{ sumiu: true }], resposta: true },
  { id: 'bd-ddl-restricoes-08', setup: 'CREATE TABLE pessoa (id int); INSERT INTO pessoa VALUES (1);', sql: 'ALTER TABLE pessoa ADD COLUMN cpf text NOT NULL', erro: 'null values', resposta: 'falha, porque as linhas existentes ficariam com NULL na nova coluna.' },
  // transações
  { id: 'bd-transacoes-02', setup: 'CREATE TABLE log (n int); BEGIN; INSERT INTO log VALUES (1); SAVEPOINT a; INSERT INTO log VALUES (2); ROLLBACK TO a; INSERT INTO log VALUES (3); COMMIT;', sql: conta('SELECT * FROM log'), linhas: n(2), resposta: '2' },
  { id: 'bd-transacoes-03', sql: "SELECT current_setting('default_transaction_isolation') AS nivel", linhas: [{ nivel: 'read committed' }], resposta: 'Read Committed.' },
  { id: 'bd-transacoes-08', setup: 'BEGIN;', falhaAntes: 'SELECT 1/0', sql: 'SELECT 1', erro: 'transaction is aborted', resposta: false },
];
