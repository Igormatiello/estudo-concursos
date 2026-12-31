// Importar prova em PDF: lê, deixa revisar e só então salva (só neste aparelho).
import { h } from './ui.js';
import { lerProva, lerGabarito, montarPagina, tirarRepetidas } from './importacao.js';
import { estado, guardar, remover, atualizarQuestoes, materia, seletor } from './nucleo.js';
import { novoId } from './db.js';

async function textoDoPdf(arquivo) {
  const pdfjs = await import('../vendor/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.mjs';
  const tarefa = pdfjs.getDocument({ data: await arquivo.arrayBuffer(), isEvalSupported: false });
  const pdf = await tarefa.promise;
  const paginas = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const pagina = await pdf.getPage(n);
    const { items } = await pagina.getTextContent();
    paginas.push(montarPagina(items.filter((i) => i.str.trim())
      .map((i) => ({ x: i.transform[4], y: i.transform[5], largura: i.width, texto: i.str })), pagina.getViewport({ scale: 1 }).width));
  }
  await tarefa.destroy();
  return tirarRepetidas(paginas);
}

export function importar(redesenhar) {
  const aviso = h('p', { role: 'status' });
  const revisaoArea = h('div');
  const prova = h('input', { type: 'file', accept: '.pdf,application/pdf' });
  const gabarito = h('input', { type: 'file', accept: '.pdf,application/pdf' });
  const nome = h('input', { type: 'text', placeholder: 'Ex.: TRT-12 2023, Analista TI' });

  async function ler() {
    if (!prova.files[0]) { aviso.textContent = 'Escolha o PDF da prova.'; return; }
    aviso.textContent = 'Lendo…';
    revisaoArea.replaceChildren();
    try {
      const questoes = lerProva(await textoDoPdf(prova.files[0]));
      const respostas = gabarito.files[0] ? lerGabarito(await textoDoPdf(gabarito.files[0])) : {};
      aviso.textContent = questoes.length
        ? `${questoes.length} questões encontradas. Confira cada uma antes de salvar.`
        : 'Não reconheci questões com 5 alternativas. PDFs digitalizados (imagem) não são lidos.';
      if (questoes.length) revisar(questoes, respostas);
    } catch (erro) {
      aviso.textContent = `Não consegui ler o PDF: ${erro.message}`;
    }
  }

  function revisar(questoes, respostas) {
    const linhas = questoes.map((q) => {
      const usar = h('input', { type: 'checkbox', checked: Boolean(respostas[q.numero]) });
      const textoBase = h('textarea', { rows: 4, value: q.textoBase ?? '' });
      const enunciado = h('textarea', { rows: 4, value: q.enunciado });
      const alternativas = q.alternativas.map((a) => h('textarea', { rows: 2, value: a }));
      const certa = h('select', {}, ['', 'A', 'B', 'C', 'D', 'E'].map((l) =>
        h('option', { value: l, selected: (respostas[q.numero] ?? '') === l }, l || 'sem gabarito (ou anulada)')));
      return {
        usar, textoBase, enunciado, alternativas, certa, numero: q.numero,
        no: h('details', { class: 'cartao' },
          h('summary', {}, `Questão ${q.numero} · gabarito ${respostas[q.numero] ?? '?'}`),
          h('label', { class: 'marcar' }, usar, 'Salvar esta questão'),
          h('label', {}, 'Texto de apoio (se houver)', textoBase),
          h('label', {}, 'Enunciado', enunciado),
          alternativas.map((a, i) => h('label', {}, `Alternativa ${'ABCDE'[i]}`, a)),
          h('label', {}, 'Correta', certa)),
      };
    });
    let destino = { materia: estado.materias[0].id, topico: estado.materias[0].topicos[0].id };
    const onde = h('div');
    const escolher = () => onde.replaceChildren(
      seletor('i-materia', 'Matéria', estado.materias.map((m) => [m.id, m.nome]), destino.materia,
        (v) => { destino = { materia: v, topico: materia(v).topicos[0].id }; escolher(); }),
      seletor('i-topico', 'Tópico', materia(destino.materia).topicos.map((t) => [t.id, t.nome]), destino.topico,
        (v) => { destino.topico = v; }));
    escolher();
    revisaoArea.replaceChildren(
      h('div', { class: 'cartao' }, h('p', { class: 'suave' }, 'A matéria escolhida vale para as questões salvas agora. Para uma prova com várias matérias, desmarque as outras e importe de novo para cada uma.'), onde),
      ...linhas.map((l) => l.no),
      h('button', {
        class: 'principal',
        onclick: async () => {
          const boas = linhas.filter((l) => l.usar.checked && l.certa.value);
          const origem = nome.value.trim() || prova.files[0].name;
          for (const l of boas) {
            await guardar('importadas', {
              id: `imp-${novoId()}`, ...destino, tipo: 'multipla', banca: `importada: ${origem}`, dificuldade: 2,
              textoBase: l.textoBase.value.trim() || undefined,
              enunciado: l.enunciado.value,
              alternativas: l.alternativas.map((a, i) => ({ texto: a.value, correta: 'ABCDE'[i] === l.certa.value, porque: '' })),
              fontes: [{ titulo: `${origem}, questão ${l.numero}` }], revisao: 'importada', versao: 1,
            });
          }
          atualizarQuestoes();
          aviso.textContent = `${boas.length} questões salvas neste aparelho.`;
          revisaoArea.replaceChildren();
        },
      }, 'Salvar as marcadas'));
  }

  const origens = [...new Set(estado.importadas.map((q) => q.banca))];
  return [
    h('h1', {}, 'Importar prova'),
    h('div', { class: 'cartao' },
      h('p', { class: 'suave' }, 'Os arquivos são lidos no próprio aparelho e não são enviados a lugar nenhum. Questões com figura ou tabela podem sair incompletas.'),
      h('label', {}, 'Nome da prova', nome),
      h('label', {}, 'PDF da prova', prova),
      h('label', {}, 'PDF do gabarito', gabarito),
      h('button', { class: 'principal', onclick: ler }, 'Ler arquivos'),
      aviso),
    revisaoArea,
    origens.length ? h('div', { class: 'cartao' }, h('h2', {}, 'Provas importadas'), origens.map((o) => {
      const dela = estado.importadas.filter((q) => q.banca === o);
      return h('p', {}, `${o} (${dela.length}) `, h('button', {
        onclick: async () => {
          if (!confirm(`Apagar as ${dela.length} questões desta importação?`)) return;
          for (const q of dela) await remover('importadas', q.id);
          atualizarQuestoes();
          redesenhar();
        },
      }, 'Apagar'));
    })) : null,
  ];
}
