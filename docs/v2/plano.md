# hello.* v2: o plano

Este é o índice do plano da versão 2. Cada seção tem um arquivo de apoio em `docs/v2/`. O plano é **só planejamento**: nenhum código de produto foi alterado.

| # | Seção | Onde |
| --- | --- | --- |
| 1 | Visão, pilares e o que não entra | este arquivo, abaixo |
| 2 | Escritório por fase | `escritorios/1985.md`, `1989.md`, `2000.md`, `2005.md`, `2015.md`, `2026.md` e `escritorios/_modelo-de-interacao.md` |
| 3 | Movimento e tecnologia | `tecnologia.md` |
| 4 | Outras ideias, agrupadas e priorizadas | `ideias.md` |
| 5 | Arquitetura, dados, segurança e custo | `arquitetura.md` |
| 6 | Roteiro de construção | `roteiro.md` |
| 7 | Riscos e decisões do dono | `decisoes.md` |
| 8 | Wireframes | dentro de cada `escritorios/<ano>.md` (1280 e 390 px) |

## De onde parte a v2 (estado real da v1)

Conferido no repositório em 29 de dezembro de 2026:

- As **seis fases** existem (Assembly, C, PHP, SQL, JavaScript e Agentes de IA), 30 tarefas, três modos (Fácil, Normal, Difícil), o Passeio, o ranking, o `/status` e o `/spec`.
- **A mesa já existe** (`docs/direcao-v2.md`, `resources/js/canais/<ano>/`, `fase/mesa/`): cada tarefa chega como conversa, no canal da época, com remetente, tom e três etapas. Os canais são `memorando`, `bilhete`, `telefone`, `fax`, `bbs`, `listagem`, `email`, `mensageiro`, `irc`, `quadro`, `chat`, `celular` e `alerta`.
- **O elenco existe** (`docs/historia.md`): Dalva, Aristides, Naldo e Zilda em 1985; Seu Orestes, Vânia, Beto e Dona Nair em 1989; Kelly, Tico, Dr. Fausto e Rubão em 2000; Marlene, Gustavo, Valadares e Anselmo em 2005; Bia, Leo, Carol e Seu Armando em 2015; Tânia, Caio, Otávio e Neide em 2026; e o Hello em todas.
- **As cenas de viagem** (`docs/dialogos/`, `cutscenes/`) e **a arte** (`design/svg/quarto-*.svg`, `dev-*.svg`, `pc-*.svg`) existem em SVG de 1280 x 800.
- O **plano gratuito** continua: Render, dois projetos no Neon, Groq e GitHub Pages, sem worker e sem cartão.

**O que falta, e o que a v2 é:** o jogador não **está** em lugar nenhum. A mesa de hoje é uma camada de tela cheia sobre o editor. A v2 dá a cada época um **lugar para se mover**, com os objetos e as pessoas que já existem no texto: o telefone é onde a Zilda liga, a bandeja é onde o Aristides deixa o memorando, o quadro branco é onde a Bia move o cartão.

## 1. Visão e pilares

**Visão.** O jogador deixa de "abrir uma tarefa" e passa a **chegar ao trabalho**. Em cada época ele anda por um escritório fiel ao Brasil e ao ano, atende o telefone, lê o memorando, conversa com os colegas, senta ao PC e faz a tarefa. Quando cumpre as cinco, a porta abre e a época seguinte começa.

**Pilares.**

1. **O lugar conta a época.** Cada escritório é um retrato do trabalho no Brasil daquele ano, feito só de objetos, canais e pessoas que existiam. Se não existia, não entra.
2. **O jogo continua sendo as 30 tarefas.** O escritório nunca decide ponto, etapa, pista, modo, ranking ou ordem. Tudo isso fica nas rotas de hoje. O escritório dá contexto e descoberta, não regra.
3. **Sempre há um caminho direto.** Todo escritório tem "Ir direto ao código" e a lista de objetos. Quem usa teclado, leitor de tela, celular fraco ou só quer resolver a tarefa nunca é obrigado a andar.
4. **Portfólio primeiro.** Cada novidade precisa provar algo (back-end, segurança, banco, IA) ou tornar a prova visível ("Ver por dentro" no escritório de 2026, métricas, teste por proteção).
5. **Custo zero.** Sem serviço novo, sem cartão, sem worker. SVG, JSON e áudio sintetizado.
6. **Nada escondido vai ao navegador.** O JSON do escritório é montado por lista fixa de campos e varrido pelo `VazamentoTest`.

**O que NÃO entra na v2.**

- Mundo aberto, colisão, física, câmera livre ou isométrico.
- NPC com IA, chat entre jogadores, multijogador, loja, moeda.
- Trilha sonora gravada, voz gravada, vídeo.
- Mudança nas 30 tarefas, nos testes escondidos, na pontuação ou nos modos.
- Marca real, logotipo real ou interface copiada de produto real (`direcao-v2.md` §2).
- Qualquer coisa que exija domínio, e-mail, cartão ou servidor novo.
- Tradução do jogo inteiro (só status e README ganham inglês, e só se o dono quiser).

## 2. Resumo dos seis escritórios

| Época | Escritório | Pontos | Objeto-chave | Lembrança | Wireframe |
| --- | --- | --- | --- | --- | --- |
| 1985 · Assembly | Laboratório de Micros, mesa do fundo com goteira | 14 | Telefone de disco (Zilda) e bandeja de protocolo (Aristides) | Folha do caderno da Dalva | `escritorios/1985.md` |
| 1989 · C | O mesmo laboratório, com PC azul, fax e BBS | 16 | Fax do Seu Orestes e a BBS da Vânia | Disquete "hello.c, NÃO FORMATAR" | `escritorios/1989.md` |
| 2000 · PHP | Agência de sites numa casa velha de São Paulo | 15 | Modem com LEDs (a sala #agencia) e o fax do Dr. Fausto | Crachá com o nome errado de propósito | `escritorios/2000.md` |
| 2005 · SQL | Escritório nos fundos do galpão da loja, em Campinas | 16 | Mensageiro e celular de plantão; a etiqueta do kit (1 un. para 0 un.) | Boleto quitado emoldurado | `escritorios/2005.md` |
| 2015 · JavaScript | Coworking da Mão na Roda | 16 | Quadro branco com os cartões da Bia | Adesivo "Isso é um PR pequeno" | `escritorios/2015.md` |
| 2026 · Agentes de IA | Andar do time de produto, em Belo Horizonte | 16 | Tela de alertas e a frota de agentes | Parede com as cinco lembranças | `escritorios/2026.md` |

**Como cada interação se liga às 5 tarefas.** O modelo é único (`escritorios/_modelo-de-interacao.md`): cada mensagem de `docs/mensagens/<tarefa>.json` aparece no objeto do canal dela, e a demanda de cada tarefa chega no objeto do remetente que a abre (por exemplo, `asm-3` chega pelo telefone da Zilda, e `asm-1` pelo memorando do Aristides). Cada arquivo de escritório traz a tabela das 5 tarefas: onde a demanda chega, onde as etapas caem, onde fecha e o que muda no cenário.

**Como a viagem funciona agora.** O gatilho continua sendo **cinco tarefas concluídas**, pela mesma `PortaDasCenas` que já existe. No escritório, a **porta** (ou, em 2026, a porta da sala de reunião) fica trancada com a contagem `feitas/5`. Concluída a quinta tarefa e lida a mensagem de fechamento, a lembrança aparece, a porta destrava e o clique leva a `/viagem/N`, substituindo o botão "Fechar a fase". O jogador nunca digita um comando de viagem (decisão fechada do `CLAUDE.md`). O Passeio também chega aos escritórios, e abrir o Passeio de uma tarefa continua a deixando `com_ajuda` (0 ponto, fora do ranking), com um aviso antes de abrir (D3 e arquitetura E11).

**Pontos de atenção que o plano expõe, e não resolve em silêncio.**

- O briefing falava em "garagem ou quarto" em 1985. O canon coloca 1985 e 1989 num laboratório. O plano segue o canon (**D1**).
- Os nomes reais de produtos de época (micros, mensageiros, sistemas) servem só de inspiração. Na tela, os nomes são inventados, como "Carteiro", "Psiu" e "#agencia".
- O que o plano não conseguiu confirmar em fonte está marcado "a conferir" em cada arquivo de escritório, e as buscas na web desta rodada não trouxeram nada além do que o repositório já documenta.

## 3. Tecnologia: o resumo

- **Recomendação:** cena em **SVG por época, com pontos de interação como botões reais** e o dev andando entre pontos de passagem (waypoints). Sem biblioteca de jogo. Reaproveita `quarto-<ano>.svg`, `dev-<ano>.svg` e os tokens.
- **Plano B obrigatório:** a lista "Aqui perto", que é também o caminho padrão do leitor de tela.
- **Celular a 390 px:** recorte de 560 x 800 que segue o dev, lista fixa embaixo, alvos de 44 px.
- **Acessibilidade:** teclado completo, `aria-live` por chegada, `prefers-reduced-motion` (o dev aparece no destino), contraste AA, nunca só cor, nunca só som.
- **Inertia:** `/fase/{n}` segue sendo a mesma página, com a prop `escritorio` atrás do flag `HELLO_ESCRITORIO`. Escritório e editor trocam sem recarregar.
- **Esforço:** motor G, cada escritório M, sons M (tabela completa em `tecnologia.md`).

## 4. Outras ideias: o resumo

Entram na v2: **"Ver por dentro"** (`/spec` e `/status` como objeto do escritório de 2026), **painel de métricas** ampliado, **segurança nova** com teste, **conquistas e parede de lembranças**, **sons de época** sintetizados e **easter eggs**. Ficam para depois (v2.1): modo desafio, ranking por temporada, cartão de compartilhar, bicos, novos corretores (Regex, HTTP, Git) e inglês parcial. Ficam fora: NPC com IA, trilha gravada, multijogador, loja. Tabela completa e prioridade em `ideias.md`.

## 5. Arquitetura: o resumo

- Módulo novo `app/Escritorio` (carregador, catálogo, estado derivado, marcos, conquistas), no estilo de `app/Passeio`.
- Conteúdo em `docs/escritorios/<ano>.json`, com validador e teste de contrato, como as mensagens e o Passeio.
- **Duas tabelas pequenas**: `marcos_escritorio` e `conquistas`. Nada novo em `tentativas`, `progressos`, `resultados` ou `usos_ia`. Posição do dev em `localStorage`. Lembranças derivadas de `progressos`.
- **Treze proteções novas** (E1 a E13), cada uma com o nome do teste, para entrar em `docs/seguranca.md` e ser lida pelo `TabelaDeSegurancaTest`.
- **Custo zero mantido:** sem serviço novo, escrita em lote no Neon, áudio por síntese, sem IA.

## 6. Roteiro: o resumo

`E0 contrato` → `E1 motor + 1985` → em paralelo `E3 1989`, `E4 2000`, `E5 2005`, `E6 2015`, `E7 2026` → `E12 ligar e lançar`. Em paralelo desde o início: `E2 marcos`, `E8 sons`, `E9 "Ver por dentro" e métricas`, `E10 segurança`. Cada etapa termina com testes passando e algo no ar atrás do flag. Detalhe, dependências e worktrees em `roteiro.md`.

## 7. Decisões que só o dono toma (as principais)

| # | Decisão | Recomendação |
| --- | --- | --- |
| D1 | Lugar de 1985: canon (laboratório) ou garagem/quarto do briefing | Canon; quarto fica como abertura |
| D2 | Escritório substitui a tela atual ou é camada opcional | Camada opcional, com atalho sempre à mão |
| D3 | Viagem: porta com clique ou automática | Porta com clique, substituindo "Fechar a fase" |
| D4 | Tecnologia de movimento | SVG com waypoints |
| D6 | Mais tarefas por fase (bicos) | Depois do lançamento da v2 |
| D8 | Domínio, verificação de e-mail e recuperação de senha | Fora da v2 |

Lista completa de 16 decisões, com riscos, em `decisoes.md`.

## Como ler este plano

1. Comece pelo escritório de 1985 (`escritorios/1985.md`): é o modelo dos outros e o primeiro a ser construído.
2. Depois leia `tecnologia.md` e `arquitetura.md`.
3. Por fim, `decisoes.md`: é o que precisa de resposta para a E0 começar.
