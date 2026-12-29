# 1985 · Laboratório de Micros (telas v2)

Cinco telas e a cena, em ilustração 2D chapada (sem gradiente, sem sombra difusa, sem textura). Base de arte: `design/svg/quarto-1985.svg`, `dev-1985.svg`, `pc-1985.svg`. O XT, o dev e o céu da janela são os mesmos desenhos, reaproveitados. Regras em `../ESTILO.md`; plano em `docs/v2/escritorios/1985.md`.

| Arquivo | Tamanho | Momento |
| --- | --- | --- |
| `cena.svg` | 1280 x 800 | Cena sem interface, estado "março, 2/5" |
| `desktop-explorar.html` | 1280 x 800 | `asm-3`, etapa 2, dev no XT, calendário 2/5. Realçados: Computador [1], Telefone [2] (novo), Bandeja [3] |
| `desktop-conversa.html` | 1280 x 800 | `asm-1`, etapa 2: ligação a cobrar da Zilda (telefone). Calendário 0/5, folha de **janeiro** |
| `desktop-porta.html` | 1280 x 800 | 5/5, 16/12/1985 17:58, chuva. Porta aberta e acesa, folha do caderno na mesa, fala da Dalva |
| `mobile-explorar.html` | 390 x 844 | Recorte 390 x 392 que segue o dev, "Aqui perto" fixo (4 linhas de 44 px) |
| `mobile-conversa.html` | 390 x 844 | A mesma ligação em tela cheia |

A conversa mostra `asm-1` e não `asm-3` de propósito: é a tarefa de abertura e a Zilda ao telefone é a melhor piada da época. Por isso o HUD diz 0/5 ali e 2/5 no explorar. São momentos diferentes do jogo.

## Objetos (ids em `cena.svg`) e o que abrem

| # | id | O que abre |
| --- | --- | --- |
| 1 | `obj-xt` | Editor da tarefa atual. Tela mostra `A>EDLIN HELLO.ASM`; em 5/5 mostra `ORDENS: 120` |
| 2 | `obj-telefone` | Telefone: conversa com a Zilda (`asm-*`, canal `telefone`) |
| 3 | `obj-bandeja` | Memorandos do Aristides, com carimbo |
| 4 | `obj-mural` | Bilhetes da Dalva e do Naldo |
| 5 | `obj-matricial` | Saída da última execução (`AX=0037`; em 5/5, as três linhas do fechamento) |
| 6 | `obj-estante` | Guia de Assembly (caderno da Dalva, revista "Micro Listagem") |
| 7 | `obj-balde` | Segredo "Plim." |
| 8 | `obj-calendario` | Mostra `feitas/5`. Estados: janeiro, março, dezembro |
| 9 | `obj-porta` | Trancada com etiqueta "PROTOCOLO PENDENTE 2/5". Aberta e acesa em 5/5 (`/viagem/1`) |
| 10 | `obj-naldo` | Bordão "Confere linha por linha!" |
| 11 | `obj-dalva` | "Anotou? Então existe." Não dá pista |
| 12 | `obj-aristides` | Aparece no guichê da chefia. "Sem protocolo, não houve pedido." |
| 13 | `obj-folha` | Só existe em 5/5 (nos HTMLs; não está em `cena.svg`) |
| 14 | Passeio | Não desenhado: é o "Hello" na tela de espera do XT |

Sem alvo de toque: `obj-janela`, `obj-aviso`, `obj-guiche-fundo`, `obj-bancada`, `obj-cafe`.

## Falas e textos reais

Todo texto de conversa vem de `docs/mensagens/asm-1.json` (`asm-1-e2`, três falas, tabela "Casos que a Zilda lembrou" e as três respostas). O pedido da tarefa fica no botão "Ir para a tarefa". A fala da Dalva na porta é a do nó `s12` de `docs/dialogos/viagem1.json`. A data da porta vem do nó `s01` do mesmo arquivo.

## O que é inventado

- Aparência de todo o elenco (a ficha só dá a Dalva de "óculos grossos" e caderno): Dalva com coque e cardigã azul, Naldo de camisa verde com canetas no bolso, Aristides de terno cinza e gravata, Zilda (só no avatar da ligação) de blusa rosa e brincos grandes.
- Cores do cenário: azulejo verde-azulado, parede creme, linóleo xadrez. Só a mesa marrom e o CRT vêm da identidade.
- Cartaz "PROIBIDO CAFÉ NO MICRO" com o copo de café em cima do monitor (a piada da cena). Não está no canon.
- Etiqueta de papel "PROTOCOLO PENDENTE 2/5" no lugar do "cadeado de papel" da ficha.
- Guichê "CHEFIA DO CPD" com o Aristides atrás do balcão. A ficha diz "vão da porta da chefia"; o guichê é a solução para ele caber na vista frontal.
- Nome "Micro Listagem" (já inventado na ficha). Selo "A COBRAR".
- "etapa 2 de 3" na conversa: contei `e1`, `e2` e `e3` de `asm-1`. O jogo pode contar de outro jeito.
- Calendário: dias circulados em março (19) e dezembro (16) seguem o calendário real de 1985; em janeiro o círculo cobre 11 a 20 (Rock in Rio) de forma aproximada.

## O que precisa de fonte ("a conferir")

- Formulário contínuo "zebrado": desenhei com faixas verde-claras e furos de trator. Conferir cor e nome em 1985.
- Telefone de disco vermelho e bege: cores de aparelho da época a conferir (Telebrás padrão era cinza e preto; o vermelho é escolha de arte).
- Ventilador: não desenhei (a ficha pede conferir se havia). Em 1985 não consta ar-condicionado.
- Impressora matricial de 1985 e teclado de teclas grossas: forma simplificada, a conferir.
- Garrafa térmica vermelha e copo plástico branco.
- Carimbo de protocolo com cabo: forma a conferir.
- Rock in Rio no mural: pôster só como "ROCK"; falta decidir se o nome pode aparecer inteiro.

## Dúvidas de direção para o dono

1. **Humor da Aristides.** Dei a ele sobrancelhas severas e deixei só o busto no guichê. Está bom como "nunca ri" ou fica pesado demais?
2. **Dalva junto da estante** em vez de ao lado do XT: ela fica perto do caderno dela e longe da mesa. Mantém?
3. **Etapa no botão da porta.** Usei o botão verde da época para "Atravessar a porta". Em outras épocas o botão de avanço será âmbar? A regra "âmbar = tocável" pede âmbar.
4. **"Aqui perto" cobre a impressora** no desktop (parte do papel). Deslocar o painel ou aceitar?
5. **Mobile sem o botão "Ir direto ao código" na barra de cima**: ele desceu para o rodapé, porque a barra de 390 px não comporta a pílula, o calendário e o botão.
6. **Fontes**: as telas usam Space Grotesk, IBM Plex Mono e VT323 pelo nome. Sem as fontes instaladas, o navegador cai em `system-ui` e `monospace`. Nas imagens que conferi, foi assim.
