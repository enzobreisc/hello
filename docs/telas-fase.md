# hello.\*: telas jogáveis da fase

22 de dezembro de 2026

A página `Fase` (`resources/js/paginas/Fase.tsx`) serve as três fases da versão 1 com um hook (`fase/useJogo.ts`) e um layout por época: `LayoutAssembly` (1985), `LayoutSql` (2005) e `LayoutIa` (2026). Cores, fontes e medidas vêm de `design/epocas/*.css` (variáveis `--ep-*`); só o CSS de composição está em `resources/js/fase/fase.css`.

## A mesa (direção v2)

A demanda chega pela mesa da época (`canais/<ano>`, escolhida por `canais/registro.ts`; época sem canal usa `canais/geral`). `fase/mesa/useMesa.ts` guarda o estado e `MesaDaEra` é a camada de tela cheia, com só dois controles no canto: o nome do jogador (editável) e o botão que leva ao código.

- Ao abrir a fase: abertura (fase 1) ou ponte (demais), em grupos por época; depois a demanda da tarefa, com a animação de chegada do canal. `Esc` ou o botão seguem adiante.
- Dentro da fase, o enunciado vem do `pedido` da última mensagem recebida (a demanda inteira fica em "A demanda inteira"), com "Abrir a conversa" e a contagem de não lidas.
- Ao vencer uma etapa, a resposta da tentativa traz a mensagem seguinte; ao concluir, o fechamento. Os dois chegam como aviso com o desenho da época (`Notificacao`), e "Ler" abre a mesa nela.
- A mesa aberta deixa o código `inert` por baixo. `prefers-reduced-motion` troca as animações por um fade.
- Cada canal é um pacote próprio (`canais/registro.ts`, import dinâmico): a fase baixa os das épocas da chegada ao abrir, e a espera mostra a cor do tampo da época. A mesa sai em 200 ms (`mesa/useSaida.ts`) e, ao terminar de sair, põe o foco em "Abrir a conversa".
- Sem arquivo de mensagens, a página mostra o enunciado de sempre.

## O que a página faz

- **Enunciado e história:** `enunciado` sempre à vista, `historia` numa seção recolhida.
- **Editor:** CodeMirror 6 (`@codemirror/state`, `view` e `commands`, a única dependência nova). A linha `hl` fica destacada e acompanha o texto quando o jogador edita acima dela. `Ctrl/Cmd+Enter` executa; `Esc` e depois `Tab` saem do editor (o `Tab` sozinho indenta). Realce de SQL só em 2005, diff em 2026. O código de cada tarefa é guardado em `localStorage` (por id e versão da tarefa) e "Código inicial" volta ao do arquivo.
- **Progresso:** "Tarefa N de 5" (a quinta é o desafio de fase), contador `feitas/5`, três etapas com a atual destacada e o objetivo dela.
- **Envio:** `POST /tarefas/{tarefa}/tentativas` com chave única por envio (uma falha de rede com o mesmo código reaproveita a chave, então não conta tentativa dobrada). Resultado por teste (nome, passou, mensagem), agrupado por etapa. Nunca há entrada nem saída escondida: o servidor não manda.
- **Estados:** corrigindo (`aria-live`), erro de rede, limite de envios (429: botão desligado e contagem de `Retry-After`), sessão expirada (botão de recarregar), correção indisponível (503: aviso informativo, não erro do jogador) e jogador ausente (botão de visitante).
- **Pistas:** `POST /tarefas/{tarefa}/pistas`, uma por vez, três níveis, com confirmação que mostra o desconto de pontos. Explica quantas tentativas faltam quando o servidor ainda não libera.
- **Fim da fase:** com as 5 tarefas concluídas, "Fechar a fase" (ou "Ver o final" em 2026) leva ao prop `proxima` (`/viagem/N` ou `/final`, conforme `HELLO_FASES_ATIVAS`).
- **Doc de ajuda:** `dt`, `db` e `de` num diálogo com foco no botão de fechar, `Esc` fecha e o foco volta a quem abriu.

## Assembly (1985): o passo a passo

O monitor CRT tem duas abas: **Código** e **Passo a passo**. A segunda reproduz o traço de `exemplo` sem falar com o servidor (`fase/reprodutor.ts`, testado para frente e para trás): avançar, voltar, tocar com 4 velocidades, barra de posição, registradores (o que mudou no passo fica marcado), flags, pilha, memória da área de dados (bytes que mudaram marcados), saída e o programa com a próxima instrução. Teclado: setas, `Home` e `End` na região. Traço com erro de montagem mostra só a mensagem; execução interrompida ou com erro mostra o aviso ao chegar ao fim.

## SQL (2005)

Resultado em tabela e plano do `EXPLAIN` (uma coluna `QUERY PLAN` vira bloco monoespaçado). Antes de executar, a tela mostra o estado de partida da tarefa (`tela.res` e `tela.msg`). Contrato esperado do servidor em `exemplo` quando houver corretor de SQL: `{"res": {cols, lin}, "plano": {cols, lin}, "msg": "Consulta: 0,01 s"}`; o que vier substitui o estado de partida.

## IA (2026)

Frota de agentes, terminal e editor das mudanças como no protótipo. `ExecucaoDoAgente` mostra passos, ferramentas, tokens e custo, e aceita a execução inteira (`exemplo: {passos, tokens, custo, gravada}`) ou aos poucos: se a resposta vier como `application/x-ndjson`, cada linha `{"tipo": "passo", "passo": {...}}` entra na lista na hora e `{"tipo": "fim", "resposta": {...}}` fecha o envio (a lista é `aria-live`). Execução gravada (cota do dia) ganha um aviso.

**Partida do agente.** O botão "Ver o agente trabalhar" do terminal chama `POST /agentes/partida` com `fetch` + `ReadableStream` (o endpoint é POST, então não serve `EventSource`; o parser SSE está em `fase/partida.ts`). Passos, ferramentas (com o resultado ou "negado"), tokens, custo e cota entram na lista conforme chegam. Sem chave ou sem cota o servidor manda uma gravação e o aviso dele aparece; a gravação chega de uma vez, então é solta com 450 ms entre os eventos, e sem pausa com "reduzir movimento". "Parar" aborta a requisição e mantém o que já apareceu. Falha de rede, sessão (401/419), limite por minuto (429, com contagem), evento `erro` e conexão que fecha antes do `fim` viram aviso. Sair da tela também aborta.

**Tarefas md.** Os diffs, o formato de cada texto e as contas do cenário estão no enunciado, no código inicial e na ajuda de cada tarefa (revisão feita contra o que o corretor exige).

## Corretores ligados

As três fases da versão 1 têm corretor: Assembly (`app/Montador`), SQL (`app/BancoDescartavel`, `docs/sql.md`) e IA (`app/Agentes`, `docs/agentes.md`). O 503 `indisponivel` só aparece quando uma fase **ativa** não tem corretor registrado, e a tela mostra "Correção indisponível" sem gastar tentativa. A partida do agente é pedida pelo painel do terminal (`PainelDaPartida`, ver "IA (2026)"); o `CorretorAgentes` não devolve `exemplo`.

## Acessibilidade e responsivo

Foco visível em tudo, alvos de 44 px, `aria-current` na tarefa e na etapa, resultados com texto (passou / não passou) além do ícone, regiões `aria-live` para status e passos, diálogo com foco preso, `prefers-reduced-motion` nos indicadores. Até 1100 px as telas viram uma coluna e a página rola (capturas de 1024 px em `docs/telas-fase/`).

## Capturas (`docs/telas-fase/`)

`fase1-passo-a-passo.png`, `fase4-indisponivel.png`, `fase6-indisponivel.png` (1280 × 800) e `fase{1,4,6}-1024.png`.

## Pendências

- O `hl` de uma tarefa continua apontando a linha do código inicial; depois de substituir o texto inteiro a marca fica na primeira linha.
- Visual do "Passo a passo" em 1985 usa o mesmo fósforo verde da tela, não existe no protótipo: é decisão desta tela.
