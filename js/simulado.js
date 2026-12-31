// Simulados cronometrados. O andamento é salvo: fechar o app não perde a prova.
import { h } from './ui.js';
import { dia, corrigirSimulado, respostaCerta, sortearEquilibrado, grupoNaProva, embaralhar, sortearComCotas } from './logica.js';
import { tela, estado, guardar, remover, seletor, relogio, dataBr, fontes, estudando, materia } from './nucleo.js';
import { registrar, opcoesDe, cabecalhoQuestao, botaoReportar, marcarCorrecao } from './resolver.js';
import { novoId } from './db.js';

const livre = { materias: new Set(), quantidade: 20, minutos: 60, anula: false };
let cronometro;

/** Alternativas na ordem sorteada quando o simulado foi criado. */
const opcoesNaOrdem = (s, q) => {
  const opcoes = opcoesDe(q);
  return s.ordem?.[q.id]?.map((i) => opcoes[i]) ?? opcoes;
};
const porId = () => new Map(estado.questoes.map((q) => [q.id, q]));
const gruposDe = (s) => {
  const mapa = porId();
  return s.grupos.map((g) => ({ ...g, questoes: g.ids.map((id) => mapa.get(id)).filter(Boolean) }));
};

async function comecar(dados) {
  const inicio = Date.now();
  const mapa = porId();
  const ordem = {};
  for (const id of dados.grupos.flatMap((g) => g.ids)) {
    const q = mapa.get(id);
    ordem[id] = q.tipo === 'certo-errado' ? [0, 1] : embaralhar(q.alternativas.map((_, i) => i));
  }
  const s = { id: novoId(), ordem, revisar: {}, inicio, fim: inicio + dados.minutos * 60000, marcadas: {}, entregue: null, ...dados };
  await guardar('simulados', s);
  location.hash = `#/simulados/${s.id}`;
}

function montarModelo(modelo) {
  const usadas = new Set();
  const grupos = modelo.grupos.map((g) => {
    const doGrupo = estado.questoes.filter((q) => q.tipo === 'multipla' && !usadas.has(q.id) && grupoNaProva(materia(q.materia), q.topico, modelo.id) === g.id);
    const escolhidas = sortearComCotas(doGrupo, g.quantidade, g.cotas);
    escolhidas.forEach((q) => usadas.add(q.id));
    return { nome: g.nome, peso: g.peso, ids: escolhidas.map((q) => q.id) };
  });
  comecar({ nome: modelo.nome, grupos, minutos: modelo.minutos, notaMinima: modelo.notaMinima, discursiva: modelo.discursiva });
}

export function simulados(redesenhar, id) {
  clearInterval(cronometro);
  if (id) {
    const s = estado.simulados.find((x) => x.id === id);
    if (s) return s.entregue ? resultado(s, redesenhar) : prova(s, redesenhar);
  }
  const abertos = estado.simulados.filter((s) => !s.entregue);
  const feitos = estado.simulados.filter((s) => s.entregue).reverse();
  return [
    h('h1', {}, 'Simulados'),
    abertos.map((s) => h('div', { class: 'cartao' }, h('h2', {}, `Em andamento: ${s.nome}`),
      h('div', { class: 'linha' },
        h('a', { class: 'botao principal', href: `#/simulados/${s.id}` }, 'Continuar'),
        h('button', { onclick: async () => { if (confirm('Descartar este simulado?')) { await remover('simulados', s.id); redesenhar(); } } }, 'Descartar')))),
    estado.concursos.modelos.map((m) => h('div', { class: 'cartao' },
      h('h2', {}, m.nome),
      h('p', {}, m.grupos.map((g) => `${g.quantidade} de ${g.nome.toLowerCase()} (peso ${g.peso})`).join(', '),
        ` · ${m.minutos / 60} h · média mínima ${m.notaMinima}`),
      h('p', { class: 'suave' }, m.observacao),
      h('div', { class: 'linha' }, h('button', { class: 'principal', onclick: () => montarModelo(m) }, 'Começar')))),
    h('div', { class: 'cartao' },
      h('h2', {}, 'Personalizado'),
      h('p', { class: 'suave' }, 'Sem matéria marcada, entram todas.'),
      estado.materias.map((m) => h('label', { class: 'marcar' },
        h('input', {
          type: 'checkbox', checked: livre.materias.has(m.id),
          onchange: (e) => (e.target.checked ? livre.materias.add(m.id) : livre.materias.delete(m.id)),
        }), m.nome)),
      seletor('s-qtd', 'Questões', [10, 20, 30, 40, 60].map((n) => [n, n]), livre.quantidade, (v) => { livre.quantidade = Number(v); }),
      seletor('s-min', 'Tempo', [15, 30, 60, 90, 120, 180, 240].map((n) => [n, `${n} min`]), livre.minutos, (v) => { livre.minutos = Number(v); }),
      h('label', { class: 'marcar' },
        h('input', { type: 'checkbox', checked: livre.anula, onchange: (e) => { livre.anula = e.target.checked; } }),
        'Erro anula um acerto (estilo Cebraspe)'),
      h('button', {
        class: 'principal',
        onclick: () => {
          const base = estado.questoes.filter((q) => !livre.materias.size || livre.materias.has(q.materia));
          comecar({
            nome: 'Personalizado', minutos: livre.minutos, notaMinima: 6, anulaErrada: livre.anula,
            grupos: [{ nome: 'Questões', peso: 1, ids: sortearEquilibrado(base, livre.quantidade).map((q) => q.id) }],
          });
        },
      }, 'Começar')),
    feitos.length ? h('div', { class: 'cartao' }, h('h2', {}, 'Feitos'),
      feitos.map((s) => h('p', {}, h('a', { href: `#/simulados/${s.id}` },
        `${dataBr(dia(new Date(s.inicio)))} · ${s.nome} · média ${s.media.toFixed(2)}`)))) : null,
  ];
}

function prova(s, redesenhar) {
  const questoes = gruposDe(s).flatMap((g) => g.questoes.map((q) => ({ q, grupo: g.nome })));
  let atual = Math.min(s.atual ?? 0, questoes.length - 1);
  const tempo = h('strong', { role: 'timer' });
  const corpo = h('div');
  const caixa = h('div');

  const entregar = async () => {
    clearInterval(cronometro);
    const r = corrigirSimulado(gruposDe(s), s.marcadas, s);
    Object.assign(s, { entregue: Date.now(), media: r.media });
    await guardar('simulados', s);
    for (const { q } of questoes) {
      if (s.marcadas[q.id] !== undefined) await registrar(q, respostaCerta(q, s.marcadas[q.id]));
    }
    estudando(false);
    redesenhar();
    window.scrollTo(0, 0);
  };
  const tique = () => {
    if (!tempo.isConnected && tempo.dataset.montado) return clearInterval(cronometro);
    if (tempo.isConnected) tempo.dataset.montado = '1';
    const resta = Math.max(0, Math.round((s.fim - Date.now()) / 1000));
    tempo.textContent = relogio(resta);
    if (!resta) entregar();
  };

  function mostrar() {
    const { q, grupo } = questoes[atual];
    const botoes = opcoesNaOrdem(s, q).map((o) => h('button', {
      class: 'opcao', 'aria-pressed': String(s.marcadas[q.id] === o.valor),
      onclick: async () => {
        if (s.marcadas[q.id] === o.valor) delete s.marcadas[q.id];
        else s.marcadas[q.id] = o.valor;
        await guardar('simulados', s);
        mostrar();
      },
    }, o.texto));
    const ir = async (i) => { atual = s.atual = i; await guardar('simulados', s); mostrar(); window.scrollTo(0, 0); };
    corpo.replaceChildren(
      h('p', { class: 'suave' }, `${grupo} · questão ${atual + 1} de ${questoes.length} · ${Object.keys(s.marcadas).length} marcadas`),
      ...cabecalhoQuestao(q).filter(Boolean), ...botoes,
      h('div', { class: 'linha' },
        h('button', { disabled: atual === 0, onclick: () => ir(atual - 1) }, 'Anterior'),
        h('button', { class: 'principal', disabled: atual === questoes.length - 1, onclick: () => ir(atual + 1) }, 'Próxima')),
      h('label', { class: 'marcar' }, h('input', {
        type: 'checkbox', checked: Boolean(s.revisar?.[q.id]),
        onchange: async (e) => { (s.revisar ??= {})[q.id] = e.target.checked; await guardar('simulados', s); mostrar(); },
      }), 'Marcar para revisar'),
      h('div', { class: 'mapa' }, questoes.map((x, i) => h('button', {
        class: `${s.marcadas[x.q.id] !== undefined ? 'feita' : ''}${i === atual ? ' atual' : ''}${s.revisar?.[x.q.id] ? ' rever' : ''}`,
        'aria-label': `Questão ${i + 1}`, onclick: () => ir(i),
      }, String(i + 1)))));
  }

  if (!questoes.length) return [h('p', {}, 'Não há questões para este simulado.')];
  estudando(true);
  mostrar();
  cronometro = setInterval(tique, 1000);
  tique();
  const botaoEntregar = () => h('button', {
    onclick: () => {
      const faltam = questoes.length - Object.keys(s.marcadas).length;
      if (confirm(faltam ? `Faltam ${faltam} questões. Entregar mesmo assim?` : 'Entregar a prova?')) entregar();
    },
  }, 'Entregar prova');
  caixa.append(h('div', { class: 'linha' }, botaoEntregar()));
  return [h('h1', {}, s.nome), h('div', { class: 'cartao topo' }, 'Tempo restante: ', tempo, ' ', botaoEntregar()), corpo, caixa];
}

function resultado(s, redesenhar) {
  const grupos = gruposDe(s);
  const r = corrigirSimulado(grupos, s.marcadas, s);
  return [
    h('h1', {}, s.nome),
    h('div', { class: 'cartao' },
      h('p', {}, h('strong', {}, `Média ponderada: ${r.media.toFixed(2)}`), ` (mínimo ${s.notaMinima}). `,
        r.passou ? 'Acima do mínimo.' : 'Abaixo do mínimo.'),
      r.partes.map((p) => h('p', {}, `${p.nome}: ${p.acertos} de ${p.total} · nota ${p.nota.toFixed(2)} · peso ${p.peso}`,
        p.brancos ? ` · ${p.brancos} em branco` : '')),
      r.partes.some((p) => !p.total) ? h('p', { class: 'etiqueta aviso' }, 'Algum grupo ficou sem questões.') : null,
      s.discursiva ? h('p', {}, 'Esta prova também tem parte escrita: ', h('a', { href: '#/discursivas' }, 'treinar agora'), '.') : null),
    h('h2', {}, 'Correção'),
    grupos.flatMap((g) => g.questoes).map((q, i) => {
      const marcada = s.marcadas[q.id];
      const certo = respostaCerta(q, marcada);
      const corpo = h('div');
      return h('details', {
        class: 'cartao',
        ontoggle: (e) => {
          if (!e.target.open || corpo.childNodes.length) return;
          const opcoes = opcoesNaOrdem(s, q);
          const botoes = opcoes.map((o) => h('button', { class: 'opcao' }, o.texto));
          marcarCorrecao(botoes, opcoes, opcoes.find((o) => o.valor === marcada));
          const [reportar, caixa] = botaoReportar(q);
          corpo.append(...cabecalhoQuestao(q), ...botoes,
            ...(q.explicacao ? [h('p', {}, q.explicacao)] : []), fontes(q) ?? '', reportar, caixa);
        },
      }, h('summary', {}, `${i + 1}. ${marcada === undefined ? 'Em branco' : certo ? '✓ Acertou' : '✗ Errou'}`), corpo);
    }),
    h('a', { class: 'botao', href: '#/simulados' }, 'Voltar'),
  ];
}
