// Lê o texto de prova e gabarito (sem DOM, para testar no Node).

/** Separa questões no formato "12. enunciado (A) ... (E) ...". */
export function lerProva(texto) {
  const linhas = texto.replace(/\r/g, '').split('\n').map((l) => l.trim());
  const questoes = [];
  let atual = null;
  let esperado = 1;
  let base = null; // texto de apoio que vale para um intervalo de questões
  let lendoBase = false;
  for (const linha of linhas) {
    const intervalo = linha.match(/quest[õo]es\s+(?:de\s+)?(?:n[úu]meros?\s+)?(\d{1,3})\s+(?:a|até|e)\s+(\d{1,3})/i);
    if (intervalo || /^(Atenção|Instruções)\s*:/i.test(linha)) {
      base = { texto: linha, de: Number(intervalo?.[1] ?? esperado), ate: Number(intervalo?.[2] ?? esperado) };
      lendoBase = true;
      atual = null;
      continue;
    }
    // Título de seção em maiúsculas: encerra a alternativa anterior.
    if (/^[A-ZÀ-Ú][A-ZÀ-Ú0-9 ,/–-]{8,}$/.test(linha) && atual?.alternativas.length === 5) { atual = null; continue; }
    const numero = linha.match(/^(\d{1,3})\s*[.)]?(\s+(.*))?$/);
    // Só aceita o próximo número da sequência (tolerando até 2 pulos), para não confundir listas.
    if (numero && Number(numero[1]) >= esperado && Number(numero[1]) <= esperado + 2 &&
      (!atual || atual.alternativas.length >= 4 || Number(numero[1]) === atual.numero + 1)) {
      atual = { numero: Number(numero[1]), enunciado: numero[3] ?? '', alternativas: [] };
      if (base && atual.numero >= base.de && atual.numero <= base.ate) atual.textoBase = base.texto;
      lendoBase = false;
      esperado = atual.numero + 1;
      questoes.push(atual);
      continue;
    }
    if (lendoBase && linha) base.texto += `\n${linha}`;
    if (!atual || !linha) continue;
    const alt = linha.match(/^\(?([A-Ea-e])\)\s*(.*)$/);
    if (alt && alt[1].toUpperCase().charCodeAt(0) - 65 === atual.alternativas.length) atual.alternativas.push(alt[2]);
    else if (atual.alternativas.length) atual.alternativas[atual.alternativas.length - 1] += ` ${linha}`;
    else atual.enunciado += `${atual.enunciado ? '\n' : ''}${linha}`;
  }
  return questoes.filter((q) => q.alternativas.length === 5);
}

/** Aceita "1 - A", "001 A", "1.A" em qualquer disposição. Devolve { numero: 'A' }. */
export function lerGabarito(texto) {
  const mapa = {};
  for (const m of texto.matchAll(/(?<![\d])(\d{1,3})\s*[-–.:)]?\s*([A-E])(?![A-Za-zÀ-ú])/g)) mapa[Number(m[1])] ??= m[2];
  return mapa;
}

/**
 * Remonta o texto de uma página a partir dos pedaços do PDF ({x, y, texto}),
 * lendo primeiro a coluna da esquerda quando a página tem duas.
 */
export function montarPagina(itens, largura) {
  const meio = largura / 2;
  const cruzam = itens.filter((i) => i.x < meio - 10 && i.x + i.largura > meio + 10).length;
  const duas = cruzam < itens.length * 0.05 && itens.some((i) => i.x > meio) && itens.some((i) => i.x < meio);
  const colunas = duas ? [itens.filter((i) => i.x < meio), itens.filter((i) => i.x >= meio)] : [itens];
  return colunas.map((coluna) => {
    const linhas = [];
    for (const item of [...coluna].sort((a, b) => b.y - a.y || a.x - b.x)) {
      const linha = linhas.find((l) => Math.abs(l.y - item.y) < 3);
      if (linha) linha.itens.push(item);
      else linhas.push({ y: item.y, itens: [item] });
    }
    return linhas.map((l) => l.itens.sort((a, b) => a.x - b.x).map((i) => i.texto).join(' ').replace(/\s+/g, ' ').trim()).join('\n');
  }).join('\n');
}

/** Remove cabeçalhos e rodapés: linhas curtas que se repetem na maioria das páginas. */
export function tirarRepetidas(paginas) {
  const chave = (l) => l.replace(/\d+/g, '#').trim();
  const vezes = new Map();
  for (const p of paginas) for (const k of new Set(p.split('\n').map(chave))) vezes.set(k, (vezes.get(k) ?? 0) + 1);
  const limite = Math.max(2, Math.floor(paginas.length / 2) + 1);
  const repetida = (l) => l.length < 120 && !/^\(?[A-E]\)/.test(l) && !/^#\s*[.)]?$/.test(chave(l)) && vezes.get(chave(l)) >= limite;
  return paginas.map((p) => p.split('\n').filter((l) => !repetida(l)).join('\n')).join('\n');
}
