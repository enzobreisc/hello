# hello.*: fases que rodam no navegador (versão 2, JavaScript)

23 de dezembro de 2026

A fase 5 (2015, `hello.js`, tarefas `js-1` a `js-5`) é corrigida **no navegador**, num Web Worker. C e PHP usam o mesmo corretor do navegador (`CorretorDoNavegador`) e estão descritos na segunda parte deste arquivo.

## Ativação

Por `HELLO_FASES_ATIVAS`. O padrão agora são as seis fases (`1,2,3,4,5,6`); `1,4,6` volta à rota da versão 1, com pontes. Fora das fases ativas, `GET /tarefas/js-N/casos` e o envio da tentativa dão 404, então nada sai por essas rotas na versão 1.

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
- Pest: `tests/Feature/NavegadorJsTest.php` (rota da versão 1 intacta, casos sem solução, restrições só no Difícil, selo, nomes vindos do servidor, fora do ranking).
- Navegador: as cinco `solucao_comentada` passam na tela (Worker real) em Normal e a de `js-1` no Difícil. Não há Playwright no projeto: foi conferido à mão no navegador do Orca, sempre mudo.

## Pendências

- O editor tem realce de C, PHP e JavaScript (ENZ-182): leitor próprio em `resources/js/editor/linguagens/`, carregado sob demanda (chunk de 9 KB). Não lê expressão regular de JavaScript (`/"/` abre uma string).
- `async`/`await` não são recusados (o enunciado fala em dialeto ES2015, mas o motor aceita).
- C e PHP: sem executor e sem tela.

---

# Fases de C e PHP no navegador (versão 2)

C (fase 2, 1989) e PHP (fase 3, 2000) são corrigidas **dentro do navegador do jogador**, num Web Worker, como a de JavaScript descrita acima. Esta parte vale para as duas.
Este arquivo explica o que cada uma usa, por quê, onde estão os limites e o que não foi feito. 

## O que vale e o que não vale

* O resultado vem do navegador, então **não é autoritativo**: conta como progresso e **nunca** como ranking (`tentativas.origem = navegador`,
  `progressos.conta_no_ranking = false`). O servidor confere só a forma (ids dos testes, tamanho das mensagens) e um **selo** assinado:
  prova que aquele jogador pediu os testes daquela tarefa, naquele modo, nas últimas 4 h. Não prova que os testes rodaram.
* Os testes **não são mais escondidos** nestas fases: eles vão no pacote JavaScript da página (TypeScript em `resources/js/executores/{c,php}/testes`).
  Quem abrir o código-fonte vê os testes e as soluções de referência não, mas nada impede de ler o que cada teste confere. A regra do projeto
  "os testes escondidos nunca vão para o navegador" valia para a versão 1 (corretor no servidor); aqui é o trade-off consciente da versão 2.
  A solução comentada continua só no servidor.
* O código do jogador é hostil: ele roda num Worker descartável, sem rede, sem acesso à página, com tempo e memória limitados.

## Fluxo

1. A tela (`useJogo.executar`) pede `GET /tarefas/{id}/casos`: nomes e ids dos testes, as restrições do Difícil (só no Difícil, só da linguagem da fase)
   e o selo. Para C e PHP o campo `casos` vem vazio (os testes já estão no pacote).
2. `executores/ponte.ts` abre o executor da linguagem (`c/executor.ts` ou `php/executor.ts`), roda **todos** os testes da tarefa e devolve a mesma forma
   do executor de JavaScript (`SaidaDeExecucao`), então a tela não sabe qual linguagem rodou.
3. A tela mostra o resultado por teste na hora e envia ao servidor `{codigo, chave, selo, resultados[], desafio}`. O `TentativaController` +
   `CorretorDoNavegador` aplicam o modo (Fácil/Normal/Difícil), a etapa, as tentativas, os pontos e devolvem a resposta no mesmo formato das outras fases.

Contrato dos executores de C e PHP: `Executor.rodar(codigo, casos, limites) -> ResultadoDeExecucao` em `resources/js/executores/tipos.ts`
(`ExecutorEmWorker` é a implementação comum, com a fábrica de Worker de cada linguagem).

## Limites e isolamento (C e PHP)

| Proteção | Como |
|---|---|
| Tempo | 2 s **por teste** (o relógio do Worker recomeça a cada teste terminado, depois do `pronto`). No PHP também **a cada requisição terminada** (mensagem `batida`): o teste do portal faz 14 requisições de ~150 ms e passava de 2 s sem estar preso (achado da QA de 23/12); uma requisição que não volta em 2 s continua sendo morta. Estourou: `Worker.terminate()`, o teste que travou reprova com "Tempo esgotado" e os seguintes com "Não rodou". O Difícil aperta com `restricoes.tempo_ms` (nunca afrouxa). |
| Laço infinito | C: o código gerado confere o relógio a cada 16 384 voltas (para sozinho com a mesma mensagem) e, se nada o parar, o `terminate`. PHP: só o `terminate` (o PHP do navegador não tem alarme). |
| Memória | C: memória linear de 64 MB (`memoriaMb`); `malloc` gigante devolve NULL; recursão sem fim vira "estouro de pilha". PHP: `memory_limit=64M`; estourar mata o script, o teste reprova e o motor é recarregado para o teste seguinte. |
| Rede | `isolarWorker()` apaga `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `importScripts`, `Worker`, `indexedDB`, `caches`, `navigator`… do escopo **depois** de carregar os binários e **antes** de qualquer código do jogador. PHP: `file_get_contents`, `fopen`, `curl_*`, `include`, `exec`, `system`, crases etc. são trocados por "undefined function" na reescrita do código; `vrzno_*` (a ponte com o JavaScript do php-wasm) também. |
| Acesso à página | Worker não tem `window`/DOM. As mensagens do Worker só valem com a "senha" da execução (no JavaScript); em C e PHP o código do jogador não consegue chamar `postMessage`. |
| Saída | 4 KB de saída padrão (C) / primeira página (PHP); 60 linhas de 240 caracteres na tela. |
| HTML do jogador | A página que o PHP monta aparece num `iframe sandbox=""` (sem script, sem formulário, sem mesma origem): nunca entra no DOM do jogo. |

## C: compilador próprio em TypeScript (não é WebAssembly)

**Pedido:** compilador/interpretador de C no navegador com `malloc/realloc/free`, ponteiros e checagem de vazamento e erro de memória.

**O que foi avaliado (grátis):** nenhuma toolchain de C→WebAssembly utilizável sem custo foi encontrada de forma que coubesse no projeto: não há
`emcc`/`wasm-ld`/clang nesta máquina nem no CI, os pacotes npm de "tcc em wasm" não existem mantidos com licença clara, e um clang em wasm
pesa dezenas de MB. Mesmo achando um, os testes pedem coisas que o WebAssembly puro não dá: contar chamadas a `realloc`, falhar a n-ésima
`malloc`, saber que um bloco está liberado ("use depois de free") e achar estouro de pilha pedem um alocador e uma memória instrumentados.

**Escolha:** um compilador de C89/C99 parcial escrito em TypeScript (`resources/js/executores/c/`): pré-processador → parser → gerador
de JavaScript (`new Function`) sobre uma **memória linear de verdade** (`ArrayBuffer`, modelo ILP32: `int`, `long` e ponteiro de 4 bytes).
É **interpretação em JavaScript, não WebAssembly** (o pedido original falava em Wasm; para C isso não se cumpre, e a justificativa é a acima).

* **Memória instrumentada:** cada byte tem um byte-sombra (inválido, válido, liberado, só leitura). Leitura/escrita fora de bloco, depois do `free`,
  em NULL, em literal de texto, fora do quadro de pilha (há vãos entre as variáveis), `free` duplicado ou de ponteiro inválido, divisão por zero:
  tudo vira falha com mensagem em português **e a etiqueta técnica do AddressSanitizer** (`heap-buffer-overflow`, `heap-use-after-free`,
  `double-free`…), que é o que os `erros_comuns[].padrao` do modo Fácil procuram. Blocos liberados são preenchidos com `0xDD`; novos, com `0xCD`.
* **Contadores:** chamadas a `malloc/calloc/realloc/free`, blocos vivos no fim, leituras de `v` (`max_leituras_v`), falha injetada na n-ésima alocação.
  Isso é o que `docs/dificuldade/pendencias_v2.md` pede para C (`blocos_vivos_final`, `max_chamadas_*`, `max_leituras_v`, `funcoes_proibidas`, `max_linhas_codigo`, `tempo_ms`).
* **Compilador exigente como em 1989:** declaração depois de comando e `for (int i…)` são erro (C89); `#include` só dos cabeçalhos que existem no jogo;
  mensagens de erro de compilação com a linha e uma frase no estilo do clang.
* **Testes:** 47 (`c-1`…`c-5`, 3 etapas cada) em `c/testes/c1.ts…c5.ts`, ids iguais aos de `docs/tarefas.v2.json`.

**Limites conhecidos do C:** `float` é arredondado para 32 bits (`Math.fround`) e `double` é o do JavaScript; `long long` é um `double` exato até 2^53;
sem `scanf`, arquivos, `setjmp`, `goto` (recusado de propósito), bit-fields, `varargs` definidos pelo jogador, `union` com ponto flutuante sobreposto a inteiro;
`printf` não implementa `%n`, `%a` nem localidade. Fora do conjunto que as 5 tarefas usam, não foi testado. Comportamento indefinido do C (que o gcc deixaria passar) aqui costuma **parar com erro** — de propósito.

## PHP: php-wasm + SQLite de mentira

**Escolha:** `php-wasm` 0.2.0 (PHP **8.3.11** em WebAssembly, licença dupla Apache-2.0 OU GPL-2.0; usada sob a Apache-2.0) para o motor, e `sql.js`
(SQLite em WebAssembly, MIT, 0,7 MB, vem pelo npm e entra no pacote do Worker) para o "banco de mentira". O build do php-wasm não tem SQLite/PDO-sqlite, então o banco fica
no JavaScript e o PHP o chama de forma síncrona pela ponte `vrzno_eval` (que o código do jogador não pode usar).

**As funções de 2000, escritas por nós** (`php/prelude.ts`, um prelúdio em PHP que roda antes do código do jogador):
`$HTTP_POST_VARS`/`$HTTP_GET_VARS`/`$HTTP_COOKIE_VARS`/`$HTTP_SERVER_VARS`, `session_register`, `session_is_registered`, `mysql_connect/select_db/close`,
`mysql_query`, `mysql_fetch_array/assoc/row`, `mysql_num_rows`, `mysql_affected_rows`, `mysql_insert_id`, `mysql_error/errno`, `mysql_escape_string`,
`mysql_real_escape_string`, e as funções do jogo `buscar_usuario`, `falhas_recentes`, `registrar_falha`, `limpar_falhas` (relógio falso: `Cliente.avancar`).
O jogador usa `session_start`, `session_unset`, `session_destroy`, `header`, `crypt` e `htmlspecialchars` do PHP de verdade, mas o código dele é
**reescrito pelo tokenizador do PHP** para chamar versões que registram o uso (cabeçalhos, contagens de `crypt`/`htmlspecialchars`/SQL, sessão, avisos).
`exit`/`die` viram uma exceção que o prelúdio trata. Avisos e erros do PHP viram "avisos" que reprovam os testes (o contrato diz que página de 2000 não pode vazá-los).

**Diferenças do MySQL de 2000 que o banco de mentira imita:** um comando por `mysql_query` (dois comandos separados por `;` dão erro de sintaxe);
aspas escapadas com barra invertida (`\'`, `\\`, `\0`…) são traduzidas para o SQLite; `mysql_escape_string` escapa como o MySQL (barra), então
`addslashes` e `mysql_escape_string` funcionam e quem monta SQL sem escapar quebra como quebraria. **Não imita:** tipos do MySQL (`total` é texto), `LIMIT` com
expressão, funções do MySQL que o SQLite não tem, collation, índices. As tarefas só usam `SELECT/INSERT/DELETE` simples, `ORDER BY` e `LIMIT a, b`.

**Charset:** o PHP lê o código e escreve a página em bytes; o motor trata cada caractere de 0 a 255 como um byte ISO-8859-1. Letras fora do ISO-8859-1 no código do
jogador (emoji, `—`) viram `?`. `htmlspecialchars` sem o 3º argumento usa UTF-8 e devolve vazio para `é` em ISO-8859-1 (como o PHP real; o teste `php-1-e2-t3` depende disso).

**Cada requisição** roda num PHP limpo: depois de cada uma o motor chama `php.refresh()` (~4 ms), que zera funções e variáveis; se o PHP morrer (memória, erro fatal do motor)
a instância é descartada e recarregada.

**Testes:** 49 (`php-1`…`php-5`) em `php/testes/php1.ts…php5.ts`. Um "navegador de mentira" (`php/cliente.ts`) guarda cookie e sessão entre requisições, e o arquivo
`sair.php` do jogador entra no texto depois de uma linha `// sair.php`. `docs/testes/php-1.md` diz que o POST sem o campo `nome` mostra "Escreva o seu nome."; a solução
oficial não mostra (só o formulário), então o teste aceita as duas coisas, desde que não haja aviso do PHP.

**Medidas do Difícil (PHP):** `max_linhas_codigo`, `funcoes_proibidas` (por tokens, sem contar comentário nem texto), `max_chamadas_htmlspecialchars`, `max_chamadas_crypt`,
`max_consultas_sql`, `max_consultas_select_por_pagina`, `max_consultas_por_pagina` (o maior número visto numa só requisição). Descumpriu: o **último teste reprova** com
"Desafio extra do Difícil não cumprido: …" e a tela lista cada violação. (Em C: as restrições da lista acima, incluindo `blocos_vivos_final`.)

## Como obter o PHP em WebAssembly (build, CI e produção)

O binário (12 MB) **não fica no git**. `npm ci && npm run wasm:php` copia o necessário de `node_modules/php-wasm` para `public/wasm/php/` e confere o
nome do `.wasm` e o **sha256** contra `public/wasm/php/MANIFESTO.json`. Hash ou nome diferente: o script imprime "ATENÇÃO", sai com código 1 e o passo falha.
Ficam versionados só `LICENCA`, `LICENCA-APACHE-2.0.txt`, `NOTICE` e `MANIFESTO.json`. O arquivo só é baixado pelo navegador quando o jogador abre a fase de PHP
(`import()` dinâmico dentro do Worker); o carregamento custa ~1 s a cada execução (um Worker novo por vez, com o `.wasm` em cache do navegador).

| Onde | Passo |
| --- | --- |
| Desenvolvimento | `npm ci && npm run wasm:php`, uma vez |
| CI (`.github/workflows/ci.yml`, job `front`) | `npm ci`, **`npm run wasm:php`** (confere o hash), `tsc`, `vitest`, `build` |
| Produção (Render, sem Dockerfile ainda) | `npm ci && npm run build:producao` (= `npm run wasm:php && vite build`); o `public/wasm/php/` precisa estar no contêiner final, junto com `public/build/` |

Para trocar a versão do `php-wasm`: mude `package.json`, rode `npm run wasm:php`, copie o novo `arquivo` e `sha256` que ele imprime para o `MANIFESTO.json` e revise a licença.

**Se o binário faltar** (servidor que não rodou o passo, ou arquivo apagado), só a fase de PHP é afetada. O Worker responde "O PHP não carregou: o motor de PHP (WebAssembly)
não está instalado neste servidor…"; a tela mostra o aviso "Correção indisponível" com essa frase, **nada é enviado ao servidor e nenhuma tentativa é gasta** (inclusive no Difícil),
e as fases de C e JavaScript e as de servidor seguem normais. Há teste de unidade (`ponte.test.ts`) e a passada de QA do navegador confere a tela (`docs/qa.md`).

## O que foi verificado e o que não

* **Verificado:** vitest (soluções de referência **e** cada etapa de `solucao_comentada` passam nos testes da etapa para as 10 tarefas; código hostil; Difícil), `tsc`, `npm run build`,
  Pest (selo, restrições, aprovação, reprovação, não-ranking), as duas telas abertas no navegador do Orca em 1440 e 390 px, com a execução real no Worker (C compilando e reprovando testes
  com o código inicial; PHP renderizando a página do jogador).
* **Não verificado:** Safari e Firefox (só o navegador embutido do Orca, que é Chromium); o tempo de 500 ms de `tempo_ms` do Difícil de C numa máquina lenta; o desempenho do PHP
  com o `.wasm` fora do cache; o jogo inteiro de ponta a ponta com a conta real (as soluções foram executadas pelos testes, não digitadas na tela); leitor de tela nas duas telas novas;
  o realce de sintaxe de C e PHP (o editor é de outra frente; aqui o código aparece em uma cor só, como nos protótipos).
* **Fora do escopo:** infra e deploy; SQLite/WebAssembly para C; ranking para fases do navegador.
