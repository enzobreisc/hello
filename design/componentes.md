# Inventário de componentes de tela

Tirado de `docs/prototipo/*.dc.html` (medidas em px, tela de referência de 1280 × 800). Nada aqui é desenho novo: onde o protótipo não define algo, está escrito "não definido".

Cores e fontes de cada época estão em `design/tokens.css` e `design/epocas/<ano>.css` (variáveis `--ep-*`). Aqui ficam estrutura, medidas, estados e comportamento.

## 1. Regras que valem para todas as fases

| Item | Valor |
| --- | --- |
| Tela de referência | 1280 × 800, sem rolagem da página; o conteúdo rola dentro dos painéis |
| Alvo de toque mínimo | 44 px de altura em todo botão ou linha clicável (46 no caderno de 1985, 48 nas cenas, 68 no botão "Nova jornada") |
| Tarefas por fase | 4, sempre numeradas de 1 a 4 |
| Marcadores de tarefa | `OK` feita, `>>` atual, `..` pendente (largura fixa de 26 px, texto em fonte da época) |
| Contador | `feitas/4` no cabeçalho da lista (ex.: `caderno 2/4`, `TAREFAS 2/4`, `Chamados (2 de 4)`, `Tarefas · 2 de 4`) |
| Linha destacada | `hl` conta do zero; `-1` = nenhuma. Depois de executar, o `fim` substitui código, descrição e destaque |
| Linhas de diff | Linha que começa com `+` usa `adicao-bg`, com `-` usa `remocao-bg` (só definidos em 2026) |
| Idioma | Português do Brasil, inclusive os rótulos de botão |

### Ciclo de estados de uma tarefa (igual nas seis fases)

Estado interno: `t` (tarefa atual, 0 a 3), `ran` (já executou), `doc` (ajuda aberta).

1. **Pendente**: botão de ação principal visível ("Montar e executar", "Ctrl-F9 Executar", "Enviar por FTP e atualizar", "Executar", "Rodar", ou o rótulo da tarefa em 2026). Código inicial na tela.
2. **Executada** (`ran`): o `fim` da tarefa entra no lugar; o botão de ação some. Se `t < 3` aparece "Próxima tarefa" ("Próximo chamado" em 2005). Se `t === 3` aparece "Fechar a fase" ("Ver o final" em 2026), que leva à cena de viagem.
3. **Ajuda aberta**: a ajuda cobre parte da tela. Executar, trocar de tarefa e "próxima" fecham a ajuda.
4. Trocar de tarefa na lista volta `ran` para falso e fecha a ajuda. O protótipo não guarda o resultado das tarefas anteriores ao voltar: o marcador `OK` depende só de `i < t`. O jogo real precisa persistir o progresso.

Estados de foco, hover, desabilitado e erro de rede **não estão definidos** no protótipo. No jogo: foco com `--ep-foco` e `--ep-foco-contra` (anel de 3 px com filete de contraste), canto de botões e selos com `--ep-raio`, hover clareia e pressionado afunda 1 px (ver `docs/revisao-estetica.md`).

## 2. Editor de código

Linha = `div` com `white-space: pre`, sem quebra. Fundo de destaque só na linha `hl`.

| Época | Fonte / tamanho / entrelinha | Moldura | Numeração | Cores de código |
| --- | --- | --- | --- | --- |
| 1985 | VT323 22 / 24 | Tela CRT `#07130B`, raio 14, aro `0 0 0 10px #2B2A25`, padding 20 × 18, dentro de moldura de monitor `#DCCFA8` raio 18 (padding 34 30 30) | Número do EDLIN faz parte do texto | Texto `#4FD977`; linha destacada só troca a cor para `#D8FFE3`, sem fundo |
| 1989 | VT323 22 / 24 | Painel de borda `6px double #E8E8E8`, rótulo `HELLO.C` sobre a borda (top −16, left 20, fundo igual ao da tela) | Não | Texto `#FFFF55`; destaque fundo `#00A8A8`, texto `#000` |
| 2000 | Courier New 15 / 1.5 | Janela com bisel e título "hello.php: bloco de texto" e menu (Arquivo, Editar, Pesquisar, Ajuda); área branca com bisel invertido | Não | Texto `#101218`; destaque `#FFE9A8` |
| 2005 | Courier New 16 / 1.45 | Painel "Consulta: hello.sql", área branca margem 10, borda `#A9AEB7` | Sim, 44 px, alinhado à direita, `#6B6F78` | Realce de sintaxe SQL: comentário `#4F6B4F`, texto `#8C1D1D`, palavra-chave `#1F4FA8`, número `#8A4B00`, função `#6B2C8A`; destaque `#FFEBD9` |
| 2015 | IBM Plex Mono 15 / 1.62 | Aba `hello.js` com filete superior 2 px `#FFD84A`; barra de status (UTF-8, Espaços: 2, JavaScript) | Sim, 34 px, `#868D9B` | Comentário `#8F98A8`, texto `#A5D67B`, palavra-chave `#D79BEA`, número `#F2A56B`, função `#7FB8F5`; destaque fundo `#343A33`, texto `#FFE68A` |
| 2026 | IBM Plex Mono 15 / 2 | Painel direito com título da tarefa | Não | Texto `#E6E8EF`; destaque `#3A2F1C` / `#FFD08A`; `+` `#1D3B2C`; `-` `#43222A` |

Padding horizontal de linha: 8 px. Realce de sintaxe existe só em 2005 e 2015; as demais épocas usam uma cor de código só.

## 3. Painel de enunciado e lista de tarefas

| Época | Onde fica | Estrutura |
| --- | --- | --- |
| 1985 | Coluna direita (grade `860px 1fr`, gap 28), "caderno" `#FBF7EA`, raio 4, filete esquerdo 3 px `#E08A7A`, padding 34 26 26 44 | Título `caderno` + `n/4` (20 px, 600); lista com linhas de 46 px e filete inferior `#A9BEDD`; descrição 17 px; botões empilhados no rodapé (gap 10) |
| 1989 | Coluna direita sobre o editor, dois painéis duplos: `TAREFAS n/4` (linhas de 40) e `TAREFA n` (texto `#55FF55`) | Grade `1.65fr 1fr`, linhas `1fr 172px`, gap `28 20`, padding `26 20 18` |
| 2000 | Coluna esquerda, janelas "Tarefa n de 4" e "Lista de tarefas" (grade 2 colunas, linhas de 44) | Grade `1fr 560px`, gap 16, padding 18 |
| 2005 | Coluna direita de 370: "Chamados (n de 4)" e "Chamado n" (texto 17 px) | Grade `1fr 370px`, linhas `1fr 224px`, gap 14, padding 18 |
| 2015 | Lateral esquerda de 250 (`#1B1E25`), "Tarefas · n de 4", marca `hello` no topo; enunciado em faixa de 19 px sob a aba | Grade `250px 1fr 370px`, linha final de 64 px |
| 2026 | Faixa superior com 4 tarefas lado a lado (raio 8) e enunciado 18 px na coluna direita | Colunas `230px 1fr 1.1fr` |

Linha da tarefa atual: fundo `selecao-bg`, texto `selecao-fg`. Demais: transparente, texto da época. Nada é desabilitado; o jogador pode ir a qualquer tarefa.

## 4. Doc de ajuda (manual, guia, ajuda)

Mesma estrutura de conteúdo nas seis fases: **título** (`dt`), **texto** (`db`), **exemplo** (`de`, `white-space: pre`) e um botão de fechar. Sempre sobreposto, com posição absoluta, sem fundo escurecido nem captura de foco no protótipo.

| Época | Nome do botão que abre | Caixa (esq, topo, largura × altura) | Visual |
| --- | --- | --- | --- |
| 1985 | Abrir o manual | 60, 60, 760 × 660 | "MANUAL DO MONTADOR 1985" com filete de 3 px; papel `#EFE8D2`, texto `#2A2620`, 3 furos de pasta de 26 px à esquerda (padding esquerdo 96); exemplo com borda 2 px; fechar "Fechar o manual" |
| 1989 | F1 Ajuda | 210, 90, 800 × 560 | Fundo `#00A8A8`, borda `6px double #000`, título "Ajuda" centralizado, exemplo em bloco `#0000A8` com `#FFFF55`; fechar "Esc Fechar" |
| 2000 | Guia de PHP | 250, 50, 700 × 640 | Janela com título "Guia de PHP: navegador", página `#FFFFCC` em Times 20, título centralizado 36 px `#7A2E5D`, régua `ridge` `#C9A0B8`, "Copie e mude:" |
| 2005 | Manual do banco | 230, 70, 760 × 580 | Painel com título, área branca, título `#1F4B73` 28 px, exemplo `#F1EFE8` |
| 2015 | Documentação | 250, 0, 1030 × 736 (cobre tudo menos a lateral) | Duas colunas `230px 1fr`: índice (Closures, Promises, fetch, Estado) e conteúdo com exemplo em bloco escuro; fechar "Voltar ao código" |
| 2026 | Guia | direita 0, topo 0, 560 × 800 | Gaveta lateral `#F4F2FA`, "guia.md" em mono, título 34 px, exemplo escuro; fechar "Fechar o guia" |

O rótulo do botão e o nome do doc seguem a ferramenta real da época (manual, ajuda do Turbo C, guia de PHP, manual do banco, documentação, guia).

## 5. Saída: terminal, memória, navegador, resultado, console

| Época | Componente | Conteúdo e medidas |
| --- | --- | --- |
| 1985 | Dentro da própria tela CRT | O fim da tarefa troca o código pelo `DEBUG` ou pela saída do programa (registradores, `hello`, números). Não há painel separado |
| 1989 | `MEMÓRIA` (altura 172) | Células de `min-width 70`, altura 62, borda 2 px, valor em 28 px; rótulo da célula abaixo em `#FFFF55`. `SAÍDA` em fundo preto (`white-space: pre-line`) |
| 2000 | Navegador "hello: navegador" | Barra Voltar, Avançar, Página inicial, Recarregar, Parar; campo "Local: http://localhost/hello.php"; página branca em Times 19 com título 34 px, campos (rótulo 72, campo 220 × 32, borda `inset`), botão `outset`, itens com filete `groove`, aviso `#8C1D1D` e sucesso `#1E5C3A` (texto branco, Verdana 14). Rodapé "Tarefas prontas: n de 4" |
| 2005 | "Resultado" e "Mensagens" | Tabela com cabeçalho `#D9E4EE` em negrito e células `flex: 1` com padding 5 × 12, filete `#D0D3D8`; linha de mensagem em negrito; "Mensagens" 16 px mostra o resultado dos testes |
| 2015 | Navegador `localhost:3000` + Console | Painel claro `#F7F7F5` de 370: barra de endereço `#E3E3DF`, página (na tarefa 4 mostra a etiqueta `hello, 2`) e "Console" com 230 px, mono 16 / 1.8 |
| 2026 | "Terminal" (coluna central) | Fundo `#0D0F14`, mono 15 / 2, `white-space: pre-wrap`; mostra o diálogo com os agentes (linhas com `$`, `>`, `○`) |

## 6. Barra de tarefas / barra de ações

Rodapé (ou barra superior, em 1989) com os botões. Sempre: botão do doc à esquerda, ação principal à direita (`margin-left: auto`), link "Início" ou "Sair para o início".

| Época | Barra | Botões |
| --- | --- | --- |
| 1985 | Sem barra: botões no fim do caderno | "Montar e executar" e "Próxima tarefa" (cheios `#2F4A7D`, borda 2, raio 3), "Abrir o manual" (vazado), "Sair para o início" (link) |
| 1989 | Menu superior `#A8A8A8` (Arquivo, Editar, Executar, Compilar, Projeto, Opções, Depurar; "Sair para o início" à direita) e rodapé `#A8A8A8` | `F1` em vermelho `#8C0000` + "Ajuda"; ação em `#FFFF55`, altura 44 |
| 2000 | Barra do Windows no rodapé, bisel, padding 5 × 10 | "Início" com o símbolo hello em 24 px, "Guia de PHP", ação em `#FFE08A` ("Enviar por FTP e atualizar") |
| 2005 | Rodapé `#F1EFE8` com filete superior `#1F4B73`, padding 8 × 18 | "Início", "Manual do banco" (brancos, borda `#1F4B73`, raio 4), ação em `#FF9A5C` |
| 2015 | Linha de 64 px `#14161B` na largura total | "Início" e "Documentação" (vazados, borda `#59606E`, raio 4); ação "Rodar" em `#FFD84A`, raio 4 |
| 2026 | Dentro da coluna direita, abaixo do enunciado | Ação `#FFB23E` (raio 8); "Guia" e "Início" vazados com borda `#596072` |

Altura de botão: 44 (46 em 1985). Padding horizontal: 14 a 20.

## 7. Painéis especiais por época

- **2026, frota de agentes:** cabeçalho com símbolo, "hello.md · frota de agentes", "Sexta, HH:MM · cliente apresenta às 18:00 · N de 10.000 tokens". Lateral de 230 com 4 cartões de agente: nome, branch (mono 13) e estado, com bolinha de 10 px. Cores de estado: ocioso `#9AA0B0`, trabalhando `#6AA8FF`, pronto para revisão `#FFB23E`, aprovado `#5CD68A`, problema (por exemplo "Em círculos") `#FF8A7A`. A hora e a contagem de tokens avançam a cada tarefa (de 17:40 e 0 até 8.900 tokens).
- **1989, memória:** ver seção 5.
- **2005, resultado:** o realce de sintaxe e a tabela refletem uma consulta real; no jogo, o texto do `EXPLAIN` muda para PostgreSQL (`Seq Scan`, `Sort`) conforme `CLAUDE.md`.

## 8. Telas fora das fases

| Tela | Estrutura |
| --- | --- |
| Início (`Inicio`) | Grade `560px 1fr`, fundo `#101218`. Esquerda: símbolo 84 + logotipo `hello.*` 76 px, texto de 22 px, botão âmbar "Nova jornada" (altura 68, raio 6, `1985` em mono à direita), lista "Ir direto para uma época" (linhas de 46, filete `#343846`, `hello.ext` em mono 20 + "ano · linguagem" em `#B9BCC8`). Direita: mesa de 1985 (`design/svg/quarto-1985.svg`) cortada com `preserveAspectRatio="xMidYMid slice"` |
| Abertura | Cena de 12,4 s do quarto de 1984 até o PC de 1985, ver `design/tokens.json` > `movimento`. Faixa superior de 48 e inferior de 112 em `#07090D`; na inferior: ano em mono 60 (largura 170), `hello.ext` em mono 24 e a frase (19 px, `#D5D2E2`); botões "Pular" (vazado, borda `#6B7080`) e, no fim, "Ver de novo" e "Começar Assembly" (âmbar) |
| Viagem 1 a 5 | Mesma estrutura da abertura, entre uma época e a próxima. Termina em "Começar C", "Começar PHP" etc. |
| Mapa (`Direcoes`) | Grade 3 × 2, gap 12; cartões na cor da época com ano e `hello.ext`, nome em 27 px negrito, 4 tarefas em 17 px, rodapé "Comprova: …" com filete superior |
| Marca (`Main`) | Símbolo 260, logotipo 170 px, lista das seis extensões (mono 36), ícone do app em 76 px sobre `#1C1F28` e sobre `#FFB23E`, raio 24, padding 18 |
| Final | Fundo `#2B2740`, título 64 px "Seis PCs depois, o arquivo ainda se chama hello." Os seis PCs (`pc-<ano>.svg`) alinhados sobre uma faixa de 16 px `#B79CFF`, com `hello.ext` e ano embaixo; botões "Nova jornada" (âmbar) e "Voltar ao início" (vazado `#8E88A8`) |

## 9. Cenas de viagem: comportamento

- **Linha do tempo (s):** a cena abre com a câmera colada no monitor (zoom 3,4), com o PC antigo mostrando a tela final da fase (`tela-<ano>.svg`); de 1,1 a 3,1 a câmera se afasta até mostrar o quarto; 3,3 a 3,75 o CRT desliga (colapso vertical e flash branco; só nas épocas CRT, 1985 e 1989); 4,0 a 4,4 a luz apaga; 4,4 a 7,6 passam três dias no quarto vazio (sol, céu, relógio e objetos trocam); 7,6 a 8,1 a luz acende com o PC novo; 8,1 em diante a tela nova faz o boot (texto por época); 10,9 a 12,4 a câmera se aproxima um pouco (zoom +0,22); aos 12,4 s os botões finais aparecem.
- **Curvas:** `smoothstep` (`t²(3−2t)`) para luz, céu e zoom; linear para a progressão do boot e do relógio.
- **Tremor ao digitar:** o dev oscila `sin(s·11)·1,6` px enquanto digita.
- **Movimento reduzido:** com `prefers-reduced-motion: reduce` a cena pula direto para o quadro final (12,4 s). "Pular" faz o mesmo.
- **Texto de boot por época:** ver tabela em `docs/identidade.md` (seção de tom).
- **Acessibilidade:** o SVG principal da cena tem `role="img"` e rótulo ("Quarto do dev, de 1985 a 1989"); camadas decorativas usam `aria-hidden="true"`.

## 10. Ícones e objetos reutilizáveis

Todos em `design/svg/`. Detalhes da lista estão em `docs/identidade.md`. O símbolo aparece em 24 px nas barras de 2000, 2015 e 2026, em 64 px no mapa, em 84 px no início e em 260 px na marca.
