# 1989 · Revisão visual e de acessibilidade

Conferido no navegador (Chrome), **mudo**, em 390 x 844 (celular, toque) e 1440 x 900, com 0/5, 2/5 e 5/5 tarefas (5/5 com o fechamento lido, que é quando a porta abre), contra as telas aprovadas desta pasta e contra o 1985 pronto. Teclado conferido com Tab, setas, Enter, 1..9 e Esc. Varredura automática de rótulos (cada rótulo visível contra os outros e contra a tela) em 0/5, 2/5 e 5/5, a 390 e 1440 px: sem encontro entre rótulos; só o do modem e o do mural ficam fora do recorte do celular quando esses objetos não estão à vista. O que é do motor (`motor/`, `Escritorio.tsx`, `app/Escritorio/`) só foi listado.

## Corrigido (arte, CSS da época e JSON da época)

| # | Achado | Correção |
| --- | --- | --- |
| 1 | No cartaz "ELEIÇÃO", a aba branca da urna encostava nas descendentes de "2º turno 17/12" (o traço da aba cortava o texto). | As duas linhas de data sobem 5 e 6 px (y 154→149 e 174→168); a aba da urna fica onde estava. Nos cinco arquivos da pasta. Teste novo confere a folga. |
| 2 | O rótulo "Disquete da Vânia" cobria a etiqueta "hello.c, NÃO FORMATAR" do disquete. | `escritorio1989.css`: o rótulo do disquete desce para baixo do objeto. |
| 2b | O rótulo "Telefone do balcão" cobria a pilha da bandeja logo acima dele. | `escritorio1989.css`: o rótulo do telefone desce para baixo do objeto. |
| 3 | O rótulo "PC azul" tapava parte da etiqueta "Hello" (Passeio) no canto da tela do PC, sobretudo no celular. | `escritorio1989.css`: o rótulo do PC sobe um pouco. |
| 4 | O prompt `C> _` do PC tinha 10 px (a regra é 13 px no mínimo), e o "Hello" da tela tinha 11 px. | Os dois passam a 13 px (cena, telas aprovadas e gerador). O contraste do "Hello" (`#0000A8` sobre `#00A8A8`) é 4,6:1. |
| 5 | Peso da cena. | Sem mudança: o 1989 já passava do teto de 600 com folga. Teste novo: nenhum texto da cena abaixo de 13 px. |

## Conferido, sem defeito

| Item | Resultado |
| --- | --- |
| Alvos de toque no celular | Todos os botões (objetos, "Aqui perto", "Ir direto ao código", Mesa, som) têm 44 px ou mais. |
| Texto cortado ou cobrindo a porta | O contador "2/5" cabe no cadeado; a placa SAÍDA e a porta ficam livres. Os rótulos desenhados ("O livro da linguagem C", "No meu tempo era cartão") cabem a 1440 px. No celular o recorte corta o fim de "O livro da linguagem C" quando o dev está no PC; é só a câmera, e o rótulo inteiro aparece ao ir para a prateleira. |
| Teclado | Tab: botão de som, "Ir direto ao código" e depois os objetos na ordem do número. Setas: todos os objetos são alcançáveis a partir do PC azul (antes e depois do fechamento). Enter abre a mesa (modal, Tab preso, Esc devolve o foco ao objeto). O rádio é segredo: Enter só faz o rádio falar. |
| Leitor de tela | Cada objeto tem nome, descrição, estado e mensagens novas; a cena é decorativa. Ordem do DOM = número do objeto. |
| "Aqui perto" x cena | Em 0/5, 2/5 e 5/5 a lista traz os objetos do ponto do dev, todos com contorno na cena. Difere da tela aprovada (ver abaixo). |
| Contraste da arte | Branco sobre azul, amarelo sobre azul, vermelho escuro sobre papel: todos acima de 4,5:1. |

## Decisão do dono

| Item | Observação |
| --- | --- |
| "Aqui perto" no PC azul | A tela aprovada lista Fax, Bandeja e Telefone; o jogo lista PC azul, **Rádio de pilha** e Telefone. O rádio (segredo) tem `para: w-pc`, então fica a distância 0 e ganha da bandeja e do fax pela ordem do número. Mudar o `para` do rádio faria o dev andar para longe da prateleira para usá-lo. Manter assim, ou prefere esconder o segredo da lista? |
| Antena do rádio | A antena do rádio de pilha fica atrás do rótulo "Rádio de pilha" quando o objeto está realçado (a antena existe na arte). Aceitar ou mudar o rótulo de lugar? |
| Etiqueta "Hello" sempre desenhada | Fica na tela do PC mesmo nas tarefas sem Passeio; o contorno só aparece nas que têm. |
| Mesa "dezembro de 1989" em 2/5 | A mesa de mensagens abre com o cabeçalho "dezembro de 1989" mesmo em março (2/5). Pode ser a data das mensagens; confirmar com o texto. |

## Do motor (não toquei)

- O ícone do "Aqui perto" para o rádio (tipo `segredo`) é uma gota, que lembra água e não rádio.
- Em 5/5 no celular, o cartão "Atravessar a porta" empurra "Ir direto ao código" e "Mesa" para fora da primeira tela.
- A caixa "Da próxima vez, ir direto ao código" da mesa tem o `input` com 20 x 20 px; o toque depende do rótulo.
