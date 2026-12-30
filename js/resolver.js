// Resolução de uma lista de questões, com correção e explicação.
import { h } from './ui.js';
import { dia, embaralhar, proximaRevisao } from './logica.js';
import * as db from './db.js';

export function resolver(alvo, questoes, estado, titulo, aoSair) {
  let indice = 0;
  let acertos = 0;

  function mostrar() {
    if (indice >= questoes.length) return fim();
    const q = questoes[indice];
    const opcoes = q.tipo === 'certo-errado'
      ? [{ texto: 'Certo', correta: q.gabarito === true }, { texto: 'Errado', correta: q.gabarito === false }]
      : embaralhar(q.alternativas);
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
      opcoes.forEach((o, i) => {
        botoes[i].disabled = true;
        const marca = o.correta ? '✓ Correta. ' : o === escolhida ? '✗ Sua resposta. ' : '';
        if (o.correta) botoes[i].classList.add('certa');
        else if (o === escolhida) botoes[i].classList.add('errada');
        if (marca) botoes[i].prepend(h('span', { class: 'marca' }, marca));
        if (o.porque) botoes[i].append(h('span', { class: 'porque' }, o.porque));
      });
      try {
        await registrar(q, acertou);
      } catch (e) {
        retorno.append(h('p', { class: 'etiqueta aviso' }, `Não consegui salvar a resposta: ${e.message}`));
      }
      retorno.append(
        h('div', { class: 'cartao' },
          h('strong', {}, acertou ? 'Você acertou.' : 'Você errou. A questão entrou na revisão.'),
          q.explicacao ? h('p', {}, q.explicacao) : null,
          fontes(q)),
        h('div', { class: 'linha' },
          h('button', { class: 'principal', onclick: () => { indice++; mostrar(); } },
            indice + 1 < questoes.length ? 'Próxima' : 'Ver resultado'),
          h('button', { onclick: (e) => abrirReporte(e.currentTarget, q) }, 'Reportar erro')));
      responder.remove();
    }

    alvo.replaceChildren(
      h('h1', {}, titulo),
      h('p', { class: 'suave' }, `Questão ${indice + 1} de ${questoes.length}`),
      h('div', {},
        h('span', { class: 'etiqueta' }, estado.nomeTopico(q)),
        h('span', { class: 'etiqueta' }, q.banca),
        h('span', { class: 'etiqueta' }, ['fácil', 'média', 'difícil'][q.dificuldade - 1]),
        q.revisao === 'conferida' ? null : h('span', { class: 'etiqueta aviso' }, 'não revisado')),
      h('div', { class: 'cartao' },
        q.textoBase ? h('p', { class: 'texto-base' }, q.textoBase) : null,
        h('p', { class: 'enunciado' }, q.enunciado),
        q.codigo ? h('pre', {}, q.codigo) : null),
      ...botoes,
      h('div', { class: 'linha' }, responder, h('button', { onclick: aoSair }, 'Sair')),
      retorno);
    window.scrollTo(0, 0);
  }

  async function registrar(q, acertou) {
    const hoje = dia();
    const resposta = { id: db.novoId(), qid: q.id, dia: hoje, quando: Date.now(), acertou };
    await db.gravar('respostas', resposta);
    estado.respostas.push(resposta);

    const anterior = estado.revisoes.find((r) => r.qid === q.id);
    const nova = proximaRevisao(anterior, q.id, acertou, hoje);
    estado.revisoes = estado.revisoes.filter((r) => r.qid !== q.id);
    if (nova) {
      await db.gravar('revisao', nova);
      estado.revisoes.push(nova);
    } else if (anterior) {
      await db.apagar('revisao', q.id);
    }
  }

  function fontes(q) {
    return h('p', { class: 'suave' }, 'Fonte: ', q.fontes.flatMap((f, i) => [
      i ? '; ' : '',
      f.url ? h('a', { href: f.url, target: '_blank', rel: 'noreferrer' }, f.titulo) : f.titulo,
      f.consultadoEm ? ` (consultado em ${f.consultadoEm.split('-').reverse().join('/')})` : '',
    ]));
  }

  function abrirReporte(botao, q) {
    const texto = h('textarea', { rows: 3, placeholder: 'O que está errado?' });
    const caixa = h('div', { class: 'cartao' },
      h('label', {}, 'Descreva o erro', texto),
      h('button', {
        class: 'principal',
        onclick: async () => {
          const reporte = { id: db.novoId(), qid: q.id, versao: q.versao, dia: dia(), texto: texto.value.trim() };
          await db.gravar('reportes', reporte);
          estado.reportes.push(reporte);
          caixa.replaceChildren('Erro anotado. A lista fica em Ajustes.');
        },
      }, 'Salvar'));
    botao.replaceWith(h('span'));
    alvo.append(caixa);
    texto.focus();
  }

  function fim() {
    alvo.replaceChildren(
      h('h1', {}, titulo),
      h('div', { class: 'cartao' }, h('p', {}, `Você acertou ${acertos} de ${questoes.length}.`)),
      h('div', { class: 'linha' }, h('button', { class: 'principal', onclick: aoSair }, 'Voltar')));
  }

  mostrar();
}
