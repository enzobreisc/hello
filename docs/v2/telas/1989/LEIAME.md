# 1989 · O Laboratório do disquete (telas v2)

Cinco telas e a cena, em ilustração chapada (sem gradiente, sem sombra difusa, sem textura). A cena parte de `quarto-1989.svg` (parede listrada, piso, relógio, `pc-1989.svg`, `dev-1989.svg` reaproveitado de costas). Os HTML embutem a mesma cena em `<svg>` inline. `cena.svg` é a cena sem interface, 1280 x 800, cada objeto tocável num `<g id="obj-...">`.

Estado mostrado: fase 2 (C), **2 de 5 feitas**, tarefa em curso **`c-3` Inverter a lista**, etapa 1 (a demanda chega no fax). Por isso a conversa de desktop é o fax de `c-3-demanda`, e a de celular é a BBS de `c-3-e3` (etapa 3, para mostrar o canal da época em tela cheia). Na porta, o texto é `c-5-fim`.

## Arquivos

| Arquivo | Tamanho | Conteúdo |
| --- | --- | --- |
| `cena.svg` | 1280 x 800 | Cena completa |
| `desktop-explorar.html` | 1280 x 800 | Dev no PC, Fax, Bandeja e Telefone realçados, "Aqui perto", tarefa em curso, 2/5 |
| `desktop-conversa.html` | 1280 x 800 | Fax do Seu Orestes (`c-3-demanda`), resposta escolhida `c-3-demanda-r1` e a réplica `c-3-demanda-r1-rep`, botão "Ir para a tarefa" |
| `desktop-porta.html` | 1280 x 800 | 5/5: porta aberta e acesa, disquete "hello.c, NÃO FORMATAR" na mesa, rádio mudo, bilhete `c-5-fim`, botão "Atravessar a porta → 2000 · PHP" |
| `mobile-explorar.html` | 390 x 844 | Recorte de 500 x 564 da cena em volta do dev, "Aqui perto" com alvos de 44 px, barra fixa embaixo com "Ir direto ao código" e "Ir à demanda" |
| `mobile-conversa.html` | 390 x 844 | Terminal da BBS ("Sala do Beto"), `c-3-e3` da Vânia, pedido e as 3 respostas reais |

No celular o botão "Ir direto ao código" fica na barra fixa de baixo, não no HUD (não cabe em 390 px com calendário e som).

## Objetos e o que abrem (numeração de `escritorios/1989.md`)

| # | Objeto | Na cena | Abre |
| --- | --- | --- | --- |
| 1 | PC azul | Monitor azul com `HELLO.C` e `C> _`, caixa de disquetes ao lado. O dev está aqui | Editor C |
| 2 | Fax | Aparelho bege com papel térmico saindo e curvando ("URGENTE") | Fax do Seu Orestes |
| 3 | Bandeja | Três bandejas com memorando de tarja vermelha | Memorandos |
| 4 | Modem + BBS | Monitorzinho "Sala do Beto" e modem com seis luzes | BBS da Vânia e do Beto |
| 5 | Mural | Quadro de cortiça com bilhetes e tachinhas | Bilhetes da Vânia |
| 6 | Impressora | Listagem com números de linha e faixas verdes, papel caindo na frente ("0147" é a seção da Dona Nair) | Listagem e saída |
| 7 | Telefone | Aparelho de disco vermelho, fio longo que desce da mesa | Dona Nair |
| 8 | Prateleira | Livros, caixa de disquetes e o "O livro da linguagem C" | Guia de C |
| 9 | Rádio | Rádio de pilha laranja com ondas (mudo e com etiqueta no 5/5) | Boletim de apuração (segredo) |
| 10 | Cartaz e calendário | Cartaz "ELEIÇÃO" com urna e cinco quadradinhos | `feitas/5` e datas |
| 11 | Porta | Verde, trancada com cadeado de papel `2/5`; no 5/5, aberta e acesa | `/viagem/2` |
| 12 | Vânia | De frente, braços cruzados, blusa verde-menta, cabelo curto preto | "Compila antes de opinar." |
| 13 | Beto | De frente, camisa listrada laranja, copo de café erguido, atrás da mesa "APURAÇÃO" | "Em Pascal isso já saía certo." |
| 14 | Disquete | Só no 5/5, na mesa, com etiqueta "hello.c, NÃO FORMATAR" | Lembrança |
| 15 | Cartão perfurado | Emoldurado, com legenda "No meu tempo era cartão" | Segredo |
| 16 | Hello (Passeio) | **Não desenhado** nesta cena | Passeio da tarefa |

Detalhes de humor: a mancha da goteira e o balde vazio com bilhete "NÃO TIRAR"; a flâmula do Beto "Em Pascal isso já saía certo."; o rádio que fica "mudo" ao fechar a fase; a pilha de boletins da mesa APURAÇÃO que cresce no 5/5.

## Textos reais usados

`c-3-demanda` (fax), `c-3-demanda-r1` e `c-3-demanda-r1-rep`, `c-3-e3` e suas 3 respostas, o `pedido` de `c-3-e3`, `c-5-fim`, `c-1-fim` ("Compilou. Agora pode opinar.", usado no cartão da porta), bordões de `historia.md`. O nome "Ana" no fax é o do jogador no protótipo.

## O que é inventado

- Toda a aparência de Vânia e Beto (roupa, cabelo, pele): `historia.md` só dá cor de mensagem e bordão. Vânia: blusa `#A8D8B9` (cor dela em `docs/mensagens`). Beto: laranja e listras, sem base.
- Cabeçalho do fax "FAX · CPD DO BANCO → LABORATÓRIO", "SAÍDA" sobre a porta, "APURAÇÃO" (da ficha), legendas dos objetos, flâmula do Beto, pilha de boletins, relógio, tapete, balde com "NÃO TIRAR" (a ficha manda, o texto é nosso).
- "Sala do Beto" (nome da BBS, da ficha, inventado). A barra "CORREIO · 1 NOVA" e a linha "Responder pela BBS" imitam `Canal1989`, mas o desenho é nosso.
- Mancha de goteira, cartaz da eleição (sem candidato nem partido, de propósito).
- Hora do relógio e cartão perfurado com furos aleatórios (não é um código real).

## O que precisa de fonte ("a conferir")

- Fax de papel térmico em laboratório de 1989 no Brasil (aparência do aparelho e do rolo).
- Existência e velocidade de BBS e modem externo em 1989 (o desenho não mostra velocidade).
- Disquete de 3½ comum em 1989 (a cena só mostra o de 5¼ na caixa e o disquete do 5/5, desenhado como 3½ com janela metálica, o que **pode ser anacrônico**; trocar por 5¼ se a fonte não confirmar).
- Telefone de disco vermelho e rádio de pilha laranja como modelos comuns no Brasil.
- Papel de listagem com faixas verdes ("zebrado").
- Letreiro "SAÍDA" verde em sala de escritório.

## Dúvidas de direção para o dono

1. **Dev grande e em primeiro plano.** Ele cobre o teclado e a parte baixa da mesa para ficar legível. Prefere menor e de lado, como no wireframe, ou assim?
2. **Contorno.** Escolhi blocos e faixas escuras sem contorno nas peças (como `quarto-1989.svg`) e contorno só em plaquinhas e etiquetas. Quer contorno de 3 px em tudo?
3. **Bandeja e Telefone compartilham a mesa** com o Fax, o que deixa a mesa cheia; vale uma segunda mesa?
4. **Hello (#16)** não aparece. Onde ele entra na cena (monitor? post-it?)?
5. **Fontes.** Os HTML pedem Space Grotesk, IBM Plex Mono e VT323 sem carregá-las (sem link externo). Na conferência elas caíram na fonte do sistema; no jogo real serão as hospedadas.
6. **Beto e Vânia** só aparecem em dois pontos fixos; falta decidir se andam em trilho.
