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

/** Intercala as matérias para um sorteio não cair todo numa só. */
export function sortearEquilibrado(questoes, quantidade, sorteio = Math.random) {
  const grupos = new Map();
  for (const q of embaralhar(questoes, sorteio)) {
    if (!grupos.has(q.materia)) grupos.set(q.materia, []);
    grupos.get(q.materia).push(q);
  }
  const filas = embaralhar([...grupos.values()], sorteio);
  const saida = [];
  while (saida.length < quantidade && filas.some((f) => f.length)) {
    for (const fila of filas) if (fila.length && saida.length < quantidade) saida.push(fila.pop());
  }
  return saida;
}

export const respostaCerta = (q, marcada) => {
  if (marcada === undefined || marcada === null) return false;
  return q.tipo === 'certo-errado' ? marcada === q.gabarito : Boolean(q.alternativas[marcada]?.correta);
};

/**
 * Nota de um simulado. grupos: [{ nome, peso, questoes }]; marcadas: { qid: índice | boolean }.
 * anulaErrada: no estilo Cebraspe, cada erro desconta um acerto.
 */
export function corrigirSimulado(grupos, marcadas, { notaMinima = 6, anulaErrada = false } = {}) {
  const partes = grupos.map((g) => {
    const feitas = g.questoes.filter((q) => marcadas[q.id] !== undefined);
    const acertos = feitas.filter((q) => respostaCerta(q, marcadas[q.id])).length;
    const liquido = anulaErrada ? Math.max(0, acertos - (feitas.length - acertos)) : acertos;
    return {
      nome: g.nome, peso: g.peso, total: g.questoes.length, acertos,
      brancos: g.questoes.length - feitas.length,
      nota: g.questoes.length ? (10 * liquido) / g.questoes.length : 0,
    };
  });
  const pesos = partes.reduce((s, p) => s + p.peso, 0);
  const media = pesos ? partes.reduce((s, p) => s + p.nota * p.peso, 0) / pesos : 0;
  return { partes, media, passou: media >= notaMinima };
}

/** Assuntos sugeridos para o dia, pelo plano semanal (0 = domingo). */
export function materiasDoDia(plano, iso) {
  const [a, m, d] = iso.split('-').map(Number);
  return plano[new Date(a, m - 1, d, 12).getDay()] ?? [];
}

/** Flashcards: sabia sobe de caixa; não sabia volta para o começo. */
export function proximoCartao(atual, id, sabia, hoje) {
  const caixa = sabia ? Math.min((atual?.caixa ?? -1) + 1, INTERVALOS.length - 1) : 0;
  return { qid: id, caixa, vence: somaDias(hoje, INTERVALOS[caixa]) };
}

/** Linhas que o texto ocuparia numa folha de resposta (cerca de 70 caracteres por linha). */
export function contarLinhas(texto, porLinha = 70) {
  if (!texto.trim()) return 0;
  return texto.replace(/\s+$/, '').split('\n').reduce((s, p) => s + Math.max(1, Math.ceil(p.length / porLinha)), 0);
}

export function diasAte(iso, hoje) {
  const n = (s) => { const [a, m, d] = s.split('-').map(Number); return Date.UTC(a, m - 1, d); };
  return Math.round((n(iso) - n(hoje)) / 86400000);
}

/** Grupo da matéria (ou do tópico, que tem precedência) numa prova: 'gerais', 'especificos' ou null. */
export const grupoNaProva = (materia, topico, prova) =>
  (materia?.topicos.find((t) => t.id === topico)?.concursos ?? materia?.concursos)?.[prova] ?? null;

/** Como sortearEquilibrado, mas reservando uma fração para as matérias em cotas ({ materia: 0.5 }). */
export function sortearComCotas(questoes, quantidade, cotas = {}, sorteio = Math.random) {
  const reservadas = Object.entries(cotas).flatMap(([materia, fracao]) =>
    embaralhar(questoes.filter((q) => q.materia === materia), sorteio).slice(0, Math.round(fracao * quantidade)));
  const resto = questoes.filter((q) => !Object.hasOwn(cotas, q.materia));
  return [...reservadas, ...sortearEquilibrado(resto, quantidade - reservadas.length, sorteio)];
}
