# 2015 · O coworking da Mão na Roda (telas v2)

Cinco telas e a cena, em ilustração chapada (sem gradiente, sem sombra difusa, sem textura). A cena parte de `quarto-2015.svg` (piso, janela com os prédios, planta) e de `dev-2015.svg` (de costas, moletom cinza e fones), e vira um galpão de tijolo aparente. `cena.svg` é a cena sem interface, 1280 x 800, com cada objeto tocável num `<g id="obj-...">`. Os HTML embutem a mesma cena em `<svg>` inline (`desktop-porta.html` usa a variante com a porta aberta).

Estado mostrado: fase 5 (JavaScript), **2 de 5 feitas**, tarefa em curso **`js-3` API paginada**, etapa 1 (chegou mensagem do Hello no chat). Por isso a conversa de desktop é o cartão do quadro `js-3-demanda` (com a resposta `js-3-demanda-r1` e a réplica `js-3-demanda-r1-rep` da Bia), e a de celular é o chat `js-3-e1` do Hello com as 3 respostas reais. Na porta, o texto é `js-5-fim`.

## Arquivos

| Arquivo | Tamanho | Conteúdo |
| --- | --- | --- |
| `cena.svg` | 1280 x 800 | Cena completa |
| `desktop-explorar.html` | 1280 x 800 | Dev no notebook; Notebook, Quadro branco e Celular realçados; "Aqui perto"; tarefa em curso; 2/5 |
| `desktop-conversa.html` | 1280 x 800 | Cartão da Bia no quadro (`js-3-demanda`), resposta escolhida, réplica, botão "Ir para a tarefa" |
| `desktop-porta.html` | 1280 x 800 | 5/5: porta aberta e acesa, quadro todo em "Feito", adesivo "Isso é um PR pequeno" com estrela, fala `js-5-fim`, botão "Atravessar a porta → 2026 · Agentes de IA" |
| `mobile-explorar.html` | 390 x 844 | Recorte de 500 x 564 da cena em volta do dev (390 x 440), "Aqui perto" com alvos de 44 px, barra fixa embaixo com "Ir direto ao código" e "Ir à demanda" |
| `mobile-conversa.html` | 390 x 844 | Chat da equipe em tela cheia (`js-3-e1`, Hello), pedido e as 3 respostas reais |

No celular o "Ir direto ao código" fica na barra fixa de baixo, como em 1989.

## Objetos e o que abrem (numeração de `escritorios/2015.md`)

| # | Objeto | Na cena | Abre |
| --- | --- | --- | --- |
| 1 | Notebook | Tela escura com barra de **vinte abas**, código e botão "Rodar"; adesivos na moldura de baixo | Editor JS |
| 2 | Quadro branco | A fazer / Fazendo / Feito com cartões coloridos (`js-1`, `js-2` em Feito, `js-3` em Fazendo) | Cartão da tarefa |
| 3 | Chat da equipe | Dentro do notebook (selo "novo" no painel) | Chat de Bia, Leo e Hello |
| 4 | Celular da Carol | Tela azul grande em pé sobre a mesa | Mensagens da Carol |
| 5 | Caixa de e-mail | Só no painel "Aqui perto" (não desenhada) | E-mails do Seu Armando |
| 6 | Mapa do bairro | Quadro com ruas, rio e três pinos | Segredo "Eletricista às 18h" |
| 7 | Estante | Livros, manual de JS, patinho de borracha, caixa de cabos | Guia de JavaScript |
| 8 | Painel "ciclo de entrega" | Placa escura com cinco quadradinhos e `2/5` | `feitas/5` |
| 9 | Porta | Cinza, "SAÍDA", cadeado de papel `2/5`; no 5/5 aberta, acesa, `5/5` | `/viagem/5` |
| 10 | Bia | De frente, blusa listrada coral, coque, pincel erguido | "Isso é um PR pequeno." |
| 11 | Leo | De frente, sentado no pufe, moletom ciano, óculos, fones no pescoço, notebook no colo com adesivos "v7 beta" e "v6" | "Já viu esse framework novo?" |
| 12 | Carol | De frente, blusa laranja com um botão estampado, cabelo cacheado, cartaz "É só um botão." | "É só um botão." |
| 13 | Seu Armando | Não desenhado (só no e-mail) | |
| 14 | Adesivo do Hello | Colado no tampo da mesa; ganha estrela no 5/5 | Lembrança |
| 15 | Máquina de café | Cápsula, bilhete "ACABOU" | Segredo "Cápsula" |
| 16 | Hello (Passeio) | **Não desenhado** | Passeio da tarefa |

Outros: aquário de vidro (sala de reunião), três lâmpadas de filamento, caneca, garrafa de água, planta, janela com prédios. O pebolim e o pufe extra da ficha ficaram de fora para a cena não ficar poluída (só o pufe do Leo foi desenhado).

## Humor

Bilhete "ACABOU" na máquina de café, "comprar café" como cartão no quadro, patinho de borracha na estante, adesivos "v7 beta" e "v6" no notebook do Leo, Carol com cartaz e botão estampado na blusa, cadeado de papel na porta.

## Falas usadas (reais, de `docs/mensagens/js-3.json` e `js-5.json`)

`js-3-demanda` (Bia), `js-3-demanda-r1` e `js-3-demanda-r1-rep`, `js-3-e1` (Hello), respostas `js-3-e1-r1..r3`, `js-5-fim` (Hello). Falas-bordão: "Isso é um PR pequeno." (adesivo), "É só um botão." (cartaz).

## O que é inventado

- **Roupa, cabelo, tom de pele e acessórios** de Bia, Leo e Carol (não há canon em `historia.md` nem em `dialogos/`; só as cores de chat vieram de lá).
- Cartão "comprar café", cartão 'café?' no 5/5, bilhete "ACABOU", patinho, "AQUÁRIO · reunião", "MAPA DO BAIRRO" e seus pinos (cores dos três pinos), adesivos "v7 beta"/"v6" e os da moldura do notebook (formas sem marca).
- Título do cartão da Carol no 5/5 e estrela no adesivo (cor e forma).
- Disposição da sala (a ficha dá só o wireframe).
- Texto do painel "ciclo de entrega" e do rótulo "Porta · aberta".
- Estado "etapa 1 de 4" da `js-3` e o conteúdo do selo "novo" no chat.

## O que precisa de fonte ("a conferir")

- Vocabulário **A fazer / Fazendo / Feito** do quadro em 2015 (a ficha marca como "provável").
- **Máquina de cápsula** em coworking brasileiro de 2015, **fones grandes** e **celular de tela grande** (a ficha pede para conferir).
- Se o patinho de borracha e o notebook com adesivos eram comuns em São Paulo em 2015 (creio que sim, sem fonte).
- Barra de vinte abas do navegador: o canal atual (`resources/js/canais/2015/`) usa a mesma ideia, mas as telas aqui não copiam seus títulos.

## Dúvidas de direção para o dono

1. **Fontes**: os HTML pedem Space Grotesk, IBM Plex Mono e VT323 pelo nome, sem carregar nada. Nas capturas feitas sem elas instaladas o texto cai em fonte do sistema e fica um pouco mais largo. No jogo elas serão hospedadas localmente.
2. A cena é **mais cheia** que o quarto de 1989 (três NPCs, onze objetos). Vale manter esse nível de detalhe nas seis épocas, ou enxugar?
3. O dev de costas **ocupa o centro** e esconde parte da mesa; no celular, mais ainda. Aceita, ou afasta o dev do notebook?
4. Carol fica **em frente à porta** (cartaz). Se o jogador precisa clicar na porta, talvez ela devesse ficar em outro lugar.
5. Hello e Seu Armando **não aparecem** na cena. O Hello (bot) pode virar um ícone no notebook.
6. Estética do 5/5: a porta aberta com luz amarela chapada (sem gradiente) é a mesma linguagem da época ou prefere outra cor?
