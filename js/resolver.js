// Resolução de uma lista de questões, com correção e explicação.
import { h } from './ui.js';
import { dia, embaralhar, proximaRevisao } from './logica.js';
import { tela, estado, guardar, remover, nomeTopico, fontes, seloRevisao, estudando } from './nucleo.js';
import { novoId } from './db.js';

export async function registrar(q, acertou) {
  const hoje = dia();
  await guardar('respostas', { id: novoId(), qid: q.id, dia: hoje, quando: Date.now(), acertou });
  const anterior = estado.revisao.find((r) => r.qid === q.id);
  const nova = proximaRevisao(anterior, q.id, acertou, hoje);
  if (nova) await guardar('revisao', nova);
  else if (anterior) await remover('revisao', q.id);
}

export const opcoesDe = (q) => (q.tipo === 'certo-errado'
  ? [{ texto: 'Certo', correta: q.gabarito === true, valor: true }, { texto: 'Errado', correta: q.gabarito === false, valor: false }]
  : q.alternativas.map((a, valor) => ({ ...a, valor })));

export const cabecalhoQuestao = (q) => [
  h('div', {},
    h('span', { class: 'etiqueta' }, nomeTopico(q)),
    h('span', { class: 'etiqueta' }, q.banca),
    h('span', { class: 'etiqueta' }, ['fácil', 'média', 'difícil'][q.dificuldade - 1]),
    seloRevisao(q)),
  h('div', { class: 'cartao' },
    q.textoBase ? h('p', { class: 'texto-base' }, q.textoBase) : null,
    h('p', { class: 'enunciado' }, q.enunciado),
    q.codigo ? h('pre', {}, q.codigo) : null),
];

/** Botão que abre a caixa de "reportar erro" logo abaixo dele. */
export function botaoReportar(q) {
  const caixa = h('div');
  const botao = h('button', {
    onclick: () => {
      botao.disabled = true;
      const texto = h('textarea', { rows: 3, placeholder: 'O que está errado?' });
      caixa.replaceChildren(h('div', { class: 'cartao' },
        h('label', {}, 'Descreva o erro', texto),
        h('button', {
          class: 'principal',
          onclick: async () => {
            await guardar('reportes', { id: novoId(), qid: q.id, versao: q.versao, dia: dia(), texto: texto.value.trim() });
            caixa.replaceChildren('Erro anotado. A lista fica em Mais.');
          },
        }, 'Salvar')));
      texto.focus();
    },
  }, 'Reportar erro');
  return [botao, caixa];
}

export function resolver(questoes, titulo, aoSair) {
  let indice = 0;
  let acertos = 0;
  const sair = () => { estudando(false); aoSair(); };

  function mostrar() {
    if (indice >= questoes.length) return fim();
    const q = questoes[indice];
    const opcoes = q.tipo === 'certo-errado' ? opcoesDe(q) : embaralhar(opcoesDe(q));
    let escolhida = null;

    const botoes = opcoes.map((o) => h('button', {
      class: 'opcao', 'aria-pressed': 'false',
      onclick: (e) => {
        escolhida = o;
        for (const b of botoes) b.setAttribute('aria-pressed', String(b === e.currentTarget));
        responder.disabled = false;
      },
    }, o.texto));

    const retorno = h('div', { 'aria-live': 'polite' });
    const responder = h('button', { class: 'principal', disabled: true, onclick: corrigir }, 'Responder');

    async function corrigir() {
      responder.disabled = true;
      const acertou = escolhida.correta;
      if (acertou) acertos++;
      marcarCorrecao(botoes, opcoes, escolhida);
      try {
        await registrar(q, acertou);
      } catch (e) {
        retorno.append(h('p', { class: 'etiqueta aviso' }, `Não consegui salvar a resposta: ${e.message}`));
      }
      const [reportar, caixa] = botaoReportar(q);
      retorno.append(
        h('div', { class: 'cartao' },
          h('strong', {}, acertou ? 'Você acertou.' : 'Você errou. A questão entrou na revisão.'),
          q.explicacao ? h('p', {}, q.explicacao) : null,
          fontes(q)),
        h('div', { class: 'linha' },
          h('button', { class: 'principal', onclick: () => { indice++; mostrar(); } },
            indice + 1 < questoes.length ? 'Próxima' : 'Ver resultado'),
          reportar),
        caixa);
      responder.remove();
    }

    tela.replaceChildren(
      h('h1', {}, titulo),
      h('p', { class: 'suave' }, `Questão ${indice + 1} de ${questoes.length}`),
      ...cabecalhoQuestao(q),
      ...botoes,
      h('div', { class: 'linha' }, responder, h('button', { onclick: sair }, 'Sair')),
      retorno);
    window.scrollTo(0, 0);
  }

  function fim() {
    tela.replaceChildren(
      h('h1', {}, titulo),
      h('div', { class: 'cartao' }, h('p', {}, `Você acertou ${acertos} de ${questoes.length}.`)),
      h('div', { class: 'linha' }, h('button', { class: 'principal', onclick: sair }, 'Voltar')));
  }

  estudando(true);
  mostrar();
}

export function marcarCorrecao(botoes, opcoes, escolhida) {
  opcoes.forEach((o, i) => {
    botoes[i].disabled = true;
    const marca = o.correta ? '✓ Correta. ' : o === escolhida ? '✗ Sua resposta. ' : '';
    if (o.correta) botoes[i].classList.add('certa');
    else if (o === escolhida) botoes[i].classList.add('errada');
    if (marca) botoes[i].prepend(h('span', { class: 'marca' }, marca));
    if (o.porque) botoes[i].append(h('span', { class: 'porque' }, o.porque));
  });
}
