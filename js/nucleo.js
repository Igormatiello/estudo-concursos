// Estado compartilhado, carga do conteúdo e pequenas peças de tela.
import { h } from './ui.js';
import { dia } from './logica.js';
import * as db from './db.js';

export const tela = document.getElementById('tela');
export const estado = {};

const json = async (caminho) => {
  const r = await fetch(caminho);
  if (!r.ok) throw new Error(`Não consegui ler ${caminho}`);
  return r.json();
};

export async function carregar() {
  estado.materias = (await json('conteudo/materias.json')).materias;
  const juntar = async (pasta) =>
    (await Promise.all(estado.materias.map((m) => json(`conteudo/${pasta}/${m.id}.json`)))).flat();
  [estado.questoesApp, estado.licoes, estado.flashcards, estado.concursos, estado.discursivas, estado.normas] =
    await Promise.all([juntar('questoes'), juntar('aulas'), juntar('cartoes'),
      json('conteudo/concursos.json'), json('conteudo/discursivas.json'), json('conteudo/normas.json')]);
  for (const loja of Object.keys(db.LOJAS)) estado[loja] = await db.todos(loja);
  estado.respostas.sort((a, b) => a.quando - b.quando);
  estado.simulados.sort((a, b) => a.inicio - b.inicio);
  atualizarQuestoes();
}

export function atualizarQuestoes() {
  estado.questoes = [...estado.questoesApp, ...estado.importadas];
}

export const materia = (id) => estado.materias.find((m) => m.id === id);
export const nomeTopico = (q) => materia(q.materia)?.topicos.find((t) => t.id === q.topico)?.nome ?? q.topico;

/** Grava no banco e mantém a cópia em memória igual. */
export async function guardar(loja, valor) {
  const chave = db.LOJAS[loja].keyPath;
  await db.gravar(loja, valor);
  const i = estado[loja].findIndex((x) => x[chave] === valor[chave]);
  if (i < 0) estado[loja].push(valor);
  else estado[loja][i] = valor;
}
export async function remover(loja, id) {
  const chave = db.LOJAS[loja].keyPath;
  await db.apagar(loja, id);
  estado[loja] = estado[loja].filter((x) => x[chave] !== id);
}

export const numero = (valor, rotulo) => h('div', { class: 'cartao' }, h('strong', {}, String(valor)), h('small', {}, rotulo));
export const pct = (v) => (v === null ? '—' : `${v}%`);
export const dataBr = (iso) => iso.split('-').reverse().join('/');
export const relogio = (s) => {
  const p = (n) => String(n).padStart(2, '0');
  return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(Math.floor(s % 60))}`;
};

export const seletor = (id, rotulo, opcoes, valor, aoMudar) => h('label', {}, rotulo,
  h('select', { id, onchange: (e) => aoMudar(e.target.value) },
    opcoes.map(([v, t]) => h('option', { value: v, selected: String(valor) === String(v) }, t))));

export const fontes = (item) => (item.fontes?.length ? h('p', { class: 'suave' }, 'Fonte: ', item.fontes.flatMap((f, i) => [
  i ? '; ' : '',
  f.url ? h('a', { href: f.url, target: '_blank', rel: 'noreferrer' }, f.titulo) : f.titulo,
  f.consultadoEm ? ` (consultado em ${dataBr(f.consultadoEm)})` : '',
])) : null);

export const seloRevisao = (item) => (item.revisao === 'conferida' ? null
  : h('span', { class: 'etiqueta aviso' }, item.revisao === 'importada' ? 'importada, sem explicação' : 'não revisado'));

// Tempo de estudo: conta só com a tela visível e uso nos últimos 3 minutos.
let ultimoUso = Date.now();
let acumulado = 0;
export function contarTempo() {
  for (const tipo of ['pointerdown', 'keydown', 'scroll', 'touchstart']) {
    addEventListener(tipo, () => { ultimoUso = Date.now(); }, { passive: true, capture: true });
  }
  setInterval(async () => {
    if (document.hidden || !document.body.dataset.estudando || Date.now() - ultimoUso > 180000) return;
    acumulado += 5;
    if (acumulado < 30) return;
    const hoje = dia();
    const atual = estado.tempo.find((t) => t.dia === hoje)?.segundos ?? 0;
    const soma = acumulado;
    acumulado = 0;
    await guardar('tempo', { dia: hoje, segundos: atual + soma });
  }, 5000);
}
export const estudando = (sim) => { document.body.dataset.estudando = sim ? '1' : ''; };
