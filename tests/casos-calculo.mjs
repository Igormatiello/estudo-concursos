// Refaz por programa cada questão que cita "cálculo conferido": [id, resposta calculada].
// Texto: tem de estar na alternativa correta. Verdadeiro/falso: tem de ser o gabarito.
const vals = [true, false];
const linhas = (n) => (n === 0 ? [[]] : linhas(n - 1).flatMap((l) => vals.map((v) => [...l, v])));
const sempre = (n, f) => linhas(n).every((l) => f(...l));
const imp = (p, q) => !p || q;
const igual = (f, g) => sempre(2, (p, q) => f(p, q) === g(p, q));
const valido = (n, premissas, conclusao) => sempre(n, (...v) => !premissas(...v) || conclusao(...v));
const comb = (n, k) => (k === 0 ? 1 : (comb(n - 1, k - 1) * n) / k);
const media = (v) => v.reduce((a, b) => a + b, 0) / v.length;
const desvio = (v) => Math.sqrt(media(v.map((x) => (x - media(v)) ** 2)));
const br = (n) => n.toLocaleString('pt-BR');
const mdc = (a, b) => (b ? mdc(b, a % b) : a);
const escolher = (cond, texto) => (cond ? texto : 'CONTA NÃO BATE');

// Ana, Bia e Caio: todas as distribuições que respeitam as pistas.
const perms = [['Java', 'PHP', 'Python'], ['Java', 'Python', 'PHP'], ['PHP', 'Java', 'Python'], ['PHP', 'Python', 'Java'], ['Python', 'Java', 'PHP'], ['Python', 'PHP', 'Java']];
const validas = perms.filter(([ana, bia]) => ana !== 'Java' && ana !== 'PHP' && bia !== 'PHP');
const quemPhp = [...new Set(validas.map((p) => ['Ana', 'Bia', 'Caio'][p.indexOf('PHP')]))];

const rl = 'raciocinio-logico-';
export default [
  // "Todos concluíram": a negação é existir um que não, em todo conjunto possível.
  [`${rl}proposicoes-01`, escolher(linhas(3).every((t) => !t.every(Boolean) === t.some((x) => !x)), 'Pelo menos um servidor não')],
  [`${rl}proposicoes-02`, escolher(igual(imp, (p, q) => imp(!q, !p)) && !igual(imp, (p, q) => imp(q, p)), 'Se o alerta não foi enviado')],
  [`${rl}proposicoes-03`, escolher(igual((p, q) => !imp(p, q), (p, q) => p && !q), 'Há backup e a restauração não')],
  [`${rl}proposicoes-04`, sempre(1, (p) => p && !p)],
  [`${rl}proposicoes-05`, igual((p, q) => !(p || q), (p, q) => !p || !q)],
  [`${rl}argumentacao-01`, escolher(valido(2, (a, s) => imp(a, s) && !s, (a) => !a), 'Carla não é analista')],
  [`${rl}argumentacao-02`, valido(2, (c, a) => imp(c, a) && a, (c) => c)],
  [`${rl}argumentacao-03`, escolher(quemPhp.length === 1, `${quemPhp[0]}.`)],
  [`${rl}sequencias-01`, br(24 * (24 / 12))],
  [`${rl}sequencias-02`, br(17 + (17 - 12) + 1)],
  [`${rl}sequencias-03`, ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'][(3 + 100) % 7]],
  [`${rl}numeros-01`, br((12 * 18) / mdc(12, 18))],
  [`${rl}numeros-02`, `${20 - (3 * 4 + 5)}/20`],
  [`${rl}proporcao-01`, br((1200 / 4) * 6)],
  [`${rl}proporcao-02`, `${(3 * 8) / 4} horas`],
  [`${rl}proporcao-03`, `R$ ${br((900 / (2 + 3 + 4)) * 4)}`],
  [`${rl}porcentagem-01`, `R$ ${br((2000 * 85) / 100)}`],
  [`${rl}porcentagem-02`, `${100 - (120 * 80) / 100}% menor`],
  [`${rl}estatistica-01`, br([4, 6, 6, 9, 15][2])],
  [`${rl}estatistica-02`, br((8 * 1 + 6 * 3) / 4)],
  [`${rl}estatistica-03`, [[1, 2, 6], [4, 4, 10, 2]].every((v) => Math.abs(desvio(v) ** 2 - media(v.map((x) => (x - media(v)) ** 2))) < 1e-9)],
  [`${rl}estatistica-04`, Math.abs(desvio([11, 12, 16]) - desvio([1, 2, 6]) - 10) < 1e-9],
  [`${rl}contagem-01`, br(comb(6, 2))],
  [`${rl}contagem-02`, escolher([2, 3, 5].length / 6 === 0.5, '1/2')],
  ['redes-enderecamento-01', br(2 ** (32 - 27) - 2)],
  ['redes-enderecamento-04', `/${24 + (192).toString(2).replace(/0/g, '').length}`],
  ['ciencia-dados-ia-metricas-01', `${br(8 / 10)} e ${br(8 / 16)}`],
  ['governanca-pmbok-04', escolher(80 / 100 < 1, 'custo acima do orçado')],
];
