# v2: outras ideias, agrupadas e priorizadas

Escala de esforço: P, M, G, GG (ver `tecnologia.md`). **Valor para o portfólio**: A (um recrutador percebe em minutos), B (aparece para quem lê o repositório), C (agrada o jogador, pouco o recrutador). **Prioridade**: 1 (entra na v2), 2 (v2.1, se sobrar), 3 (guardar), X (não fazer).

A lente de todas as ideias é a do `CLAUDE.md`: provar back-end, segurança, banco de dados e IA, a custo zero, e nunca esconder o que já é verdade no jogo (os testes escondidos continuam escondidos nas fases de servidor).

## Resumo da priorização

| # | Ideia | Grupo | Valor | Esforço | Prioridade |
| --- | --- | --- | --- | --- | --- |
| 1 | ~~Modo "entrevista técnica"~~ → **"Ver por dentro"**: `/spec` e `/status` como objeto do escritório de 2026 | Portfólio | B | M | **1** |
| 2 | Painel de métricas e observabilidade ampliado | Portfólio | A | P a M | **1** |
| 3 | Segurança nova, cada uma com teste | Portfólio | A | M | **1** |
| 4 | Conquistas e lembranças (parede do Final) | Jogabilidade | B | M | **1** |
| 5 | Sons de época (síntese) | Atmosfera | C | M | **1** |
| 6 | Easter eggs de época | Atmosfera | C | P por época | **1** |
| 7 | Compartilhar resultado (cartão) | Social | B | M | 2 |
| 8 | Ranking por temporada | Social | B | M | 2 |
| 9 | Modo desafio (restrições do dia) | Jogabilidade | B | M | 2 |
| 10 | Passeio expandido (guiado no escritório) | Acessibilidade | B | M | 2 |
| 11 | Multi-idioma (inglês) | Alcance | B | G | 2 (só parte) |
| 12 | Mais tarefas por fase ("bicos") | Conteúdo | B | G por fase | 2 |
| 13 | Novos corretores | Conteúdo | A | G cada | 2 |
| 14 | Editor de tarefas (ferramenta de autoria) | Ferramenta | B | G | 3 (linha de comando só) |
| 15 | Replays de execução | Social | B | M a G | 3 |
| 16 | Trilha sonora gravada | Atmosfera | C | G | X |
| 17 | NPC com IA | IA | B | G | X na v2 |

## 1. Portfólio e recrutador

### 1.1 "Ver por dentro" no escritório de 2026 (prioridade 1)

> **Decisão de 29/12/2026:** a página `/entrevista` para recrutador foi **cortada** (parecia forçada, quebrava a ficção e o README já explica o projeto). Fica só o que está abaixo: `/spec` (tabela de segurança) e `/status` (números) viram um **objeto dentro do escritório de 2026**, no mesmo estilo chapado. As telas estão em `docs/v2/telas/ver-por-dentro/`. O texto abaixo é o plano original, mantido como histórico.

**O que é.** Uma rota `/entrevista` (ou `/para-recrutadores`) que não exige jogar o jogo todo. Em 15 minutos o recrutador vê o que o projeto prova:

1. Uma **página-resumo** com as quatro provas (back-end, segurança, banco de dados, IA): uma linha de texto, um link para o código, um link para o teste e um número real de `/status`.
2. Um **percurso curto de três tarefas** escolhidas (sugestão: `asm-3` para o interpretador PHP, `sql-4` para a concorrência no banco, `md-4` para a injeção no agente), feito dentro do escritório da época, com o Passeio como "leitura guiada" e a tarefa ao vivo para quem quiser.
3. **"Como isto foi feito"**: o diagrama de `estrutura.md`, a tabela de segurança de `seguranca.md` (cada linha com o nome do teste que a prova) e o teste de carga.
4. Um **botão de roteiro de conversa** para o dono: "Perguntas que costumam surgir e onde estão as respostas".

**Custo e risco.** Só leitura de arquivos já existentes e do `/status`; nenhuma nova superfície de ataque. As três tarefas contam como `com_ajuda` se o recrutador abrir o Passeio (regra de hoje), e o percurso não grava ranking por padrão.

**Testes.** `EntrevistaTest` (rota não grava tentativa, não vaza nada escondido, mostra só o que `docs/entrevista.json` lista) e a varredura de `VazamentoTest`.

### 1.2 Painel de métricas (prioridade 1)

`/status` já existe. Acrescentar, sem dado de jogador: tentativas por fase, taxa de aprovação por tarefa, tempo mediano de correção por corretor e a **linha do tempo do teste de carga**. Mostrar a distribuição por modo (Fácil, Normal, Difícil) e quantas execuções de IA foram gravadas ou ao vivo. Tudo em cache de 1 minuto para não gastar Neon. Esforço P a M. Testes: os de `/status` ampliados com o marcador "nenhuma informação sensível".

### 1.3 Melhorias de segurança, cada uma com teste (prioridade 1)

| Melhoria | Por que importa | Teste proposto | Esforço |
| --- | --- | --- | --- |
| Relatório de violações de CSP (`report-to` ou `report-uri`) em rota própria, com limite e corpo máximo | Prova que a política funciona em produção, sem `unsafe-eval` | `CspRelatorioTest` › «relatório válido é contado; corpo gigante e JSON quebrado são recusados; limite por IP» | P |
| `composer audit` e `npm audit` no CI, falhando em alta gravidade | Cadeia de suprimentos | Etapa do GitHub Actions + um teste que lê o workflow e exige a etapa (como `TabelaDeSegurancaTest` lê a tabela) | P |
| Varredura de segredos no CI (`gitleaks` ou equivalente) | Hoje só o teste `SegredosTest` | O workflow exige a etapa | P |
| Cabeçalho `Cross-Origin-Resource-Policy` e `Cache-Control: no-store` em rotas de sessão | Defesa em profundidade | `CabecalhosECookiesTest` ampliado | P |
| Teste de propriedade ("fuzz") no Lexer do Assembly e no divisor de comandos SQL | Entradas hostis nunca viram exceção solta | `FuzzDoMontadorTest` com `Pest` e geração aleatória com semente fixa | M |
| Verificação de e-mail ao criar conta (se um dia houver domínio) | Hoje o e-mail não é confirmado | Só se houver domínio; fora da v2 (D8) | G |
| Troca e exclusão de conta | Hoje não existe (`contas.md`) | `ContasTest` › «excluir conta apaga tudo e libera o apelido» | M |

### 1.4 Passeio expandido (prioridade 2)

O Passeio hoje é uma tela de leitura por tarefa. No escritório, ele vira um **passeio guiado**: o Hello anda com o jogador pelo escritório e abre, objeto por objeto, a "visita da época" (o que era cada coisa, quem eram as pessoas reais citadas, com o cartão "Quem foi" e a fonte). Reaproveita `docs/passeio/*.json`, `docs/dialogos/` (cartões de pessoas reais) e o escritório. Regras de hoje não mudam: nada grava tentativa, e abrir o Passeio de uma tarefa a deixa `com_ajuda`. Esforço M. Teste: `PasseioTest` ampliado + `ContratoDosEscritoriosTest`.

## 2. Jogabilidade e progressão

### 2.1 Conquistas e a parede de lembranças (prioridade 1)

Já listadas nos escritórios: conquistas cosméticas (ex.: "Mesa do fundo", "Pulso único", "Zero, não -1") e uma **lembrança** por época (folha da Dalva, disquete da Vânia, crachá da Kelly, boleto da Marlene, adesivo da Bia). As lembranças são derivadas de `progressos` e formam a parede de 2026 e o início do Final. Conquistas gravam em `conquistas` (cosmético), nunca dão ponto. Esforço M. Testes: `ConquistasTest` (concedida uma vez, não depende do cliente, não afeta pontos nem ranking).

### 2.2 Modo desafio (prioridade 2)

Uma tarefa já concluída pode ser repetida em **modo desafio**: o servidor passa restrições do Difícil que já existem (linhas, funções proibidas, tempo) e o jogador compete em "solução mais curta" ou "menos instruções". Vale só para fases corrigidas no servidor (Assembly, SQL, IA), para o placar ser verdadeiro. O `CorretorRestringivel` e as `Restricoes` já existem. Esforço M. Testes: `DesafioTest` (restrição aplicada no servidor, resultado fora do ranking geral, placar próprio).

### 2.3 Ranking por temporada (prioridade 2)

Uma coluna `temporada` derivada da data (`AAAA-MM`, calculada na consulta) em `progressos`, sem cron (o plano gratuito não tem worker). O placar mensal lê só a temporada. Esforço M. Testes: `RankingTest` ampliado (virada de mês, desempate, quem ficou fora do ranking continua fora).

### 2.4 Mais tarefas por fase: os "bicos" (prioridade 2)

Tarefas opcionais, pequenas, que chegam pelo telefone ou pelo mural do escritório ("um serviço de fora"). **Não entram na contagem de 5** e não travam a viagem: são bônus. Sugestão de começo: 1 por fase, feito do conteúdo que já existe (por exemplo, o "bico" de 1985 reaproveita o interpretador com o programa da etiqueta). Esforço G por fase (texto, código inicial, testes escondidos, Passeio, mensagens). Decisão do dono (D6).

### 2.5 Novos corretores (prioridade 2)

Cada corretor novo é uma prova de arquitetura (a interface `Corretor` existe para isto). Candidatos com bom valor e risco controlado:

| Corretor | O que prova | Onde roda | Risco |
| --- | --- | --- | --- |
| Regex (expressões regulares) | Segurança (ReDoS) e correção | Servidor, com `pcre.backtrack_limit` e tempo limite | Médio: ReDoS é exatamente o ataque a provar |
| HTTP/API (rotas de um mini-servidor falso) | Back-end, status codes e limites | Servidor, em memória, sem rede | Baixo |
| Git (repositório em memória) | Ferramenta de dev, `rebase` e `merge` | Servidor, em memória | Baixo |
| Shell simulado | Linux básico | Servidor, com lista fixa de comandos | Médio (superfície grande) |

Esforço G cada, com os ataques na suíte. Fora da v2 até o motor do escritório estar estável.

## 3. Narrativa, atmosfera e conteúdo

### 3.1 Narrativa e personagens (prioridade 1, no escritório)

O elenco já existe (`historia.md` §5). O escritório dá a ele um lugar fixo: Aristides na bandeja, Dalva no caderno, Zilda no telefone, Kelly na mesa ao lado, Marlene na janela do estoque, Tânia na ilha. Cada NPC tem de 3 a 5 falas fixas (de texto, rodando em rodízio) e uma reação ao último resultado (passou, não passou). Esforço P por NPC, M por escritório. Regras: nada de pista; sem marca; sem anacronismo.

### 3.2 Easter eggs de época (prioridade 1)

Listados em cada escritório (balde, rádio, pizza fria, vinte abas...). Cada um é texto curto, um segredo e talvez uma conquista. Esforço P por escritório. O tom segue o humor seco da identidade. Nunca esconde conteúdo necessário.

### 3.3 Sons de época (prioridade 1)

Síntese no navegador (Web Audio), sem arquivo: toque de telefone de disco, carimbo, matricial (rajadas de ruído), fax, discagem do modem (tons), campainha de e-mail, "chamar atenção" do mensageiro, notificação de chat, alerta de painel. Mudo por padrão, um só controle, `prefers-reduced-motion` não desliga som (são coisas diferentes), mas há um seletor "só efeitos" e "mudo". Esforço M. Testes: `som.test.ts` ampliado (não toca sem gesto, volume máximo, mudo respeita preferência).

### 3.4 Trilha sonora gravada (X)

Direitos autorais, peso e cartão de crédito de biblioteca de áudio. Sai.

## 4. Social e alcance

### 4.1 Compartilhar resultado (prioridade 2)

Um cartão (SVG gerado no cliente) com: apelido, fases concluídas, pontos, a lembrança mais rara e o selo da temporada. Botão de copiar o link `/p/{codigo_publico}` (o perfil público de hoje, que já respeita "ficar fora do ranking"). Sem imagem enviada ao servidor. Esforço M. Testes: o perfil público nunca traz e-mail, id sequencial nem código.

### 4.2 Replays (prioridade 3)

A fase de Assembly já devolve o traço passo a passo; um replay compartilhável seria o traço de uma tentativa aprovada, gravada por tamanho máximo. Cuidado: guardar código de jogador hostil e trazer o gabarito indiretamente. Só se houver tempo e com teste de vazamento. Esforço M a G.

### 4.3 Multi-idioma (prioridade 2, só parte)

O jogo é em pt-BR por regra de projeto. Traduzir as 30 tarefas, as mensagens e as cenas é GG. O que vale: **status e README em inglês**, para recrutador de fora do Brasil. Esforço G. Decisão D7.

## 5. Ferramentas do dono

### 5.1 Editor de tarefas (prioridade 3, só linha de comando)

Um editor web para o dono seria uma nova superfície de ataque. Em vez disso: comandos `artisan` (`tarefa:validar`, `escritorio:validar`, `passeio:validar`) que já estendem os validadores existentes, e uma pré-visualização local do escritório (`npm run escritorio:ver 1985`). Esforço M, valor B.

## O que não entra (e por quê)

| Ideia | Motivo |
| --- | --- |
| NPC com IA | A cota do Groq (cerca de 16 partidas por dia) é do agente da fase 6; NPC de IA precisaria de cota própria e de teste de injeção |
| Multijogador em tempo real | Pede WebSocket e worker; o plano gratuito não tem |
| Loja, moeda, compras | Sem cartão, sem pagamento, e fura "custo zero" |
| Login social | Exige OAuth com provedores externos |
| Notificação push | Sem worker e com dado pessoal |
| Moderação de conteúdo enviado por jogadores | Sem conteúdo de jogador exibido a outro além do apelido |
