// Navegação e telas de resumo: hoje, progresso, concursos, plano e ajustes.
import { h, barra } from './ui.js';
import { dia, somaDias, sequencia, aproveitamento, montarSessaoRapida, materiasDoDia, diasAte } from './logica.js';
import { tela, estado, carregar, guardar, remover, materia, numero, pct, dataBr, contarTempo, estudando, fontes, seloRevisao } from './nucleo.js';
import { resolver } from './resolver.js';
import { estudar, aulas, questoes, revisao, cartoes, revisoesVencidas, cartoesVencidos, aulaFeita } from './estudar.js';
import { simulados } from './simulado.js';
import { discursivas } from './discursivas.js';
import { importar } from './importar.js';
import * as db from './db.js';

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const planoAtual = () => estado.config.find((c) => c.id === 'plano')?.dias ?? estado.concursos.planoPadrao;
const tempoTexto = (s) => (s < 3600 ? `${Math.round(s / 60)} min` : `${(s / 3600).toFixed(1).replace('.', ',')} h`);

function hojeTela() {
  const hoje = dia();
  const doDia = estado.respostas.filter((r) => r.dia === hoje);
  const revisar = revisoesVencidas().length;
  const cartas = cartoesVencidos().length;
  const materias = materiasDoDia(planoAtual(), hoje).map(materia).filter(Boolean);
  const ids = new Set(materias.map((m) => m.id));
  const proximas = materias.map((m) => estado.licoes.find((a) => a.materia === m.id && !aulaFeita(a.id))).filter(Boolean);
  const base = ids.size ? estado.questoes.filter((q) => ids.has(q.materia)) : estado.questoes;
  const aberto = estado.simulados.find((s) => !s.entregue);
  return [
    h('h1', {}, 'Hoje'),
    h('div', { class: 'numeros' },
      numero(doDia.length, 'questões hoje'),
      numero(pct(aproveitamento(doDia)), 'de acerto hoje'),
      numero(sequencia(estado.respostas.map((r) => r.dia), hoje), 'dias seguidos')),
    aberto ? h('div', { class: 'cartao' }, h('h2', {}, 'Simulado em andamento'),
      h('a', { class: 'botao principal', href: `#/simulados/${aberto.id}` }, 'Continuar')) : null,
    h('div', { class: 'cartao' },
      h('h2', {}, 'Sessão rápida'),
      h('p', { class: 'suave' }, '8 questões, cerca de 10 minutos: primeiro as revisões do dia, depois as inéditas.'),
      h('button', {
        class: 'principal',
        onclick: () => resolver(montarSessaoRapida(estado.questoes, estado.respostas, estado.revisao, hoje), 'Sessão rápida', desenhar),
      }, 'Começar')),
    h('div', { class: 'cartao' },
      h('h2', {}, 'Plano de hoje'),
      h('p', {}, materias.length ? materias.map((m) => m.nome).join(' e ') : 'Dia livre no plano.'),
      proximas.map((a) => h('p', {}, 'Aula: ', h('a', { href: `#/aulas/${a.id}` }, a.titulo), h('span', { class: 'suave' }, ` · ${a.minutos} min`))),
      h('div', { class: 'linha' },
        h('button', {
          disabled: !base.length,
          onclick: () => resolver(montarSessaoRapida(base, estado.respostas, estado.revisao, hoje, 10), 'Questões do plano', desenhar),
        }, '10 questões do plano'),
        h('a', { class: 'botao', href: '#/plano' }, 'Ajustar plano'))),
    h('div', { class: 'cartao' },
      h('h2', {}, 'Revisões'),
      h('p', {}, `${revisar} questão(ões) e ${cartas} flashcard(s) para hoje.`),
      h('div', { class: 'linha' }, h('a', { class: 'botao', href: '#/revisao' }, 'Questões'), h('a', { class: 'botao', href: '#/cartoes' }, 'Flashcards'))),
  ];
}

function plano() {
  const dias = structuredClone(planoAtual());
  return [
    h('h1', {}, 'Plano da semana'),
    h('p', { class: 'suave' }, 'Escolha as matérias de cada dia. Não há meta de horas.'),
    DIAS.map((nome, i) => h('details', { class: 'cartao' },
      h('summary', {}, `${nome}: ${(dias[i] ?? []).map((id) => materia(id)?.nome).filter(Boolean).join(', ') || 'livre'}`),
      estado.materias.map((m) => h('label', { class: 'marcar' },
        h('input', {
          type: 'checkbox', checked: (dias[i] ?? []).includes(m.id),
          onchange: async (e) => {
            dias[i] = e.target.checked ? [...(dias[i] ?? []), m.id] : (dias[i] ?? []).filter((x) => x !== m.id);
            e.target.closest('details').querySelector('summary').textContent =
              `${nome}: ${dias[i].map((id) => materia(id)?.nome).join(', ') || 'livre'}`;
            await guardar('config', { id: 'plano', dias });
          },
        }), m.nome)))),
    h('div', { class: 'linha' },
      h('button', { onclick: async () => { await remover('config', 'plano'); desenhar(); } }, 'Voltar ao plano padrão'),
      h('a', { class: 'botao', href: '#/hoje' }, 'Pronto')),
  ];
}

function progresso() {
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
  const segundos = (lista) => lista.reduce((s, t) => s + t.segundos, 0);
  const semana = estado.tempo.filter((t) => t.dia >= somaDias(hoje, -6));
  return [
    h('h1', {}, 'Progresso'),
    h('div', { class: 'numeros' },
      numero(r.length, 'respostas'), numero(pct(aproveitamento(r)), 'de acerto'),
      numero(new Set(r.map((x) => x.dia)).size, 'dias estudados')),
    h('div', { class: 'numeros' },
      numero(tempoTexto(segundos(semana)), 'em 7 dias'), numero(tempoTexto(segundos(estado.tempo)), 'no total'),
      numero(estado.aulas.length, 'aulas feitas')),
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
    grupos.map((g) => h('details', { class: 'cartao' },
      h('summary', {}, `${g.materia.nome}: ${pct(aproveitamento(g.respostas))}`),
      g.topicos.map((t) => linha(t.nome, t.respostas)))),
  ];
}

function concursos() {
  const hoje = dia();
  return [
    h('h1', {}, 'Concursos'),
    h('p', { class: 'suave' }, `Informações conferidas em ${dataBr(estado.concursos.atualizadoEm)}. Confirme sempre no site do órgão.`),
    estado.concursos.concursos.map((c) => h('div', { class: 'cartao' },
      h('h2', {}, c.orgao),
      h('div', {}, h('span', { class: 'etiqueta' }, c.situacao), seloRevisao(c)),
      h('p', {}, c.resumo),
      (c.datas ?? []).map((d) => {
        const faltam = diasAte(d.data, hoje);
        return h('p', {}, `${d.nome}: ${dataBr(d.data)} `, h('span', { class: 'suave' },
          faltam > 0 ? `(faltam ${faltam} dias)` : faltam === 0 ? '(hoje)' : '(já passou)'));
      }),
      fontes(c))),
    h('div', { class: 'cartao' }, h('h2', {}, 'Normas que mudaram'),
      estado.normas.map((n) => h('div', {}, h('p', {}, h('strong', {}, `${n.tema}: `), n.vigente, '. ', n.nota), seloRevisao(n), fontes(n)))),
  ];
}

function mais() {
  const atalho = (href, titulo, texto) => h('a', { class: 'cartao atalho', href }, h('strong', {}, titulo), h('span', { class: 'suave' }, texto));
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
    h('h1', {}, 'Mais'),
    atalho('#/concursos', 'Concursos e prazos', 'Situação de cada órgão'),
    atalho('#/discursivas', 'Redação e estudo de caso', 'Treino escrito com autocorreção'),
    atalho('#/importar', 'Importar prova em PDF', 'Provas e gabaritos que você baixou'),
    atalho('#/plano', 'Plano da semana', 'Matérias de cada dia'),
    h('div', { class: 'cartao' },
      h('h2', {}, 'Backup'),
      h('p', { class: 'suave' }, 'O progresso fica só neste aparelho. Exporte de vez em quando e guarde o arquivo.'),
      h('div', { class: 'linha' }, h('button', { class: 'principal', onclick: () => exportarBackup(aviso) }, 'Exportar backup')),
      h('label', {}, 'Importar backup', arquivo),
      aviso),
    h('details', { class: 'cartao' },
      h('summary', {}, `Erros reportados (${estado.reportes.length})`),
      estado.reportes.map((r) => h('div', {},
        h('p', {}, h('strong', {}, r.qid), ` (${dataBr(r.dia)}): ${r.texto || 'sem descrição'}`),
        h('button', { onclick: async () => { await remover('reportes', r.id); desenhar(); } }, 'Resolvido')))),
    h('details', { class: 'cartao' },
      h('summary', {}, 'Instalar no iPhone'),
      h('p', {}, 'Abra o endereço do app no Safari, toque em Compartilhar e em "Adicionar à Tela de Início". Depois abra pelo ícone.')),
    h('p', { class: 'suave' }, `${estado.questoesApp.length} questões do app · ${estado.importadas.length} importadas. "Não revisado" significa que não conferi o item numa fonte oficial.`),
  ];
}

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

const telas = { hoje: hojeTela, estudar, aulas, questoes, revisao, cartoes, simulados, progresso, mais, plano, concursos, discursivas, importar };
// Item do menu que fica aceso em cada tela.
const menu = { aulas: 'estudar', questoes: 'estudar', revisao: 'estudar', cartoes: 'estudar', plano: 'hoje', concursos: 'mais', discursivas: 'mais', importar: 'mais' };

function desenhar() {
  const [, pedida = 'hoje', parametro] = location.hash.split('/');
  const nome = Object.hasOwn(telas, pedida) ? pedida : 'hoje';
  for (const a of document.querySelectorAll('#menu a')) {
    if (a.dataset.tela === (menu[nome] ?? nome)) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  estudando(false);
  tela.replaceChildren(...[telas[nome](desenhar, parametro)].flat(Infinity).filter(Boolean));
}

try {
  await carregar();
  contarTempo();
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
