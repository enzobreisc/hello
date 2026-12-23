# Pendências do conteúdo de dificuldade da versão 2 (C, PHP e JavaScript)

O que o conteúdo de `c-1` a `js-5` pede e o servidor ainda não lê, ou o corretor da versão 2 ainda precisa medir. Nada aqui foi inventado nos JSONs além do que está listado: cada chave vive em `dificil.restricoes.<c|php|js>`, e as chaves que o corretor ainda não conhece devem ser ignoradas (a regra "restrições só apertam" do README vale: valor ausente usa o padrão da fase).

`max_tentativas_por_etapa` (6, ou 8 em `js-5`) e `pontos_extra` são valores sugeridos, decisão do sistema de modos.

## Chaves comuns às três linguagens

| Chave | Quem mede | Observação |
| --- | --- | --- |
| `tempo_ms` | executor de cada linguagem | O padrão da fase é 2 s; o Difícil só aperta (C e js-5 usam de 500 a 1000 ms). |
| `max_linhas_codigo` | análise do texto do jogador | Linhas que não são vazias nem só comentário. Já conferido pelo `validar_v2.py` contra a solução de referência. |
| `funcoes_proibidas` | análise do texto (sem comentários) | Nome de função seguido de `(`; em JS vale também para `Promise.all`, `innerHTML` etc. como texto. |

## C (WebAssembly no navegador, C89)

| Chave | Tarefas | O que precisa existir |
| --- | --- | --- |
| `blocos_vivos_final` | c-1, c-4, c-5 | O alocador do corretor conta `malloc`/`realloc` sem `free`. 0 = nenhum vazamento. O `jogo.h` de `verificacao/` mostra o comportamento esperado. |
| `max_chamadas_realloc` | c-1 (18), c-5 (18) | Contador de chamadas a `realloc` por teste. O valor foi medido com a solução de referência. |
| `max_chamadas_malloc` | c-3 (0) | Contador de `malloc`; 0 obriga a inverter só com ponteiros. |
| `max_chamadas_free_duplicado` | c-4 (0) | O alocador acusa `free` duplicado e `free` inválido. |
| `max_leituras_v` | c-2 | Contador de leituras do vetor (para impor "uma passada só"); exige instrumentar o vetor de teste ou contar leituras por um proxy. |

Mensagens didáticas: os erros do `erros_comuns` vêm de clang, de AddressSanitizer e do alocador do jogo. Nesta máquina não há `valgrind` nem `-fsanitize`; as soluções foram verificadas com `gcc -std=c89 -pedantic -Wall -Werror` e com o `jogo.h`. Se o corretor da v2 usar outro compilador, os textos de `padrao` precisam ser reconferidos.

## PHP (WebAssembly no navegador, PHP de 2000)

| Chave | Tarefas | O que precisa existir |
| --- | --- | --- |
| `max_chamadas_htmlspecialchars` | php-1 | Contagem de chamadas por requisição (ou análise estática do texto). |
| `max_chamadas_crypt` | php-2 | Contagem de chamadas a `crypt` por login. |
| `max_consultas_sql` | php-2 | Número de comandos no registro de SQL por requisição. |
| `max_consultas_select_por_pagina` | php-3 | Idem, só para SELECT. |
| `max_consultas_por_pagina` | php-4 | Idem, para qualquer comando. |

Funções de 2000 entregues pelo jogo (e que o corretor precisa ter): `mysql_query`, `mysql_fetch_array`, `mysql_escape_string`, `session_register`, `buscar_usuario`, `falhas_recentes`, `registrar_falha`, `limpar_falhas`. As soluções foram conferidas por um ambiente de teste em PHP/SQLite (`verificacao/php_*`) que imita essas funções; o corretor real roda em PHP/WebAssembly, então diferenças finas (ordem de `ORDER BY` de texto, mensagens de aviso do PHP) devem ser reconferidas lá. `funcoes_proibidas: ['mysql_error']` supõe que o jogo entrega `mysql_error`.

## JavaScript (Web Worker, ES2015)

| Chave | Tarefas | O que precisa existir |
| --- | --- | --- |
| `max_timers_simultaneos` | js-1 | Relógio falso que conte `setTimeout` pendentes ao mesmo tempo. |
| `timers_pendentes_final` | js-1, js-3, js-5 | O mesmo relógio, ao fim do teste. |
| `timers_criados_pelo_jogador` | js-2 | Quantidade de `setTimeout` criados pelo código do jogador. |
| `max_tarefas_simultaneas` | js-2 | 0 = usar o limite do enunciado. |
| `max_pedidos_por_url` | js-3 | A API de mentira conta pedidos por endereço. |
| `max_redesenhos_sem_mudanca` | js-4 | Contagem de escritas na raiz quando o estado não mudou. |
| `ouvintes_finais` | js-4, js-5 | O DOM de mentira conta `addEventListener` sem `removeEventListener`. |
| `max_fotos_simultaneas` | js-5 | Downloads em andamento ao mesmo tempo. |
| `pedidos_com_termo_vazio` | js-5 | A API de mentira conta pedidos com termo vazio. |

Os testes de JS rodam com relógio e rede simulados (ver `verificacao/js_vm.cjs`); o corretor real precisa da mesma simulação para que os números batam.

## Desafios que ainda são só texto

- Nenhum corretor impõe "sem vazamento de memória" se não houver o alocador instrumentado; até lá, o desafio vale só pela leitura do enunciado.
- Complexidade (c-2: uma passada) é medida por `max_leituras_v`; sem ele, só o texto do desafio vale.
- `async`/`await` não existem em 2015: o corretor de JS precisa rodar em um motor que os aceite, mas o conteúdo não os usa nem os ensina.

## O que o `validar_v2.py` não cobre

- A qualidade pedagógica dos passos guiados (apenas esquema, três códigos por tarefa e que nenhum passo repete a solução) precisa de leitura humana e de teste com pessoas que não lembram a linguagem.
- `facil.testes_explicados` (campo opcional do README) não foi escrito: vale a frase padrão do servidor.
- O Difícil não é executado: só as soluções comentadas do Fácil são rodadas contra os testes. A execução das restrições (linhas, funções proibidas) é conferida só contra a solução de referência.
- Os testes escondidos dos executores locais (`verificacao/`) são reescritas de `docs/testes/<id>.md`, não o corretor real.
