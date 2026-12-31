# Estudo para concursos de TI

App web instalável (PWA), sem servidor. O progresso fica só no aparelho.

## Testar no computador

```powershell
npm run servir
```

Abra http://localhost:8123. Testes: `npm install` (uma vez) e `npm test`.

## Conteúdo

Em `conteudo/`: `questoes/`, `aulas/` e `cartoes/` (um arquivo por matéria), `materias.json` (em qual
prova cada matéria entra), `concursos.json` (modelos de simulado, situação dos concursos e plano padrão),
`discursivas.json` e `normas.json`.

Cada questão tem `id` único e fonte. Use `"revisao": "nao-revisada"` se não conferiu numa fonte.
Depois rode `npm test`. Arquivo novo entra também na lista de `sw.js`.

## Revisão periódica (a cada 6 meses)

Peça ao Claude Code, nesta pasta, para usar o agente `revisor-estudo` (em `.claude/agents/`).
Confira também os prazos em `concursos.json` e se as normas citadas continuam vigentes.

## Publicar no GitHub Pages (gratuito)

No plano gratuito o repositório precisa ser público. Antes de publicar:

1. Em GitHub > Settings > Emails, ative "Keep my email addresses private" e copie o endereço
   `...@users.noreply.github.com`. Configure-o neste repositório **antes do primeiro commit**:
   `git config user.email "ENDERECO_NOREPLY"`.
2. Confira com `git status` que nenhum PDF nem o arquivo de estudo aparece na lista.
3. Crie no GitHub um repositório público vazio chamado `estudo-concursos`.
4. Faça o commit e envie:
   `git add -A`, `git commit -m "Primeira versão"`,
   `git remote add origin https://github.com/USUARIO/estudo-concursos.git`, `git push -u origin main`.
5. No repositório: Settings > Pages > Deploy from a branch > `main` / `(root)`.

## Instalar no iPhone

Abra o endereço publicado no **Safari**, toque em Compartilhar e em "Adicionar à Tela de Início".
Abra pelo ícone uma vez com internet; depois funciona offline. Comece a estudar já pelo ícone:
o progresso do Safari e o do app instalado são separados.
