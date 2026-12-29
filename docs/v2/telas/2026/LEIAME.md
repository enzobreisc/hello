# Escritório de 2026 (Agentes de IA): telas

O andar do time de produto, em Belo Horizonte, numa sexta-feira de dezembro, no fim da tarde. Cena em `cena.svg` (1280 x 800, estado 2/5, 17:51), reaproveitada inline nos cinco HTML. Fichas e pontos: `docs/v2/escritorios/2026.md`. Guia de estilo: `../ESTILO.md`.

**Tarefa mostrada:** `md-3` (Ferramentas e custo), etapa 1. Calendário em 2/5, então a terceira tarefa está em curso, e é a que melhor mostra 2026: a demanda chega como **alerta do Painel** (canal que só existe nesta época) e a etapa 1 chega pelo **chat da Neide**. Mensagens reais de `docs/mensagens/md-3.json`: `md-3-demanda` (com o anexo de log), `md-3-demanda-r1`, `md-3-demanda-r1-rep` e `md-3-e1`. A porta usa `md-5-fim` (Tânia, `hora` 18:28), a resposta `md-5-fim-r1` do jogador e a réplica `md-5-fim-r1` da Tânia (18:29). O relógio da parede mostra 18:28.

| Arquivo | Mostra |
| --- | --- |
| `cena.svg` | Cena sem interface, cada objeto tocável num `<g id="obj-...">` |
| `desktop-explorar.html` | Dev de costas na mesa, três objetos realçados (Painel de alertas, Notebook e monitor, Celular), "Aqui perto", tarefa em curso, 2/5 |
| `desktop-conversa.html` | Painel de alertas sobre a cena escurecida: demanda, log anexado, resposta do jogador, ACK, "O que fazer" e "Ir para a tarefa" |
| `desktop-porta.html` | 5/5, 18:28: porta aberta e acesa, escritório vazio, frota toda verde, Painel "login no ar", parede de lembranças cheia e realçada, fala da Tânia no chat, resposta real do jogador e "Ver as lembranças →" |
| `mobile-explorar.html` | Recorte de 390 x 448 que segue o dev, faixa da tarefa, "Aqui perto" com alvos de 44 px, "Ir direto ao código" |
| `mobile-conversa.html` | Chat da Neide em tela cheia (`md-3-e1`), com as duas respostas reais e "Ir para a tarefa" |

## Objetos da cena e o que abrem

| Id no SVG | Objeto | Ponto | Abre |
| --- | --- | --- | --- |
| `obj-notebook` (+ `obj-ilha`) | Notebook e monitor ultrawide com chat à esquerda e diff à direita | 1 | Editor de agentes (`LayoutIa`) |
| `obj-chat` | Balões coloridos no segundo monitor (Tânia, Caio, Neide) | 2 | Chat de equipe |
| `obj-celular` | Celular com notificação coral | 3 | Otávio (celular) |
| `obj-alertas` | Painel de alertas na parede (8.700 de 10.000 tokens, "repetida 14x"; no 5/5, "login no ar") | 4 | Canal de alerta |
| `obj-email` | Bandeja com envelope e bolinha coral | 5 | E-mail da Tânia |
| `obj-frota` | Tela da sala de reunião: A1 a A4 com ícone e cor, barra de tokens | 6 | Saída da última partida |
| `obj-estante` | Estante com o livro "o guia dos agentes" | 7 | Guia de agentes |
| `obj-relogio` | Relógio digital (17:51; 18:28 no 5/5) | 8 | Hora da conversa e `feitas/5` |
| `obj-porta` | Porta da sala de reunião com a placa "Reunião às 18:00": trancada com cadeado de papel e "2/5"; aberta, acesa e "5/5" | 9 | `/final` com 5/5 |
| `obj-tania`, `obj-caio`, `obj-neide` | NPCs de frente com plaquinha (ver abaixo; somem no 5/5) | 10, 11, 12 | Fala curta e, havendo mensagem, o chat |
| `obj-hello` (+ `obj-hello-balao`) | Ficha "h" lilás no monitor e balão "quer que eu explique?" | 14 | Passeio, com aviso de 0 ponto |
| `obj-planta` | Samambaia no vaso de terracota | 15 | Segredo "Planta" |
| `obj-lembrancas` | Moldura vazia até o 5/5; depois, cinco lembranças: folha do caderno (1985), disquete (1989), crachá (2000), boleto (2005), adesivo (2015) | 16 | Cartões e Final |
| `obj-quadro` | Quadro de vidro com os quatro blocos de `md-1` | cenário | |
| `obj-janela`, `obj-fones`, `obj-dias`, `obj-cafe` | Janela (céu mais escuro no 5/5), fones pendurados, quadro "dias sem incidente: 0", caneca "h" | cenário | |

O dev (`id="dev"`) é o de `dev-2026.svg`: de costas, cabelo grisalho, suéter verde-acinzentado, calça `#3B3F4E`, de pé na faixa de piso (nos SVGs de base ele aparece sentado).

## Falas dos NPCs (bordões já existentes)

- **Tânia:** "Mostra o diff." (segura um tablet com linhas verdes e coral, sobrancelha irônica).
- **Caio:** "Aceitei tudo e deu certo! Acho." (segura um notebook com um botão verde enorme de aceitar).
- **Neide:** "Desconfie com carinho." (óculos, crachá e um chaveiro com uma chave grande: as "fechaduras").
- **Otávio:** só pelo celular ("É só um detalhe."), não aparece na cena.

## O que é inventado

- **Cores de roupa e cabelo** de Tânia (blusa magenta, cabelo preso), Caio (moletom verde, cabelo bagunçado) e Neide (cardigã verde-água, cabelo grisalho cacheado, óculos). Só se sabe a cor de cada remetente (`#E8A0D8`, `#9BD07A`, `#6FD3C0`). A pele de cada um também é escolha minha. Conferir com a ficha final do elenco.
- **Humor:** quadro "dias sem incidente: 0", botão "aceitar tudo" no notebook do Caio, chaveiro da Neide, "Agente 3" com seta circular na frota (o "Em círculos" da identidade) e A4 em pausa.
- **Objetos:** relógio digital, bandeja de e-mail, fones pendurados, ficha "h" do Hello no monitor, ícones A1 a A4, símbolos do Painel, cores de livros, vidro da sala de reunião (faixas de luz), "5/5" e "2/5" escritos na porta, "login no ar / 4 de 4 agentes ok / tokens: sobrando" no 5/5 (o texto do Painel no 5/5 é meu; `md-5-fim` só diz "login no ar" e "tokens sobrando").
- **Cena das lembranças:** o desenho de cada objeto (folha com onda azul, disquete azul com etiqueta, crachá com foto e cordão coral, boleto com código de barras, adesivo amarelo) é meu. Nada de nome nos objetos.
- **Layout:** sala de reunião de vidro em corte, porta fora da sala, quadro de vidro dentro, tudo numa vista de casa de bonecas. O wireframe do plano tinha a porta dentro da vista da sala, e eu a puxei para a direita para caber o painel "Aqui perto".
- **Cores extras de cena:** terracota `#B65A3A`/`#8E432A` (porta, vaso), sala `#38325A`, vidro `#5B5486`. O total passa de 9 cores por causa dos NPCs e das cores de estado (verde, azul, coral, lilás).
- **Hora e dia:** 17:51 no explorar e na conversa (`hora` de `md-3-demanda`), 18:28 na porta (`hora` de `md-5-fim`); o Painel no 5/5 diz 17:57, que é o horário que o texto de `md-5-fim` dá para o fechamento. A data da cena (sexta, 11 de dezembro de 2026) é do plano e não aparece escrita.
- No 5/5 todos saem (como no plano) e o dev fica sozinho junto à porta; a fala de fechamento chega pelo chat.
- **Aparência dos NPCs:** nada em `docs/historia.md`, `docs/dialogos/` nem em `resources/js/canais/2026/` descreve roupa ou cabelo de Tânia, Caio e Neide, só cor de remetente e bordão.

## Precisa de fonte ("a conferir")

- Sala de reunião de vidro, LED branco, ilhas e "tela grande de alertas" como cenário de produto em Belo Horizonte em 2026 (plano diz "a conferir").
- Quem pendura "dias sem incidente" e a placa "Reunião às 18:00" (costume de escritório, sem fonte do jogo).
- Fones sem fio e notebook com segundo monitor ultrawide: plausíveis para 2026; a marca nunca aparece.
- Tablet da Tânia com diff, que não está no plano, só no bordão "Mostra o diff.".
- A frase "Ficar mais um pouco" do botão secundário da porta: texto de interface inventado, não está em `docs/`.
- "feitas 2/5" na tela de 2026 supõe o mesmo calendário das outras épocas.

## Dúvidas de direção para o dono decidir

1. **A tarefa mostrada.** Usei `md-3` por causa do Painel de alertas. A `md-1` mostraria melhor o chat com a Tânia e o Caio, mas teria de ser 0/5.
2. **O dev em pé.** Nas telas ele anda de pé e de costas na faixa de piso; nos SVGs de `design/svg/` ele está sentado. Manter o dev sempre em pé ou voltar à cadeira no ponto 1?
3. **Escritório vazio no 5/5.** Todos saem e a fala chega só pelo chat. Vale deixar a Tânia na cena para a despedida?
4. **A parede de lembranças.** Antes do 5/5 ela aparece com cinco molduras tracejadas vazias e o ano de cada uma; no 5/5 enche (o plano a lista como mudança de `md-5`). Se o jogador não tiver ganho alguma lembrança, a moldura dela fica vazia também. É isso mesmo, ou a parede só nasce no 5/5?
5. **Hello como objeto.** Hoje ele é uma ficha "h" no monitor e um balão. Vale um objeto próprio (totem, mascote) para o Passeio ser mais fácil de achar?

## Vizinha

`../2015` ainda não existia quando fiz estas telas, então a coerência com ela não foi conferida. Usei 1989 e 2000 como referência de estrutura.
