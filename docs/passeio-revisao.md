# Passeio: revisão de telas e de tom (ENZ-218)

Conferido no navegador (Chromium, mudo) a 390 e 1440 px: `/introducao`, `/modo`, o Passeio (as 6 tarefas, com a viagem entre elas), a tela de fim do Passeio e a tela de fase com o aviso `com_ajuda`. A checagem mede alvos de toque, rolagem horizontal, texto cortado e foco por teclado.

## Telas: o que estava errado e foi corrigido

| Onde | Defeito | Correção |
| --- | --- | --- |
| `/modo` → "Nunca. Quero só ver como é." | **Quem ainda não tinha sessão caía na página inicial, não no Passeio.** `/passeio` exige jogador (visitante vale), e a tela só fazia `router.visit('/passeio')`. | Sem jogador, `Modo.tsx` faz `POST /visitante` com `volta=/passeio`. `VisitanteController` passou a aceitar `/passeio` (e só ele, além de `/fase/N`) em `volta`. Testes: `VisitanteTest` e `Modo.test.tsx`. |
| Passeio, marca `hello.*` | 32 px de altura. | `min-height: 44px`. |
| Passeio, "Glossário" | `summary` com 32 px. | 44 px. |
| Passeio, saída do terminal | `pre` com rolagem horizontal que o teclado não alcançava. | `tabIndex={0}`. |
| Passeio e fim do Passeio | Foco dependia do contorno padrão do navegador. | `:focus-visible` com contorno de 3 px na cor do texto (vale nas seis épocas). |
| Fim do Passeio, "Reler o Passeio desde o começo" | 23 px de altura. | 44 px. |
| Entrada `/`, "Ver por dentro" e "Status" | 21 px de altura. | Links em linha flexível, 44 px. |
| Fase, "Guia da linguagem" | `summary` com 32 px. | 44 px. |

Sem defeito a 390 e 1440 px: `/introducao`, `/modo`, a viagem, a tela de fim e o aviso `com_ajuda` (o aviso aparece inteiro dentro do painel, que rola). Sem rolagem horizontal em nenhuma. Os "cortes" que a checagem acusa são texto visualmente oculto (`visualmente-oculto`) ou o código do Passeio, que rola por dentro do painel de propósito.

### Fica de fora (não é desta tarefa)

- Na tela de fase a 1440 px, os segmentos da barra de tarefas (`casca-segmento`, 32×44) e a divisória "Altura do console" (18 px) são estreitos. A divisória é uma alça de arrastar, e mexer nela é mexer no layout da fase. Sugiro um ticket à parte.
- Texto do fim do Passeio: "passam a contar como feitas com ajuda". "Feitas" engana, porque a tarefa não foi feita. Sugestão: "passam a contar como tarefas com ajuda". Não troquei porque `FimDoPasseio.test.tsx` e `docs/passeio.md` citam a frase; é decisão de texto do dono.

## Tom dos 30 roteiros e da trilha curta

Lidos todos os blocos, glossários, `em_uma_frase`, `saida` e `o_que_mudou` dos 30 arquivos (a trilha curta é `asm-1`, `c-1`, `php-1`, `sql-1`, `js-1` e `md-1`; os 6 estão entre os 30). O contrato (3 frases, 280 caracteres, sem "basta", sem travessão, sem emoji) já passa em todos. O que apliquei, só em texto JSON:

- **Voz impessoal virou voz ativa.** "Pede-se a página", "anota-se", "liga-se um novo", "conta-se mais uma" soavam como manual de 1985 e destoavam do resto ("Soma ao total", "Guarda"). Trocados em `js-1`, `js-2`, `js-3` e `c-2` por "o programa pede/anota/soma…".
- **Promessas fortes demais.** `c-1` "nunca perde" → "não perde"; `js-5` "nunca mostra resultado velho" → "descarta resposta que chega atrasada"; `asm-1` "sem errar nem quando…" → "tratando a lista vazia e o total grande demais"; `md-4` "uma bateria de testes **prova**" → "**confere**" (testes não provam, e a fase não promete isso).
- `md-4`: "apenas" → "só", para casar com o resto do texto.

### Achados que deixei como estão (decisão de texto do dono)

- **Termos usados antes de explicados.** `js-5` (bloco 1) usa "debounce" e `js-4` usa `console.assert` já no bloco, e só o glossário explica. `c-4` fala em "cabeça da lista" sem definir. `md-2` usa "diff" no bloco 4 (está no glossário).
- **Glossários repetidos com palavras diferentes.** "Pilha", "DOS", "NULL", "ponteiro", "agente de IA" e "índice parcial" aparecem em 2 a 3 roteiros com redações distintas. Não é erro, mas uma frase única por termo daria mais ritmo ao Passeio.
- **Piadas internas pouco claras para quem nunca programou.** "o fiscal do TRE" (`c-2`) e "a campanha da Carol" (`js-5`) pressupõem o enredo do jogo; no Passeio solto, quem chega direto não conhece. Vale uma frase de contexto ou trocar por algo geral.
- **Comparações que ficam fracas.** `c-2` bloco 3 ("como procurar um preço na lista ordenada") não esclarece; `c-4` "demolir a casa e olhar o endereço do vizinho" é boa, mas é a única do roteiro com humor.
- **Unidade.** `js-1` usa "300 milésimos de segundo" no bloco e "milissegundo" no glossário; vale uma só forma.
- **Anacronismo a conferir.** `sql-1` diz que a loja usa PostgreSQL "em 2005" e `sql-3` fala em índice parcial. Índice parcial existe desde o PostgreSQL 7.2 (2002), então o texto fecha, mas a saída do `EXPLAIN` mostrada na `sql-3` ("Index Scan … (cost=…)") é do formato atual; para 2005 o formato é igual no essencial.
- **Nada promete o que o jogo não faz** além do que o contrato já cobre: nenhum roteiro fala de pontos, ranking, nem de testes escondidos. O Passeio só se descreve como leitura (`docs/passeio.md`).

## Ambiente da conferência

Servidor local em outra porta e banco SQLite descartável (`database/dev.sqlite`, não versionado). A porta 8123 já estava ocupada por outro processo de outra cópia do projeto, e as primeiras capturas saíram dela; foram refeitas contra esta cópia.
