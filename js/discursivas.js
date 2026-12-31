// Redação e estudo de caso: rascunho salvo sozinho e autocorreção por critérios.
import { h } from './ui.js';
import { contarLinhas } from './logica.js';
import { estado, guardar, remover, fontes, estudando } from './nucleo.js';

export function discursivas(redesenhar, id) {
  const d = estado.discursivas.find((x) => x.id === id);
  if (!d) {
    return [
      h('h1', {}, 'Parte escrita'),
      h('p', { class: 'suave' }, 'Estudo de caso (TRF4) e redação para treino opcional (o cargo de TI do TRT-12 não tem redação). Melhor no computador.'),
      estado.discursivas.map((x) => {
        const t = estado.textos.find((y) => y.id === x.id);
        return h('a', { class: 'cartao atalho', href: `#/discursivas/${x.id}` }, h('strong', {}, x.titulo),
          h('span', { class: 'suave' }, `${x.tipo === 'redacao' ? 'Redação' : 'Estudo de caso'} · ${t?.texto ? `${contarLinhas(t.texto)} linhas escritas` : 'não começado'}${t?.nota !== undefined ? ` · autocorreção ${t.nota}` : ''}`));
      }),
    ];
  }
  const t = { id, texto: '', marcados: {}, ...estado.textos.find((x) => x.id === id) };
  const contagem = h('p', { class: 'suave', role: 'status' });
  const contar = () => {
    const n = contarLinhas(t.texto);
    contagem.textContent = `Cerca de ${n} linha(s). Limite: ${d.linhasMin ? `${d.linhasMin} a ` : 'até '}${d.linhasMax}.${n > d.linhasMax ? ' Passou do limite.' : ''}`;
  };
  let espera;
  const salvar = () => guardar('textos', t);
  const area = h('textarea', {
    rows: 20, value: t.texto, 'aria-label': 'Seu texto', spellcheck: 'false',
    oninput: (e) => { t.texto = e.target.value; contar(); clearTimeout(espera); espera = setTimeout(salvar, 600); },
    onblur: salvar,
  });
  contar();
  estudando(true);
  const nota = h('strong');
  const somar = () => {
    const n = d.criterios.reduce((s, c, i) => s + c.pontos * (t.marcados[i] ?? 0), 0);
    nota.textContent = `Nota estimada: ${n.toFixed(1)} de 10`;
    return Math.round(n * 10) / 10;
  };
  somar();
  return [
    h('h1', {}, d.titulo),
    h('div', { class: 'cartao' }, h('p', { class: 'enunciado' }, d.enunciado)),
    area, contagem,
    h('details', { class: 'cartao' },
      h('summary', {}, 'Corrigir (abra só depois de escrever)'),
      h('h2', {}, 'O que uma boa resposta traz'),
      h('ul', {}, d.esperado.map((p) => h('li', {}, p))),
      h('h2', {}, 'Critérios'),
      d.criterios.map((c, i) => h('label', {}, `${c.nome} (${c.pontos} pontos)`,
        h('select', {
          onchange: async (e) => { t.marcados[i] = Number(e.target.value); t.nota = somar(); await salvar(); },
        }, [[0, 'Não atendi'], [0.5, 'Atendi em parte'], [1, 'Atendi']].map(([v, r]) =>
          h('option', { value: v, selected: (t.marcados[i] ?? 0) === v }, r))))),
      h('p', {}, nota),
      h('p', { class: 'suave' }, 'É uma autoavaliação. Não reproduz a correção da banca.'),
      fontes(d)),
    h('div', { class: 'linha' },
      h('a', { class: 'botao', href: '#/discursivas' }, 'Voltar'),
      h('button', { onclick: async () => { if (confirm('Apagar este rascunho?')) { await remover('textos', id); redesenhar(); } } }, 'Apagar rascunho')),
  ];
}
