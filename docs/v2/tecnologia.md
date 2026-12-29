# v2: movimento e tecnologia

Escala de esforço usada em todo `docs/v2/`: **P** = até 1 dia de um dev com agentes; **M** = 2 a 4 dias; **G** = 1 a 2 semanas; **GG** = mais de 2 semanas (evitar). São estimativas de ordem de grandeza, sem medida: quem pegar a etapa refaz a conta.

## O que a v1 já tem e a v2 aproveita

- `design/svg/quarto-<ano>.svg` (1280 x 800), `dev-<ano>.svg`, `pc-<ano>.svg`, `tela-<ano>.svg`: a arte-base de cada época já existe em SVG.
- `canais/registro.ts` carrega o pacote de cada época com `import()`. O escritório usa o mesmo mecanismo.
- `MesaDaEra` (a camada de tela cheia com o canal) e `useMesa` (estado) abrem a conversa. `useReduzirMovimento`, `som.ts` (um só controle de áudio, mudo por padrão) e os tokens `--ep-*` já existem.
- O CSP não tem `unsafe-eval`. A cena precisa funcionar sem `eval`, sem `foreignObject` e sem script em SVG.

## Opções avaliadas

| Opção | Como é | Prós | Contras | Esforço |
| --- | --- | --- | --- | --- |
| **A. Grade 2D com tiles em canvas** (Phaser, PixiJS ou própria) | O dev anda livre pelo mapa, colide com paredes | Sensação de "jogo de verdade"; movimento livre | Biblioteca pesada, tilesets novos para 6 épocas (a arte atual é SVG chapado, não tile), colisão e câmera para fazer, acessibilidade ruim (canvas não tem foco nem leitura), controles de toque, consumo de bateria. Foge da identidade de "SVG sem sombra" | GG |
| **B. Isométrica** | Vista 2:1, objetos em rombo | Visual de portfólio | Toda a arte refeita, ordenação de profundidade, a pior acessibilidade e o maior custo de arte | GG |
| **C. Ponto-e-clique puro** | Cena fixa, hotspots clicáveis, sem caminhada | Barato; acessível; funciona bem a 390 px | "Escritório para se mover" perde o mover: o dev não anda | P a M |
| **D. SVG/DOM com pontos de passagem** (recomendada) | A cena é um SVG por época; cada objeto é um `<button>` real posicionado sobre o desenho; o dev anda por um grafo de pontos de passagem (waypoints) com `transform` | Reaproveita a arte atual; foco, teclado e leitor de tela de graça; zero biblioteca; chunk pequeno por época; funciona com `prefers-reduced-motion` (teletransporte); fácil de testar no Vitest | O movimento não é livre (só entre waypoints); cena com muitos nós SVG pode pesar no celular fraco (medir) | M a G |
| **E. Canvas 2D próprio** | Sprite sobre fundo desenhado em canvas | Controle total de desempenho | Foco e leitura precisam ser reconstruídos em DOM paralelo; sem ganho claro sobre D | G |

## Recomendação: D, "cena de pontos"

**O que é.** Cada escritório é um componente `Escritorio<ano>` que renderiza (1) o fundo em SVG inline, (2) os objetos como `<button>` reais, posicionados em porcentagem sobre a cena, (3) o dev como um `<g>` (ou `<img>` SVG) que se move com `transform: translate()` entre waypoints, e (4) as marcas de "novo" e as legendas.

**O movimento.**

- O conteúdo (`docs/escritorios/<ano>.json`) traz um **grafo de waypoints** (`id`, `x`, `y`) e, para cada objeto, o waypoint onde o dev para (`para`).
- Clicar (ou tocar, ou Enter) num objeto calcula o caminho mais curto no grafo e anima o dev em 300 a 800 ms (teto), com uma ou duas paradas. Um segundo toque cancela a caminhada e abre o objeto na hora.
- Teclado: **setas** movem o foco para o objeto vizinho pelo mapa de vizinhança (`vizinhos` no JSON, gerado por um script e conferido em teste); **Tab** segue a ordem de leitura; **Enter ou Espaço** ativa; **Esc** fecha a conversa e volta o foco ao objeto.
- O jogador pode também **andar livremente nos waypoints com WASD ou setas** (modo "passear"): é só mais uma forma de escolher o próximo waypoint. Nada de colisão, nada de física.

**Por que não o "movimento livre".** O ganho de imersão da grade livre não paga o custo em arte, acessibilidade e peso para um jogo de portfólio de custo zero. O grafo de waypoints dá a sensação de "estou aqui" com 1/10 do esforço, e o jogador que não quer andar usa a lista.

### O fallback obrigatório: lista de objetos

Toda cena tem um painel "Aqui perto" (e "Ver todos os N pontos") com os mesmos objetos como botões de 44 px, em ordem por distância ao dev. É o caminho principal no celular e no leitor de tela, e o plano B de quem desliga o movimento. A cena e a lista leem o **mesmo estado** (`useEscritorio`), então não podem divergir. Teste: para cada escritório, a lista e a cena têm os mesmos ids.

## Desempenho (alvos, a medir)

Os números abaixo são **metas de orçamento**, não medidas. A etapa E1 mede e ajusta.

| Item | Meta |
| --- | --- |
| JS comum do escritório (motor, hook, lista) | até 25 KB gzip, carregado só na fase |
| Pacote de cada época (SVG + JSON + CSS) | até 40 KB gzip, carregado com `import()` como os canais |
| Nós SVG na cena | até 300 por época. Decompor os `quarto-*.svg` (hoje feitos de muitos `<rect>`) em `<g>` e `<use>` reduz |
| Animação | só `transform` e `opacity`. Sem `filter`, sem sombra animada. `will-change` apenas durante a caminhada |
| Quadros | 60 fps num celular intermediário, medido no Chrome com 4x de CPU throttling |
| Tempo até interagir | A cena aparece com o objeto da demanda em até 1 s depois dos canais carregados. A espera mostra a cor do tampo da época (como a mesa de hoje) |
| Memória | Um escritório por vez na memória. Sair da fase libera o chunk |

## Celular a 390 px

A cena é 1280 x 800. Em 390 px de largura ela ficaria com 244 px de altura, ilegível. Solução:

- **Recorte que segue o dev.** A cena é mostrada em um recorte de 560 x 800 (proporção 0,7), escalado para a largura da tela (390 x 557). A câmera é um `transform` na cena que acompanha o dev e para nas bordas.
- **Lista "Aqui perto" fixa embaixo**, com 3 botões de 44 px e "Ver todos".
- **Barra inferior**: "Ir ao código" e "Mesa" (abre a última conversa).
- Toque duplo no fundo da cena: o dev anda até o ponto. Alvos de objetos com pelo menos 44 x 44 px (aumentando a área clicável com `padding` transparente, sem mexer no desenho).
- Orientação horizontal: usa a cena inteira e esconde a lista.
- Sem pinça e sem arrastar para mover a câmera, para não brigar com a rolagem da página.

## Acessibilidade

| Tema | Decisão |
| --- | --- |
| Teclado | Tudo por teclado: Tab, setas (mapa de vizinhos), Enter/Espaço, Esc. Foco visível com `--ep-foco` e `--ep-foco-contra` (contraste AA) |
| Leitor de tela | A cena é um `role="group"` com `aria-label` ("Laboratório de Micros, 1985, 3 de 5 tarefas"). Cada objeto é um botão com nome falado: "Telefone de disco. Dona Zilda está ligando. 1 mensagem nova." O dev é decorativo (`aria-hidden`). Cada chegada anuncia numa região `aria-live="polite"`: "Você está no telefone." |
| Movimento reduzido | Com `prefers-reduced-motion`, nada anda: o dev aparece no destino, as animações (goteira, LED, carimbo) viram estado fixo e as mudanças viram fade curto. Existe também a opção "Passeio rápido" no menu, para quem quer a cena mas sem caminhada |
| Cor | Nunca só cor: o estado de cada objeto tem ícone e texto ("novo", "lido", "trancado") |
| Alvo | 44 px ou mais |
| Som | Mudo por padrão, um único controle (`som.ts`). Nenhuma informação só por som: todo toque de telefone também tem selo visual |
| Texto | Mínimo de 13 px, 15 px no corpo. Tudo em pt-BR |
| Foco ao voltar | Ao fechar a conversa, o foco volta ao objeto que a abriu (como a mesa de hoje volta ao botão da conversa) |

## Como conversa com Inertia e React

- **A rota não muda.** `GET /fase/{n}` segue sendo a página `Fase`. Com o flag `HELLO_ESCRITORIO`, ela recebe a prop `escritorio` (o catálogo da época e o estado derivado do progresso). Sem o flag, a prop é `null` e tudo se comporta como hoje.
- **Escritório e editor são o mesmo componente-página.** A visão (`local: 'escritorio' | 'editor'`) é estado do cliente, em um hook `useLocal`. Trocar de visão não faz visita Inertia, e o rascunho do CodeMirror não se perde.
- **Dados vêm por props e recarga parcial.** Depois de uma tentativa, a página pede `only: ['progresso', 'mensagens', 'escritorio']` (a recarga parcial do Inertia), então o escritório mostra a nova mensagem e o novo estado sem refazer tudo.
- **Posição do dev no `localStorage`**, por jogador e fase. O servidor nunca recebe posição.
- **Marcos** (objetos vistos, segredos, conquistas) vão por um `POST` pequeno, em lote e com limite (ver `arquitetura.md`).
- **Cada época é um chunk** pelo registro de canais. O registro ganha `escritorioDaEra(ano)` com o mesmo contrato.
- **Teste.** Vitest com Testing Library: a cena renderiza, a lista tem os mesmos ids, Tab percorre na ordem, setas movem o foco, Enter abre a conversa certa, `prefers-reduced-motion` não anima, e o texto de NPC com `<img onerror>` aparece como texto.

## Estimativa por item

| Item | Esforço |
| --- | --- |
| Contrato do conteúdo (`docs/escritorios/<ano>.json`) e validador | M |
| Motor (hook de estado, grafo de waypoints, caminho mínimo, animação, foco) | G |
| Lista "Aqui perto" e atalhos | M |
| Câmera de recorte a 390 px | M |
| Decompor um `quarto-*.svg` em objetos e camadas (por escritório) | M |
| Conteúdo e textos de um escritório (por escritório) | M |
| Som sintetizado por época (telefone, fax, matricial, modem, campainha) | M |
| Testes de acessibilidade (axe no Vitest, teclado, reduced motion) | M |
| Medir desempenho (Chrome com CPU 4x) e ajustar | P a M |

Total para o motor e o primeiro escritório (E0 e E1): cerca de **G + M + M + M**. Cada escritório seguinte: cerca de **M** (arte e conteúdo), porque o motor é o mesmo.

## Riscos desta escolha

- **A cena "parada" decepciona** quem esperava um jogo de andar livre. Mitigação: o escritório é vivo (goteira, LED, carimbo, NPCs em trilho com 3 posições) e a lista não é a protagonista.
- **A arte de hoje foi desenhada para ser cena de viagem**, não mapa. Algumas partes serão refeitas. Mitigação: E1 desenha só 1985; os demais seguem o que der certo.
- **Peso em celular fraco.** Mitigação: o orçamento acima e a opção "modo leve" (lista + fundo estático).
