// Cria elementos sem innerHTML: o texto dos arquivos de dados nunca vira marcação.

export function h(tag, atributos = {}, ...filhos) {
  const el = document.createElement(tag);
  for (const [nome, valor] of Object.entries(atributos)) {
    if (valor === undefined || valor === null || valor === false) continue;
    if (nome.startsWith('on')) el.addEventListener(nome.slice(2), valor);
    else if (nome === 'value') el.value = valor;
    else el.setAttribute(nome, valor === true ? '' : valor);
  }
  el.append(...filhos.flat().filter((f) => f !== null && f !== undefined && f !== false));
  return el;
}

export const barra = (pct) => {
  const i = h('i');
  i.style.width = `${pct ?? 0}%`;
  return h('div', { class: 'barra' }, i);
};
