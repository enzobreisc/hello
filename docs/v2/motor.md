# Motor do escritório (v2)

O escritório é uma camada **opcional** por cima da fase: uma cena em SVG onde o dev anda entre objetos que abrem o que o jogo já tem (a mesa de mensagens, o editor, a impressora, o guia, o Passeio) e uma porta que leva à viagem. Fica atrás de `HELLO_ESCRITORIO` (desligado por padrão). Com a flag desligada a fase é a da versão 1, e "Ir direto ao código" está sempre à mão.

O escritório **não escreve** progresso, ponto nem tentativa. Tudo que ele mostra (tarefas feitas, "novo", porta) o navegador deriva de `jogo`, `mesa` e `progresso`, que a página já tem. O servidor só entrega texto e geometria da cena, campo a campo (`app/Escritorio`).

## Peças

| Onde | O que faz |
| --- | --- |
| `docs/escritorios/<ano>.json` | O contrato de uma época: waypoints, ligações, objetos, NPCs, porta, lembrança. |
| `app/Escritorio/` | `Catalogo` (anos), `CarregadorDeEscritorio` (lê, valida, monta por lista fixa), `ConteudoDoEscritorio`. |
| `resources/js/escritorio/motor/` | O motor, congelado: grafo, câmera, teclado, `useEscritorio`, `Cena`, `AquiPerto`, `Janela`, `estado`. |
| `resources/js/escritorio/Escritorio.tsx` | O HUD, a lista, as falas, as janelas e os atalhos. |
| `resources/js/escritorio/<ano>/` | O pacote da época: a arte e o `index.ts`. |
| `resources/js/escritorio/registro.ts` | Uma linha por época. |
| `tools/escritorio/gerar-cena.mjs` | Gera `1985/Arte1985.tsx` das telas aprovadas em `docs/v2/telas/1985/`. |

## Como acrescentar uma época

1. Escreva `docs/escritorios/<ano>.json` seguindo o de 1985. O ano precisa estar em `Catalogo::ANO_DA_FASE`. Rode `vendor/bin/pest tests/Feature/Escritorio`: o contrato recusa marcação, campo de pista, grafo desconexo, atalho repetido, canal que não existe em `docs/mensagens/` etc.
2. Crie `resources/js/escritorio/<ano>/` com a arte (`Cenario`, `Dev`, só desenho: sem script, evento, link nem `foreignObject`; o teste de `contrato.test.tsx` confere) e um `index.ts` que exporta `{ Cenario, Dev, pilula, epocaDoCenario }`. Para 1985 a arte sai do gerador: `node tools/escritorio/gerar-cena.mjs`.
3. Acrescente **uma linha** em `registro.ts`: `<ano>: () => import('./<ano>').then((m) => m.default),`.
4. Inclua o ano no teste de registro (`contrato.test.tsx`) e a tarefa de cada fase nos testes de código inicial, se houver tarefa nova.

O motor não muda. Se uma época pedir um comportamento que o motor não tem, isso é mudança de motor, não de época.

## Campos do contrato por época (E1.1, correções do motor)

Todos validados em `CarregadorDeEscritorio::validar`, montados campo a campo em `tipar` e tipados em `resources/js/escritorio/tipos.ts`. Campo novo que não esteja nos três não chega ao navegador.

| Campo | Obrigatório | O que faz |
| --- | --- | --- |
| `lembranca.quem` | sim | O id de um NPC do arquivo: é quem fala (com o nome dele) quando a porta destrava. Antes era sempre a Dalva. |
| `lembranca.formato` | sim | `folha` (frente e verso, como o caderno de 1985; `verso` obrigatório) ou `peca` (um objeto só: `frente` é o título e `verso`, opcional, a legenda; sem a inclinação da folha). |
| `calendario.andamento` e `calendario.fechada` | não | O que o calendário diz, com `{feitas}`, `{total}` e `{faltam}`. Sem o bloco, texto neutro ("tarefas feitas"). 1985 usa "folhas viradas". |
| `objetos[].falas` | não | Só em objeto `segredo`: de 2 a 10 falas, sem repetição, só dele, com contador próprio (`hello:escritorio:segredo:<fase>:<objeto>`). Sem `falas`, vale o bloco `segredo` da época e o contador antigo (`hello:escritorio:segredo:<fase>`). |
| `npcs[].abre` | não | O objeto de canal que o NPC abre ao ser tocado. Precisa ser `canal` e listar o remetente do NPC em `de`. Sem ele, o primeiro canal do remetente (como antes). |
| `objetos[].some_quando` e `objetos[].so_quando` | não | O objeto some da cena, da lista "Aqui perto", dos atalhos 1..9 e das setas (`some_quando`) ou só existe (`so_quando`) enquanto o estado vale. Lista fechada: `porta_aberta` (5/5 **e** fechamento lido, o mesmo instante em que a arte troca para o cenário de dezembro) e `porta_trancada`. Só em `segredo`, `guia` e `saida` (o resto é peça do jogo), e nunca os dois campos no mesmo objeto. Usado em 2005: as caixas de panelas saem da arte com a porta aberta, e o objeto sai junto. |
| `dev.escala` | não | De 0,5 a 1: o tamanho do dev na cena, encolhido em torno da âncora (os pés), sem mexer na arte. Sem ele, 1. 2005, 2015 e 2026 usam 0,8 (o dev de costas escondia a mesa e a porta); 1985, 1989 e 2000 ficam em 1 (decisão do dono, ver abaixo). Qualquer outro campo em `dev` é recusado. |
| `cena.piso` | não | Cor do chão na borda de baixo da cena (`#RRGGBB`, validada). No desktop a cena é mais larga que alta e sobrava uma faixa escura sob ela: o palco a preenche com essa cor (`.esc-piso`), como se o chão continuasse. No celular não se usa. |
| `npcs[].sai_ao_fechar` | não | O NPC já foi embora com a porta aberta (5/5 e fechamento lido): some da cena e da lista, junto com o botão. Usado em 2026. |

A arte da época também recebe do motor (todos opcionais, as épocas antigas não mudam):

- `Cenario` recebe `jogador`, o nome do jogador (`mesa.nome`). Só 2000 desenha nome (o crachá, `2000/cracha.ts`: errado de propósito, "Ana" vira "ANNA"; só letras, o texto entra como filho de `<text>`).
- `Dev` recebe `variante`, o que `pacote.varianteDoDev(feitas, portaAberta)` devolve. 2000 troca o dev sentado pelo de pé, ao lado da cadeira vazia, quando a porta abre (`desktop-porta.html`). As outras épocas mostram o mesmo dev nas telas aprovadas, então não têm variante.
- O gerador de 2000 (`tools/escritorio/gerar-cena-2000.mjs`) produz as duas variantes e a cadeira vazia; não edite `Arte2000.tsx` à mão.

**Câmera do celular** (`motor/camera.ts`, conta pura, com teste): a cena de 1280 x 800 é vista por uma janela de `recorte_celular` unidades de largura e da altura que a tela mostra (o recorte tem de 300 a 460 px de altura, então o alto da cena também fica de fora). A janela segue o dev e, nesta ordem: (1) o dev fica à vista, com 110 unidades de folga da borda; (2) a porta (peso 2) e a lembrança, quando existe (peso 1), entram o máximo que couberem sem tirar o dev, mexendo o mínimo da posição natural; (3) o objeto com o foco do teclado ou selecionado (pela lista ou por atalho) vence até o dev, se estiver com menos da metade à vista: a câmera vai a ele pelo menor passo. No eixo y a janela cola no chão, e só sobe para o objeto escolhido. O foco do teclado nunca rola o recorte (o `scroll` volta a 0): quem anda é a câmera.

**Rótulos presos ao recorte**: a pílula de cada objeto e o "novo" da cena são empurrados para dentro da janela visível (`prenderNaJanela`; a conta usa onde a câmera vai parar, não onde ela está no meio da caminhada). Objeto todo fora da janela não mostra rótulo (continua na lista). No desktop a janela é a cena inteira, então os rótulos também não saem pelas bordas (2026, painel de alertas no topo).

**Chegada sem janela**: segredo, calendário, porta, guia sem conteúdo e fala de NPC levam o foco do teclado ao objeto e anunciam a chegada junto com a fala ("Você está na porta do corredor. Protocolo pendente. ..."), como as outras chegadas.

**Classes**: `.esc-selo` é só o selo de som (`sons/sons.css`, escopado com `[data-som]`); o "novo" da cena é `.esc-novo`; o do painel "Aqui perto" é `.esc-perto-novo`.

**Painel "Aqui perto"**: no desktop (a partir de 900 px) a coluna da direita é do painel e da tarefa em curso; a cena ocupa o resto (`.esc-palco` com `padding-right`). Nada cobre a porta nem os objetos. No celular o painel continua embaixo da cena.

## Desvios do plano (decididos na construção)

- **Tipo `porta`**: o plano lista o objeto 9 como `calendario`; o JSON usa `porta` para a porta e mantém um `calendario` próprio (#8). O teste de contrato normaliza isso.
- **Setas do teclado**: o vizinho é achado pela geometria (`motor/teclado.ts`), sem `vizinhos` no JSON. Há teste de que todo objeto é alcançável só pelas setas.
- **Campo `chegada`**: o texto curto que o leitor de tela ouve ao chegar ("Você está no telefone."). Obrigatório em todo objeto, até 80 caracteres.
- **`passeio_tarefas`**: a prop da fase traz a trilha do Passeio (`config('hello.passeio.trilha')`); o objeto do Hello só aparece quando a tarefa atual está nela.
- **Estado no cliente**: "novo", tarefas feitas e porta são derivados no navegador. A porta abre com 5/5 **e** o fechamento (`asm-5-fim`) lido; sem mesa, o fechamento conta como lido.
- **Calendário**: a variante do cenário é por tarefas feitas (jan 0–1, mar 2–4, dez com a porta aberta).
- **Mesa numa caixa**: com o escritório, a mesa abre numa caixa sobre a cena, com "Voltar ao escritório" e "Ir para a tarefa".
- **Preferência**: "ir direto ao código" fica em `localStorage` (`hello:escritorio:local`); a posição do dev, em `hello:escritorio:<fase>`. Nada disso vai ao servidor.
- **Sem validador em Python**: o contrato é validado em PHP (`CarregadorDeEscritorio::validar`), que é o que roda em produção.
- **Peso da cena**: o 1985 desenha cerca de 295 nós de DOM por estado (meta do plano: 300; eram ~530 até o ENZ-232, quando o gerador passou a juntar formas de mesma cor em `<path>`). O teste do 1985 segura em 300; as outras épocas seguram em 600. O pacote da época desce sob demanda (chunk do escritório 20 KB, arte 24 KB, 7 KB gzip cada).

## Passeio guiado e marcos (E11)

- **Passeio**: o objeto do Hello abre `PasseioGuiado` numa `Janela` (ver `docs/passeio.md`). Não há mais navegação para `/passeio/{tarefa}` a partir da cena; a prop `aoAbrirPasseio` saiu do `Escritorio`.
- **Marcos**: `motor/marcos.ts` (`criarLoteDeMarcos`, `useMarcosDoEscritorio`) junta os objetos abertos e chama `enviarMarcos(fase, objetos)` de `conquistas/avisos.ts`, que repassa as conquistas novas a `avisarConquistas`. Só vão ids de `escritorio.marcaveis` (os do `Catalogo`), sem `obj-`, até 20 por lote, no máximo um POST a cada 20 s; ao desmontar, `pagehide` ou esconder a aba, o resto sai com `keepalive`. Erro é engolido. O cliente nunca decide conquista.

## Fora desta etapa

As outras cinco épocas, o modo de passear com WASD, som por época.

## Rodada 2 do motor (ENZ-300, 301, 302): o que mudou e o que ficou com o dono

Conferido no navegador, mudo, em 390 e 1440 px, nas seis épocas com 0/5, 2/5 e 5/5 (fechamento lido), com `HELLO_ESCRITORIO=1` só no `.env` local. A medição abaixo é de rótulos fora do recorte (esquerda, direita, topo), medidos pelo DOM antes e depois.

| Achado | Antes | Depois |
| --- | --- | --- |
| Rótulo cortado na borda do recorte a 390 px | 14 dos 36 estados (todos a 390 px; a 1440 nenhum) tinham rótulo fora do recorte (2000: "Porta da casa" 28 px para fora; 2005: "E-mail da Marlene" e "Mensageiro"; 2026: "Painel de alertas") | nenhum, nos 36 estados (6 épocas x 3 x 2 larguras) |
| Atalho 1..9 em segredo, porta, calendário | o dev andava, o foco ficava no `body` e o leitor de tela só ouvia a fala | o foco vai ao objeto e o anúncio é a chegada mais a fala |
| Caixas de panelas (2005, 5/5) tocáveis sem arte | existia na lista e na tecla 9 | `some_quando: "porta_aberta"`: some da cena, da lista e da tecla 9 junto com a arte |
| `.esc-selo` de dois donos | regra provisória `.esc-perto-item .esc-selo` | `.esc-perto-novo`; a regra provisória saiu |
| Dev grande escondendo mesa e porta | sprite no tamanho da arte | `dev.escala` 0,8 em 2005, 2015 e 2026 |
| Faixa escura de 152 px sob a cena a 1440 x 900 | cena 1108 x 693 num palco de 845 | a faixa é o chão da época (`cena.piso`) |
| Celular: porta e parede de lembranças fora de vista com o dev no notebook | 2026 5/5: porta cortada | a janela puxa a porta e a lembrança até onde o dev ainda cabe (2026 mostra a porta aberta com o dev) |
| Foco fora do recorte no celular | o foco por Tab podia rolar o recorte, sem câmera | o recorte não rola; a câmera vai ao objeto com o foco |

Ficou com o dono (arte ou decisão de produto, não do motor):

- **Cena densa no celular.** Em 2015 e 2026 a janela de 560 unidades mostra 3 ou 4 objetos e os rótulos dos mais perto se empilham (Painel de alertas, Notebook e Chat da equipe, em 2026). Só se resolve redesenhando a cena menos cheia, ou aceitando um `recorte_celular` maior (cena menor na tela).
- **Dev e porta no 2015/2026 a 390 px.** Mesmo com a câmera, dev no notebook e porta a 400 unidades não cabem juntos numa janela de 560 com o dev inteiro: a câmera mostra a porta quase toda, mas a parede de lembranças (2026) fica pela metade. Alternativa: um waypoint de espera mais perto da porta, ou `dev.inicio` na porta quando a fase termina.
- **`dev.escala` em 1985, 1989 e 2000.** Ficou em 1 porque as revisões dessas épocas não apontaram o dev. Mudar o tamanho muda a composição aprovada.
- **`cena.piso`** é a cor da última linha da arte, medida na tela (1985 pelo quadriculado mais escuro). Se a arte trocar o chão, a cor precisa acompanhar.
- **Marco `panelas` (2005).** Com `some_quando`, quem fecha a fase sem nunca ter tocado nas caixas não consegue mais a conquista "Mil panelas" depois da porta aberta. Aceitar, ou dar o marco por outro caminho.
- **Fora do pedido, visto de passagem:** a página do celular não rola (`.esc` com `overflow: hidden`): em 5/5 o cartão "Atravessar a porta" empurra "Ir direto ao código" e "Mesa" para baixo da primeira tela; a caixa "Da próxima vez, ir direto ao código" da mesa tem o `input` de 20 x 20 px.
