import { h, barra } from './ui.js';
import { dia, somaDias, sequencia, aproveitamento, embaralhar, filtrar, montarSessaoRapida } from './logica.js';
import { resolver } from './resolver.js';
import * as db from './db.js';

const tela = document.getElementById('tela');
const estado = { materias: [], questoes: [], respostas: [], revisoes: [], reportes: [] };
const filtro = { materia: '', topico: '', banca: '', dificuldade: '', situacao: '' };

const json = async (caminho) => {
  const r = await fetch(caminho);
  if (!r.ok) throw new Error(`Não consegui ler ${caminho}`);
  return r.json();
};

async function carregar() {
  estado.materias = (await json('conteudo/materias.json')).materias;
  estado.questoes = (await Promise.all(estado.materias.map((m) => json(`conteudo/${m.arquivo}`)))).flat();
  [estado.respostas, estado.revisoes, estado.reportes] =
    await Promise.all(['respostas', 'revisao', 'reportes'].map(db.todos));
  estado.respostas.sort((a, b) => a.quando - b.quando);
  estado.nomeTopico = (q) => estado.materias.find((m) => m.id === q.materia)
    ?.topicos.find((t) => t.id === q.topico)?.nome ?? q.topico;
}

const iniciar = (lista, titulo) => resolver(tela, lista, estado, titulo, desenhar);
const vencidas = () => {
  const ids = new Set(estado.revisoes.filter((r) => r.vence <= dia()).map((r) => r.qid));
  return estado.questoes.filter((q) => ids.has(q.id));
};
const numero = (valor, rotulo) => h('div', { class: 'cartao' }, h('strong', {}, String(valor)), h('small', {}, rotulo));
const pct = (v) => (v === null ? '—' : `${v}%`);

const telas = {
  hoje() {
    const hoje = dia();
    const doDia = estado.respostas.filter((r) => r.dia === hoje);
    const revisar = vencidas().length;
    return [
      h('h1', {}, 'Hoje'),
      h('div', { class: 'numeros' },
        numero(doDia.length, 'questões hoje'),
        numero(pct(aproveitamento(doDia)), 'de acerto hoje'),
        numero(sequencia(estado.respostas.map((r) => r.dia), hoje), 'dias seguidos')),
      h('div', { class: 'cartao' },
        h('h2', {}, 'Sessão rápida'),
        h('p', { class: 'suave' }, '8 questões, cerca de 10 minutos: primeiro as revisões do dia, depois as inéditas.'),
        h('button', {
          class: 'principal',
          onclick: () => iniciar(montarSessaoRapida(estado.questoes, estado.respostas, estado.revisoes, hoje), 'Sessão rápida'),
        }, 'Começar')),
      h('div', { class: 'cartao' },
        h('h2', {}, 'Revisão'),
        h('p', {}, revisar ? `${revisar} questão(ões) para revisar hoje.` : 'Nada para revisar hoje.'),
        h('a', { class: 'botao', href: '#/revisao' }, 'Abrir revisão')),
    ];
  },

  questoes() {
    const materia = estado.materias.find((m) => m.id === filtro.materia);
    const lista = filtrar(estado.questoes, filtro, estado.respostas);
    const seletor = (chave, rotulo, opcoes) => h('label', {}, rotulo,
      h('select', {
        id: `f-${chave}`,
        onchange: (e) => {
          filtro[chave] = e.target.value;
          if (chave === 'materia') filtro.topico = '';
          desenhar();
          document.getElementById(`f-${chave}`).focus();
        },
      }, [['', 'Todas as opções'], ...opcoes].map(([v, t]) =>
        h('option', { value: v, selected: filtro[chave] === v }, t))));
    return [
      h('h1', {}, 'Questões'),
      h('div', { class: 'cartao' },
        seletor('materia', 'Matéria', estado.materias.map((m) => [m.id, m.nome])),
        seletor('topico', 'Tópico', (materia?.topicos ?? estado.materias.flatMap((m) => m.topicos)).map((t) => [t.id, t.nome])),
        seletor('banca', 'Banca (estilo)', [...new Set(estado.questoes.map((q) => q.banca))].map((b) => [b, b])),
        seletor('dificuldade', 'Dificuldade', [['1', 'Fácil'], ['2', 'Média'], ['3', 'Difícil']]),
        seletor('situacao', 'Situação', [['ineditas', 'Ainda não respondidas'], ['erradas', 'Errei na última vez']]),
        h('p', {}, `${lista.length} questão(ões) com esses filtros.`),
        h('div', { class: 'linha' },
          [10, 20].map((n) => h('button', {
            class: n === 10 ? 'principal' : '', disabled: !lista.length,
            onclick: () => iniciar(embaralhar(lista).slice(0, n), 'Questões'),
          }, `Resolver ${Math.min(n, lista.length)}`)).slice(0, lista.length > 10 ? 2 : 1))),
    ];
  },

  revisao() {
    const hojeLista = vencidas();
    const futuras = estado.revisoes.filter((r) => r.vence > dia()).sort((a, b) => a.vence.localeCompare(b.vence));
    return [
      h('h1', {}, 'Revisão'),
      h('div', { class: 'cartao' },
        h('p', {}, `${hojeLista.length} para hoje · ${futuras.length} agendadas`),
        futuras.length ? h('p', { class: 'suave' }, `Próxima: ${futuras[0].vence.split('-').reverse().join('/')}`) : null,
        h('button', { class: 'principal', disabled: !hojeLista.length, onclick: () => iniciar(embaralhar(hojeLista), 'Revisão') }, 'Revisar agora')),
      h('p', { class: 'suave' }, 'Uma questão errada volta em 1 dia. A cada acerto na data, o intervalo cresce (3, 7, 16 e 35 dias) até ela sair da fila.'),
    ];
  },

  progresso() {
    const r = estado.respostas;
    const porId = new Map(estado.questoes.map((q) => [q.id, q]));
    const hoje = dia();
    const dias = Array.from({ length: 14 }, (_, i) => somaDias(hoje, i - 13));
    const quantas = dias.map((d) => r.filter((x) => x.dia === d).length);
    const maximo = Math.max(1, ...quantas);
    const grupos = estado.materias.map((m) => ({
      materia: m,
      respostas: r.filter((x) => porId.get(x.qid)?.materia === m.id),
      topicos: m.topicos.map((t) => ({ ...t, respostas: r.filter((x) => porId.get(x.qid)?.topico === t.id) })),
    }));
    const fracos = grupos.flatMap((g) => g.topicos)
      .filter((t) => t.respostas.length >= 5 && aproveitamento(t.respostas) < 70)
      .sort((a, b) => aproveitamento(a.respostas) - aproveitamento(b.respostas));
    const linha = (nome, lista) => h('div', {},
      h('p', {}, `${nome}: ${pct(aproveitamento(lista))} `, h('span', { class: 'suave' }, `(${lista.length} respostas)`)),
      barra(aproveitamento(lista)));
    return [
      h('h1', {}, 'Progresso'),
      h('div', { class: 'numeros' },
        numero(r.length, 'respostas'), numero(pct(aproveitamento(r)), 'de acerto'),
        numero(new Set(r.map((x) => x.dia)).size, 'dias estudados')),
      h('div', { class: 'cartao' },
        h('h2', {}, 'Questões por dia (14 dias)'),
        h('div', { class: 'dias' }, dias.map((d, i) => {
          const coluna = h('i');
          coluna.style.height = `${(60 * quantas[i]) / maximo}px`;
          return h('div', { title: `${d}: ${quantas[i]}` }, quantas[i] ? String(quantas[i]) : '', coluna, d.slice(8));
        }))),
      h('div', { class: 'cartao' },
        h('h2', {}, 'Pontos fracos'),
        fracos.length
          ? fracos.map((t) => linha(t.nome, t.respostas))
          : h('p', { class: 'suave' }, 'Aparecem aqui os tópicos com 5 ou mais respostas e menos de 70% de acerto.')),
      grupos.map((g) => h('div', { class: 'cartao' },
        h('h2', {}, g.materia.nome), linha('Total', g.respostas), g.topicos.map((t) => linha(t.nome, t.respostas)))),
    ];
  },

  ajustes() {
    const aviso = h('p', { role: 'status' });
    const arquivo = h('input', {
      type: 'file', accept: '.json,application/json',
      onchange: async (e) => {
        try {
          const backup = JSON.parse(await e.target.files[0].text());
          if (!confirm('Importar substitui o progresso deste aparelho pelo do arquivo. Continuar?')) return;
          await db.importar(backup);
          await carregar();
          desenhar();
          alert('Backup importado.');
        } catch (erro) {
          aviso.textContent = erro.message;
        } finally {
          e.target.value = '';
        }
      },
    });
    return [
      h('h1', {}, 'Ajustes'),
      h('div', { class: 'cartao' },
        h('h2', {}, 'Backup'),
        h('p', { class: 'suave' }, 'O progresso fica só neste aparelho. Exporte de vez em quando e guarde o arquivo.'),
        h('div', { class: 'linha' }, h('button', { class: 'principal', onclick: () => exportarBackup(aviso) }, 'Exportar backup')),
        h('label', {}, 'Importar backup', arquivo),
        aviso),
      h('div', { class: 'cartao' },
        h('h2', {}, `Erros reportados (${estado.reportes.length})`),
        estado.reportes.map((r) => h('div', {},
          h('p', {}, h('strong', {}, r.qid), ` (${r.dia}): ${r.texto || 'sem descrição'}`),
          h('button', {
            onclick: async () => {
              await db.apagar('reportes', r.id);
              estado.reportes = estado.reportes.filter((x) => x.id !== r.id);
              desenhar();
            },
          }, 'Resolvido')))),
      h('div', { class: 'cartao' },
        h('h2', {}, 'Instalar no iPhone'),
        h('p', {}, 'Abra o endereço do app no Safari, toque em Compartilhar e em "Adicionar à Tela de Início". Depois abra pelo ícone.')),
      h('p', { class: 'suave' }, `${estado.questoes.length} questões neste aparelho.`),
    ];
  },
};

async function exportarBackup(aviso) {
  try {
    const nome = `backup-estudo-${dia()}.json`;
    const arquivo = new File([JSON.stringify(await db.exportar())], nome, { type: 'application/json' });
    // No iPhone o compartilhamento permite salvar em Arquivos; no computador, baixa direto.
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [arquivo] })) {
      await navigator.share({ files: [arquivo] });
    } else {
      const url = URL.createObjectURL(arquivo);
      h('a', { href: url, download: nome }).click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    aviso.textContent = 'Backup gerado.';
  } catch (erro) {
    if (erro.name !== 'AbortError') aviso.textContent = `Não consegui exportar: ${erro.message}`;
  }
}

function desenhar() {
  const nome = location.hash.replace('#/', '') in telas ? location.hash.replace('#/', '') : 'hoje';
  for (const a of document.querySelectorAll('#menu a')) {
    if (a.dataset.tela === nome) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  tela.replaceChildren(...telas[nome]().flat().filter(Boolean));
}

try {
  await carregar();
  addEventListener('hashchange', () => { desenhar(); window.scrollTo(0, 0); });
  // Tocar no item de menu da tela atual também sai da resolução em andamento.
  document.getElementById('menu').addEventListener('click', (e) => {
    if (e.target.closest('a')?.getAttribute('href') === location.hash) desenhar();
  });
  desenhar();
  navigator.storage?.persist?.();
  // Sem o modo offline o app continua usável; a falha não pode cobrir a tela.
  navigator.serviceWorker?.register('sw.js')
    .catch((erro) => console.warn(`Modo offline indisponível: ${erro.message}`));
} catch (erro) {
  tela.replaceChildren(h('p', {}, `Não foi possível abrir o app: ${erro.message}`));
}
