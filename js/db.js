// Dados do usuário: ficam só neste aparelho (IndexedDB).

const NOME = 'estudo-ti';
export const LOJAS = {
  respostas: { keyPath: 'id' }, revisao: { keyPath: 'qid' }, reportes: { keyPath: 'id' },
  cartoes: { keyPath: 'qid' }, aulas: { keyPath: 'id' }, tempo: { keyPath: 'dia' },
  simulados: { keyPath: 'id' }, textos: { keyPath: 'id' }, importadas: { keyPath: 'id' },
  config: { keyPath: 'id' },
};

let conexao;

function abrir() {
  conexao ??= new Promise((ok, erro) => {
    const pedido = indexedDB.open(NOME, 2);
    pedido.onupgradeneeded = () => {
      for (const [loja, opcoes] of Object.entries(LOJAS)) {
        if (!pedido.result.objectStoreNames.contains(loja)) pedido.result.createObjectStore(loja, opcoes);
      }
    };
    pedido.onsuccess = () => {
      pedido.result.onversionchange = () => pedido.result.close();
      ok(pedido.result);
    };
    pedido.onerror = () => erro(pedido.error);
    pedido.onblocked = () => erro(new Error('Feche as outras janelas do app e abra de novo.'));
  });
  return conexao;
}

async function transacao(lojas, modo, operar) {
  const db = await abrir();
  return new Promise((ok, erro) => {
    const t = db.transaction(lojas, modo);
    const resultado = operar((nome) => t.objectStore(nome));
    t.oncomplete = () => ok(resultado?.result);
    t.onerror = t.onabort = () => erro(t.error);
  });
}

export const todos = (loja) => transacao([loja], 'readonly', (l) => l(loja).getAll());
export const gravar = (loja, valor) => transacao([loja], 'readwrite', (l) => l(loja).put(valor));
export const apagar = (loja, chave) => transacao([loja], 'readwrite', (l) => l(loja).delete(chave));
export const novoId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export async function exportar() {
  const dados = {};
  for (const loja of Object.keys(LOJAS)) dados[loja] = await todos(loja);
  return { app: NOME, formato: 2, geradoEm: new Date().toISOString(), dados };
}

/** Substitui tudo pelo conteúdo do backup, numa única transação. Aceita o formato 1. */
export async function importar(backup) {
  const lojas = Object.keys(LOJAS);
  const obrigatorias = backup?.formato === 1 ? ['respostas', 'revisao', 'reportes'] : lojas;
  const valido = backup?.app === NOME && [1, 2].includes(backup.formato) &&
    obrigatorias.every((l) => Array.isArray(backup.dados?.[l]) &&
      backup.dados[l].every((item) => item && typeof item[LOJAS[l].keyPath] === 'string'));
  if (!valido) throw new Error('Este arquivo não é um backup deste aplicativo.');
  await transacao(lojas, 'readwrite', (l) => {
    for (const nome of lojas) {
      l(nome).clear();
      for (const item of backup.dados[nome] ?? []) l(nome).put(item);
    }
  });
}
