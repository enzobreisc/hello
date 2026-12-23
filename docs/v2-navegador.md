# hello.*: fases que rodam no navegador (versão 2, JavaScript)

23 de dezembro de 2026

A fase 5 (2015, `hello.js`, tarefas `js-1` a `js-5`) é corrigida **no navegador**, num Web Worker. C e PHP usam o mesmo corretor do navegador no servidor (`CorretorDoNavegador`), mas ainda não têm executor nem tela.

## Ativação

Só por `HELLO_FASES_ATIVAS` (por exemplo `1,4,5,6`). O padrão da versão 1 continua `1,4,6`. Fora das fases ativas, `GET /tarefas/js-N/casos` e o envio da tentativa dão 404, então nada sai por essas rotas na versão 1.

## Os testes aqui NÃO são secretos

Na versão 1 os testes escondidos nunca vão ao navegador. Na versão 2 eles rodam no navegador, então o texto deles chega ao jogador (`app/Correcao/Navegador/casos/js-N.js`, entregue por `GET /tarefas/{id}/casos`). Isto é decisão assumida:

- Essas fases **contam para o progresso, não para o ranking**. O corretor fica em `config('hello.corretores_navegador')`, separado de `corretores`, e o ranking só lê `corretores`. A linha de `progressos` fica com `conta_no_ranking = false` e a tentativa com `origem = 'navegador'` (migration `2026_12_27_000010`). O ranking, quando existir, só lê linhas verdadeiras.
- O que continua só no servidor: `solucao_comentada` (só sai no pedido explícito do Fácil) e a mensagem de cada erro do `fim`.
- O modo Difícil continua escondendo nomes e mensagens **na tela** (o jogador vê "Teste N"), mas quem abrir o código dos casos lê o que eles conferem. Não é proteção.

## Fluxo

1. A tela chama `GET /tarefas/{id}/casos`: casos (texto JS), lista de testes, `restricoes` (só no Difícil, lidas de `dificil.restricoes.js` em `docs/dificuldade/js-N.json`) e um **selo** assinado (HMAC com `APP_KEY`: jogador, tarefa, versão, modo, validade de 4 h).
2. O navegador roda os casos num Worker novo e descartável (`resources/js/executores/`).
3. `POST /tarefas/{id}/tentativas` leva `codigo`, `chave`, `selo`, `resultados` (`id`, `passou`, `mensagem`) e `desafio` (`passou`, `mensagens`). O servidor confere o selo (falso, vencido ou de outra tarefa: 422 `selo_invalido`), exige o selo do Difícil quando o modo é Difícil, **pega os nomes dos testes da tarefa** (nunca do navegador) e trata teste ausente como reprovado. Um desafio não cumprido no Difícil reprova o último teste. A resposta é a mesma das outras fases (`ApresentadorDoModo`, etapas, tentativas do Difícil, pontos).

O selo prova que o jogador pediu os casos daquela tarefa; **não prova que os testes passaram**. Por isso é só progresso.

## O executor

- **Isolamento:** Worker sem página, cookies nem storage. O código do jogador roda numa função estrita onde `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `importScripts`, `Worker`, `postMessage`, `localStorage`, `navigator`, `globalThis`, `self`, `window` etc. são trocados por versões falsas ou bloqueadas. No escopo real do Worker os mesmos nomes, `eval`, `Function` e os construtores de função (comum, async, gerador) também são bloqueados. A palavra `import` é recusada antes de rodar.
- **Tempo:** 2 s por teste (e para o código do topo do arquivo), depois `terminate`. O teste que travou leva a culpa; os seguintes dizem "Não rodou". No Difícil `tempo_ms` só aperta.
- **Memória:** não há limite real num Worker. Há trava de alocação grande (`repeat`, `padStart`, `ArrayBuffer`, arrays tipados) e o limite de tempo; falta de memória do navegador vira "executor interrompido".
- **Saída:** 60 linhas de console, 240 caracteres por linha, 300 por mensagem.
- **Senha por execução:** toda mensagem do Worker leva uma senha que o jogador não vê; um `postMessage` forjado é descartado.
- **Prototype pollution:** fica dentro do Worker descartável; cada execução usa um novo.
- **Relógio, rede e DOM falsos:** `setTimeout`, `setInterval`, `Date.now` só andam com `avancar(ms)`; `fetch` responde o que o caso definiu; mini-DOM com `addEventListener`, `click()`, `textContent` (escapa para `innerHTML`).

## Difícil (restrições de `docs/dificuldade/js-N.json`)

Medidas durante os testes e no texto do código: linhas de código, funções proibidas (`setInterval`, `Promise.all`, `innerHTML`…), timers simultâneos/pendentes/criados, pedidos por endereço, redesenhos sem mudança, ouvintes, fotos simultâneas, pedidos com termo vazio. Divergências decididas aqui (vale o número do JSON, não o texto):

- Nas chaves de `restricoes.js`, **0 significa zero** (nenhum timer criado, nenhum pedido com termo vazio), e não "padrão da fase". Exceção: `max_tarefas_simultaneas: 0` só quer dizer "o limite do próprio teste".
- `max_linhas_codigo` em `js-2` (40) e `js-4` (45) difere do texto do `desafio_extra` (30 em ambos). O corretor usa o JSON.

## Testes

- Vitest: `resources/js/executores/casos.test.ts` (a solução de referência de `docs/testes/js-N.md`, a `solucao_comentada` e as restrições do Difícil passam; o código inicial falha), `hostil.test.ts` (código hostil contra o executor de verdade, numa thread do Node com `fetch` real e um segredo no escopo: `while(true)`, microtarefas sem fim, `fetch`/XHR/WebSocket/`importScripts`/`postMessage`, `document`/`window`/`globalThis`/`Function`/`eval`, `import()`, bomba de memória, prototype pollution, `postMessage` forjado, saída enorme, recursão) e `anfitriao.test.ts`.
- Pest: `tests/Feature/NavegadorJsTest.php` (padrão da versão 1 intacto, casos sem solução, restrições só no Difícil, selo, nomes vindos do servidor, fora do ranking).
- Navegador: as cinco `solucao_comentada` passam na tela (Worker real) em Normal e a de `js-1` no Difícil. Não há Playwright no projeto: foi conferido à mão no navegador do Orca, sempre mudo.

## Pendências

- O editor não tem realce de JavaScript (`resources/js/editor` é de outra frente): usa texto simples.
- `async`/`await` não são recusados (o enunciado fala em dialeto ES2015, mas o motor aceita).
- C e PHP: sem executor e sem tela.
