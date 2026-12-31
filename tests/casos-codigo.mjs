// Trechos mostrados em questões e a saída esperada, para executar de verdade.
export default [
  { id: 'py-lista', ling: 'python', codigo: 'a = [1, 2, 3]\nb = a\nb.append(4)\nprint(len(a))', saida: '4' },
  { id: 'py-fatia', ling: 'python', codigo: 'x = [10, 20, 30, 40, 50]\nprint(x[1:3])', saida: '[20, 30]' },
  { id: 'py-default', ling: 'python', codigo: 'def add(v, acc=[]):\n    acc.append(v)\n    return acc\n\nadd(1)\nprint(add(2))', saida: '[1, 2]' },
  { id: 'py-comp', ling: 'python', codigo: 'print(sum(n * n for n in range(4) if n % 2 == 1))', saida: '10' },
  { id: 'js-tipos', ling: 'js', codigo: 'console.log(typeof null, "2" + 2, "2" * 2);', saida: 'object 22 4' },
  { id: 'js-closure', ling: 'js', codigo: 'function contador() {\n  let n = 0;\n  return () => ++n;\n}\nconst c = contador();\nc();\nconsole.log(c());', saida: '2' },
  { id: 'php-comp', ling: 'php', codigo: '<?php\nvar_dump(0 == "a");\nvar_dump("10" == "1e1");', saida: 'bool(false)\nbool(true)' },
  { id: 'php-ref', ling: 'php', codigo: '<?php\n$v = [1, 2];\nforeach ($v as &$x) { $x *= 10; }\nunset($x);\necho implode(",", $v);', saida: '10,20' },
  { id: 'js-pilha', ling: 'js', codigo: 'const p = [];\np.push(1); p.push(2); p.push(3);\np.pop();\np.push(4);\nconsole.log(p.pop(), p.pop());', saida: '4 2' },
];
