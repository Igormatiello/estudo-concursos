// Regras de estudo sem DOM nem banco, para poderem ser testadas pelo Node.

export const INTERVALOS = [1, 3, 7, 16, 35]; // dias até a próxima revisão, por caixa

export function dia(data = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${data.getFullYear()}-${p(data.getMonth() + 1)}-${p(data.getDate())}`;
}

export function somaDias(iso, n) {
  const [a, m, d] = iso.split('-').map(Number);
  return dia(new Date(a, m - 1, d + n, 12));
}

/** Novo estado de revisão após uma resposta. null = sai (ou não entra) da fila. */
export function proximaRevisao(atual, qid, acertou, hoje) {
  if (!acertou) return { qid, caixa: 0, vence: somaDias(hoje, INTERVALOS[0]) };
  if (!atual) return null;
  if (atual.vence > hoje) return atual; // acerto antes do prazo não adianta a caixa
  const caixa = atual.caixa + 1;
  if (caixa >= INTERVALOS.length) return null;
  return { qid, caixa, vence: somaDias(hoje, INTERVALOS[caixa]) };
}

/** Dias seguidos com resposta, terminando hoje ou ontem. */
export function sequencia(dias, hoje) {
  const feitos = new Set(dias);
  let d = feitos.has(hoje) ? hoje : somaDias(hoje, -1);
  let n = 0;
  while (feitos.has(d)) { n++; d = somaDias(d, -1); }
  return n;
}

export function aproveitamento(respostas) {
  if (!respostas.length) return null;
  return Math.round((100 * respostas.filter((r) => r.acertou).length) / respostas.length);
}

export function embaralhar(lista, sorteio = Math.random) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(sorteio() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Sessão rápida: revisões vencidas, depois inéditas, depois já vistas. */
export function montarSessaoRapida(questoes, respostas, revisoes, hoje, tamanho = 8, sorteio = Math.random) {
  const vencidas = new Set(revisoes.filter((r) => r.vence <= hoje).map((r) => r.qid));
  const vistas = new Set(respostas.map((r) => r.qid));
  const grupos = [
    questoes.filter((q) => vencidas.has(q.id)),
    questoes.filter((q) => !vencidas.has(q.id) && !vistas.has(q.id)),
    questoes.filter((q) => !vencidas.has(q.id) && vistas.has(q.id)),
  ];
  return grupos.flatMap((g) => embaralhar(g, sorteio)).slice(0, tamanho);
}

export function filtrar(questoes, f, respostas) {
  const ultima = new Map(respostas.map((r) => [r.qid, r.acertou]));
  return questoes.filter((q) =>
    (!f.materia || q.materia === f.materia) &&
    (!f.topico || q.topico === f.topico) &&
    (!f.banca || q.banca === f.banca) &&
    (!f.dificuldade || q.dificuldade === Number(f.dificuldade)) &&
    (!f.situacao ||
      (f.situacao === 'ineditas' && !ultima.has(q.id)) ||
      (f.situacao === 'erradas' && ultima.get(q.id) === false)));
}
