// Telas de estudo: aulas, questões, flashcards e revisão.
import { h } from './ui.js';
import { dia, embaralhar, filtrar, proximoCartao } from './logica.js';
import { tela, estado, guardar, materia, numero, seletor, fontes, seloRevisao, dataBr, estudando } from './nucleo.js';
import { resolver } from './resolver.js';

const filtro = { materia: '', topico: '', banca: '', dificuldade: '', situacao: '' };
const escolha = { aulas: '', cartoes: '' };

export const revisoesVencidas = () => {
  const ids = new Set(estado.revisao.filter((r) => r.vence <= dia()).map((r) => r.qid));
  return estado.questoes.filter((q) => ids.has(q.id));
};
export const cartoesVencidos = () => {
  const ids = new Set(estado.cartoes.filter((r) => r.vence <= dia()).map((r) => r.qid));
  return estado.flashcards.filter((c) => ids.has(c.id));
};
export const aulaFeita = (id) => estado.aulas.some((a) => a.id === id);

export function estudar(redesenhar) {
  const atalho = (href, titulo, texto) => h('a', { class: 'cartao atalho', href }, h('strong', {}, titulo), h('span', { class: 'suave' }, texto));
  return [
    h('h1', {}, 'Estudar'),
    atalho('#/aulas', 'Aulas curtas', `${estado.licoes.filter((a) => aulaFeita(a.id)).length} de ${estado.licoes.length} concluídas`),
    atalho('#/questoes', 'Questões', `${estado.questoes.length} no banco, com filtros`),
    atalho('#/cartoes', 'Flashcards', `${cartoesVencidos().length} para revisar, ${estado.flashcards.length} no total`),
    atalho('#/revisao', 'Revisão de erros', `${revisoesVencidas().length} questão(ões) para hoje`),
  ];
}

export function aulas(redesenhar, id) {
  if (id) return aula(redesenhar, id);
  const lista = estado.materias.filter((m) => !escolha.aulas || m.id === escolha.aulas);
  return [
    h('h1', {}, 'Aulas curtas'),
    seletor('f-aulas', 'Matéria', [['', 'Todas'], ...estado.materias.map((m) => [m.id, m.nome])], escolha.aulas,
      (v) => { escolha.aulas = v; redesenhar(); }),
    lista.map((m) => h('div', { class: 'cartao' }, h('h2', {}, m.nome),
      estado.licoes.filter((a) => a.materia === m.id).map((a) =>
        h('p', {}, h('a', { href: `#/aulas/${a.id}` }, `${aulaFeita(a.id) ? '✓ ' : ''}${a.titulo}`),
          h('span', { class: 'suave' }, ` · ${a.minutos} min`))))),
  ];
}

function aula(redesenhar, id) {
  const a = estado.licoes.find((x) => x.id === id);
  if (!a) return [h('p', {}, 'Aula não encontrada.')];
  estudando(true);
  const doTopico = estado.questoesApp.filter((q) => q.materia === a.materia && q.topico === a.topico);
  return [
    h('h1', {}, a.titulo),
    h('div', {}, h('span', { class: 'etiqueta' }, materia(a.materia).nome), h('span', { class: 'etiqueta' }, `${a.minutos} min`), seloRevisao(a)),
    h('div', { class: 'cartao' }, a.texto.map((p) => h('p', {}, p))),
    h('div', { class: 'cartao' }, h('h2', {}, 'Exemplo'), h('p', { class: 'enunciado' }, a.exemplo),
      a.codigo ? h('pre', {}, a.codigo) : null),
    h('div', { class: 'cartao' }, h('h2', {}, 'Para guardar'), h('ul', {}, a.pontos.map((p) => h('li', {}, p))), fontes(a)),
    h('div', { class: 'linha' },
      h('button', {
        class: 'principal', disabled: !doTopico.length,
        onclick: async () => {
          await guardar('aulas', { id: a.id, dia: dia() });
          resolver(embaralhar(doTopico).slice(0, 4), a.titulo, () => { location.hash = '#/aulas'; redesenhar(); });
        },
      }, 'Praticar com questões'),
      h('button', {
        onclick: async (e) => { await guardar('aulas', { id: a.id, dia: dia() }); e.target.textContent = '✓ Feita'; },
      }, aulaFeita(a.id) ? '✓ Feita' : 'Marcar como feita'),
      h('a', { class: 'botao', href: '#/aulas' }, 'Voltar')),
  ];
}

export function questoes(redesenhar) {
  const m = materia(filtro.materia);
  const lista = filtrar(estado.questoes, filtro, estado.respostas);
  const campo = (chave, rotulo, opcoes) => seletor(`f-${chave}`, rotulo, [['', 'Todas as opções'], ...opcoes], filtro[chave], (v) => {
    filtro[chave] = v;
    if (chave === 'materia') filtro.topico = '';
    redesenhar();
    document.getElementById(`f-${chave}`).focus();
  });
  return [
    h('h1', {}, 'Questões'),
    h('div', { class: 'cartao' },
      campo('materia', 'Matéria', estado.materias.map((x) => [x.id, x.nome])),
      campo('topico', 'Tópico', (m ? m.topicos : estado.materias.flatMap((x) => x.topicos)).map((t) => [t.id, t.nome])),
      campo('banca', 'Banca (estilo)', [...new Set(estado.questoes.map((q) => q.banca))].map((b) => [b, b])),
      campo('dificuldade', 'Dificuldade', [['1', 'Fácil'], ['2', 'Média'], ['3', 'Difícil']]),
      campo('situacao', 'Situação', [['ineditas', 'Ainda não respondidas'], ['erradas', 'Errei na última vez']]),
      h('p', {}, `${lista.length} questão(ões) com esses filtros.`),
      h('div', { class: 'linha' },
        [10, 20].slice(0, lista.length > 10 ? 2 : 1).map((n) => h('button', {
          class: n === 10 ? 'principal' : '', disabled: !lista.length,
          onclick: () => resolver(embaralhar(lista).slice(0, n), 'Questões', redesenhar),
        }, `Resolver ${Math.min(n, lista.length)}`)))),
  ];
}

export function revisao(redesenhar) {
  const hoje = revisoesVencidas();
  const futuras = estado.revisao.filter((r) => r.vence > dia()).sort((a, b) => a.vence.localeCompare(b.vence));
  return [
    h('h1', {}, 'Revisão de erros'),
    h('div', { class: 'cartao' },
      h('p', {}, `${hoje.length} para hoje · ${futuras.length} agendadas`),
      futuras.length ? h('p', { class: 'suave' }, `Próxima: ${dataBr(futuras[0].vence)}`) : null,
      h('button', { class: 'principal', disabled: !hoje.length, onclick: () => resolver(embaralhar(hoje), 'Revisão', redesenhar) }, 'Revisar agora')),
    h('p', { class: 'suave' }, 'Uma questão errada volta em 1 dia. A cada acerto na data, o intervalo cresce (3, 7, 16 e 35 dias) até ela sair da fila.'),
  ];
}

export function cartoes(redesenhar) {
  const daMateria = estado.flashcards.filter((c) => !escolha.cartoes || c.materia === escolha.cartoes);
  const vistos = new Set(estado.cartoes.map((c) => c.qid));
  const vencidos = cartoesVencidos().filter((c) => daMateria.includes(c));
  const novos = daMateria.filter((c) => !vistos.has(c.id));
  const rodar = (lista) => {
    let i = 0;
    let sabia = 0;
    estudando(true);
    const mostrar = () => {
      if (i >= lista.length) {
        tela.replaceChildren(h('h1', {}, 'Flashcards'), h('div', { class: 'cartao' }, `Você sabia ${sabia} de ${lista.length}.`),
          h('button', { class: 'principal', onclick: () => { estudando(false); redesenhar(); } }, 'Voltar'));
        return;
      }
      const c = lista[i];
      const responder = (ok) => async () => {
        if (ok) sabia++;
        await guardar('cartoes', proximoCartao(estado.cartoes.find((x) => x.qid === c.id), c.id, ok, dia()));
        i++;
        mostrar();
      };
      const verso = h('div', {});
      const virar = h('button', {
        class: 'principal',
        onclick: () => {
          virar.remove();
          verso.append(h('div', { class: 'cartao' }, h('p', { class: 'enunciado' }, c.verso)),
            h('div', { class: 'linha' },
              h('button', { onclick: responder(false) }, 'Não sabia'),
              h('button', { class: 'principal', onclick: responder(true) }, 'Sabia')));
        },
      }, 'Ver resposta');
      tela.replaceChildren(h('h1', {}, 'Flashcards'), h('p', { class: 'suave' }, `${i + 1} de ${lista.length} · ${materia(c.materia).nome}`),
        h('div', { class: 'cartao frente' }, h('p', { class: 'enunciado' }, c.frente)), virar, verso,
        h('div', { class: 'linha' }, h('button', { onclick: () => { estudando(false); redesenhar(); } }, 'Sair')));
    };
    mostrar();
  };
  return [
    h('h1', {}, 'Flashcards'),
    seletor('f-cartoes', 'Matéria', [['', 'Todas'], ...estado.materias.map((m) => [m.id, m.nome])], escolha.cartoes,
      (v) => { escolha.cartoes = v; redesenhar(); }),
    h('p', { class: 'suave' }, 'Os flashcards resumem as aulas e não foram conferidos um a um.'),
    h('div', { class: 'numeros' }, numero(vencidos.length, 'para revisar'), numero(novos.length, 'novos'), numero(daMateria.length, 'no total')),
    h('div', { class: 'linha' },
      h('button', { class: 'principal', disabled: !vencidos.length, onclick: () => rodar(embaralhar(vencidos)) }, 'Revisar'),
      h('button', { disabled: !novos.length, onclick: () => rodar(embaralhar(novos).slice(0, 10)) }, 'Ver 10 novos')),
  ];
}
