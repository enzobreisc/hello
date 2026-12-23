# hello.\*: revisão final de direção de arte da versão 1

23 de dezembro de 2026

Passada pela versão 1 inteira no Laravel (conta nova → início → abertura → modo → mesa e fase 1 → ponte → fase 4 → ponte → fase 6 → final → ranking e perfil), em 1920, 1440, 1024 e 390 px, com Chrome sem interface, som mudo (`hello.som=0` antes de qualquer página, botão de som nunca clicado), axe-core para contraste e nomes acessíveis, e uma passada com `prefers-reduced-motion`. Capturas em `docs/telas-v2/`. Os arquivos `antes-*` são de antes da revisão.

## O que mudou

### 1. "Abrir a conversa" com o desenho de cada época

O botão era um retângulo genérico de 1 px, igual nas três épocas. Agora ele usa o botão secundário da própria época, o mesmo de "Abrir o manual" (1985), "Manual do banco" (2005) e "Guia" (2026). O selo de não lidas tem a cor e o canto da ação da época (azul de 1985, laranja de 2005, âmbar de 2026). O leitor de tela ouvia "Abrir a conversa 2". Agora ouve "Abrir a conversa, 2 mensagens não lidas", no singular quando há só uma. Componente `BotaoDaConversa` em `fase/Comum.tsx`, com teste. Capturas: `fase{1,4,6}-conversa-foco-*.png`.

### 2. Canais e palcos sob demanda

| Pacote | Antes | Depois |
| --- | --- | --- |
| `Fase` | 577 kB (aviso de > 500 kB) | 368 kB |
| `Viagem` | 65 kB | 3 kB, mais o palco da viagem aberta (13 a 36 kB) |
| Canais | dentro de `Fase` | um pacote por época (24 a 42 kB) |
| Layouts de C, PHP e JS (versão 2) | dentro de `Fase` | pacotes próprios |

O build não avisa mais. Para não piscar:

- **Componentes preguiçosos criados uma vez.** `canais/registro.ts` monta cada `lazy()` uma vez, fora do render. Um componente novo a cada render desmontaria a mesa.
- **A fase começa a baixar cedo.** Ela baixa os canais de todas as épocas da chegada (a de 1985 e a de 2005, na fase 4) assim que abre.
- **A espera tem a cor do tampo.** Enquanto o canal chega, a mesa mostra a cor do tampo da época. A viagem mostra o fundo escuro da cena (`mesa-espera-1440.png`).
- **Os palcos mantêm a cobertura de efeitos.** Os palcos sob demanda (`cutscenes/sobDemanda.ts`) repetem a declaração `cobre` do palco real. Um teste confere cada cena, para nenhum efeito sumir nem sair duas vezes.

### 3. Mesa → editor

A mesa entrava com fade e sumia de uma vez. Agora entra e sai em 200 ms, com fade e uma descida de 12 px. Com movimento reduzido, faz só o fade. A saída mostra o último quadro aberto, sem aceitar "Seguir" nem Esc de novo. Depois o foco vai para "Abrir a conversa", que é por onde se volta à mesa. Quem abre a página com a mesa já fechada não perde o foco: ele só vai para o botão quando a mesa termina de sair. A troca de grupo na chegada (de 1985 para 2005) entra em fade sobre a cor da mesa. A faixa preta de 72 px no pé da mesa sumiu: a folga dos controles usa a cor do tampo. Hook `fase/mesa/useSaida.ts`, testado com relógio falso. Captura do meio da saída: `mesa-saida-1440.png`.

### 4. Modos e pistas coerentes com a época

- **Dentro da fase:** o selo e o seletor de modo usam o raio da época (`--ep-raio`, token novo). O seletor tem 44 px de altura, perdeu a seta do sistema e ganhou uma seta desenhada na cor do texto. Pistas e "ver a solução" usam os botões da época (`botao-era`), e não mais um botão de 1 px igual em todas.
- **Tela de modos (`/modo`):** fica na paleta da moldura (identidade, princípio 3: telas fora das fases usam tinta, papel e âmbar). A época aparece só na linha "a seguir: hello.asm · 1985", como no início. Outras mudanças:
  - `fieldset` e `legend`;
  - o estado em texto ("(•) escolhido"), além da cor;
  - um anel de foco no cartão (antes o rádio escondido não mostrava foco);
  - respiro antes do botão (estava colado aos cartões).

### 5. Acessibilidade

- **Foco visível em todas as épocas.** Tokens novos `--ep-foco` e `--ep-foco-contra` formam um anel de 3 px com um filete de contraste. Antes, o âmbar sozinho dava 1,6:1 no caderno de 1985 e nos painéis de 2005. O filete é um "aro" (princípio 5), não uma sombra difusa.
- **Contraste AA corrigido em dois pontos:**
  - as etapas futuras ficavam a 0,6 de opacidade (3,67:1);
  - a linha selecionada do correio de 2005 tinha texto escuro sobre o azul (2,96:1), porque `.c5 button { color: inherit }` ganhava da seleção.
- **Alvos de 44 px** em "A demanda inteira", "A história", no seletor de modo, nos botões de aviso e no menu da moldura.
- **Nomes acessíveis.** O botão "você é Ana ✎" agora tem um nome que contém o texto visível. "Código inicial" saiu de dentro da lista de abas do monitor de 1985.
- **Movimento reduzido.** O cursor das cenas piscava sem fim (só mais devagar). Agora fica aceso. Os botões não afundam nem fazem transição.
- **axe-core** (wcag2a e wcag2aa) em 1440 e 390 px, em todas as telas da volta: zero violações, exceto o falso positivo da última seção.

### Outras correções

- **Início:** era uma lista genérica. Agora segue a estrutura da identidade (`design/componentes.md`, seção 8):
  - símbolo de 84 px e logotipo de 76 px;
  - texto de 22 px;
  - botão âmbar de 68 px com "1985" em mono;
  - lista das épocas;
  - a mesa de 1985 ao lado (`quarto-1985.svg`), com contorno e sem sombra.

  No celular, o botão vem primeiro. O título da página passou a ser o logotipo (`h1` "hello.*"). O ano em mono fica só em "Jogar como visitante", que é a jornada nova; "Continuar a jornada" não mostra ano, porque quem está no meio do jogo pode estar em 2026. O texto dizia "quatro tarefas em cada uma", mas a fase tem cinco (quatro mais o desafio). Troquei por "as tarefas de cada uma"; confirmar se é o tom desejado.
- **Criar conta:** o campo "Nome" não tinha estilo (input sem `type`).
- **Moldura:**
  - títulos num tamanho só (36 px);
  - o nome do jogador antes dos botões do menu (antes ficava solto entre "Perfil" e "Sair");
  - hover e clique em todos os botões (clareia, afunda 1 px).
- **Fase:**
  - "A história" e "A demanda inteira" voltaram a ter o triângulo, que gira ao abrir;
  - as abas do monitor de 1985 quebram bem em 390 px.

## Conferido

| Item | Como | Resultado |
| --- | --- | --- |
| Rolagem lateral | Todas as telas da volta em 1920, 1440, 1024 e 390 px | Nenhuma |
| Console | Mesmas telas | Sem erros, fora o aviso do Chrome sobre `interest-cohort` no cabeçalho de segurança, que é só ruído |
| Movimento reduzido | `getAnimations()` com a preferência ligada | Nenhuma animação infinita (era 2, na viagem 4) |
| Sem piscar | Pacotes dos canais e palcos atrasados em 1,2 s de propósito | A espera mostra só a cor da mesa ou da cena |
| Suíte | `tsc`, vitest (639), build, `composer test` com `HELLO_EXIGIR_DESCARTAVEL=1` (778), Pint e Larastan | Passou |

## O que ainda destoa (não mexi)

- **(Resolvido no QA final, `docs/qa.md`.) 2005, balão do Pombal.** Ele aparece sobre os botões de resposta do Papo por alguns segundos em 1440 e 1920 px. É o comportamento do balão da bandeja daquela época e tem botão de fechar, mas cobre uma ação. Vale decidir se ele some sozinho mais cedo.
- **(Resolvido no QA final.) Mesa de 1985 em 390 px.** A pilha de papéis e o memorando são cortados pela rolagem do próprio canal. Funciona, mas a primeira tela mostra só meio memorando.
- **(Resolvido no QA final: agora "Ranking" em Space Grotesk.) `ranking.*` em mono.** O título do ranking brinca com a marca (mono, com `.*` âmbar), enquanto as outras telas da moldura usam Space Grotesk. Deixei, porque é uma decisão de marca, mas é a única tela assim.
- **Painel "Chamado" de 2005.** Depois de uma tentativa, o resultado empurra as pistas para baixo, e o painel rola bastante em 1440 px.
- **Falso positivo do axe.** O editor (CodeMirror) em 390 px aparece como "região rolável sem foco". O conteúdo é editável e recebe foco, então não mexi.
- **Fora do alcance desta passada:**
  - Safari, Firefox e aparelho de verdade;
  - leitor de tela de verdade (conferi só os nomes e as regiões pelo axe e pelos testes);
  - o som, por regra.
