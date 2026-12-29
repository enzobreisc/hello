# O Passeio dentro do escritório e a ponte para jogar (telas v2)

Seis telas em ilustração 2D chapada, no estilo de `../ESTILO.md`. A cena é a de `../1985/cena.svg`, sem o dev (quem passeia não está sentado ao XT). O Passeio é a trilha de leitura de `docs/passeio.md`: seis tarefas, uma por época, código pronto explicado bloco a bloco, sem tentativa gravada, sem ponto, fora do ranking. Cada HTML segue o contrato do ESTILO: um `<style>` (o `base.css` inteiro, mais o que é do Passeio, sempre com prefixo `pas-`) e um `<div class="hv2 ...">` raiz de tamanho fixo, sem script, SVG inline.

| Arquivo | Tamanho | Momento |
| --- | --- | --- |
| `visita-desktop.html` | 1280 x 800 | 1985, objeto 1 de 5 (o XT) da "visita da época". Cena escurecida, XT realçado, Hello apontando, balão do Hello, cartão "A visita", barra "Trilha · tarefa 1 de 6" |
| `visita-mobile.html` | 390 x 844 | O mesmo momento. Recorte da cena (0,7) que segue o XT e o Hello, trilha em seis chips de ano, cartão e dois botões fixos embaixo |
| `leitura-desktop.html` | 1280 x 800 | `asm-1`, bloco 4 de 6 (linhas 13 a 16). Código na tela do XT com o bloco realçado, balão do Hello com o título e a explicação reais, saída da execução, "Bloco anterior / Próximo bloco" |
| `leitura-mobile.html` | 390 x 844 | O mesmo bloco. A tela do XT mostra uma janela de 8 linhas; balão, saída e botões empilhados |
| `ponte-desktop.html` | 1280 x 800 | Fim do Passeio (6 de 6 lidas). Os seis PCs em quadros marcados "lido", Hello acenando e o convite "Gostou? Tente a tarefa de verdade." |
| `ponte-mobile.html` | 390 x 844 | O mesmo convite, com os quadros em 3 x 2 e botões em largura total |

Em todas as telas o selo **"Só leitura · 0 ponto · fora do ranking"** está à vista: na barra de cima no desktop, numa faixa logo abaixo dela no celular.

## O Hello (decisão de forma)

É **o próprio arquivo**: a folha de papel do `hello-simbolo.svg` (dobra no canto, o `h` no peito, as seis faixas de época na base) com dois pontos como olhos, um sorriso de um traço, braços e pernas de traço de tinta, mãos e sapatos em amarelo `#FFD84A` (a cor do Hello em `docs/historia.md`). Sem boca detalhada nem nariz, como manda o ESTILO. Ele aponta com um braço (visita e leitura) ou acena (ponte). A voz muda com a época: em 1985 o balão da visita está em CAIXA ALTA de prompt e repete a piada canônica ("256K DE MEMÓRIA. IMPRESSIONANTE, NÉ?"). Na leitura o balão é o texto real do bloco, em minúsculas, porque a legibilidade vale mais que a voz.

## Onde o texto vem

- Leitura: `titulo` e `explica` do bloco 4, o `codigo` com os números de linha, `executar.saida` e `executar.o_que_mudou`, tudo de `docs/passeio/asm-1.json`, sem editar.
- Trilha e ponte: anos e linguagens de `docs/identidade.md`. O título da 1ª tarefa ("somar os ingressos vendidos") é o de `asm-1`.
- "No Fácil": pistas grátis, guia aberto, passo a passo e pontos x0,5 vêm de `docs/dificuldade/README.md`.
- A nota da ponte vem de `docs/passeio.md`, "Regra de ranking" (ver "Divergência com o pedido", abaixo).
- Fala do Hello na visita: o bordão "impressionante, né?" e os 256K são de `docs/historia.md` §4.

## O que é inventado

- **O Hello como personagem** (corpo, rosto, mãos amarelas, sapatos). O símbolo é só um arquivo.
- **O texto do cartão "A visita"** e o título "O micro da sala". Não existe `docs/passeio/` para a visita: hoje o Passeio só tem o roteiro de código. Os cinco objetos da visita (Computador, Telefone, Matricial, Mural, Porta) são uma proposta: só o primeiro está desenhado, e "Próximo objeto: Telefone" é rótulo de interface inventado.
- **"Sair do Passeio"** no lugar de "Ir direto ao código" (que é do jogo, não do Passeio), o rótulo "Trilha · tarefa 1 de 6", "Jogar a 1ª tarefa no modo Fácil", "Voltar ao início do Passeio" e "Glossário (5)" como botão.
- **A tela do XT na leitura** (monitor maior, sobre mesa marrom) e a **moldura dos seis quadros** da ponte (parede `#2B2740`, que é o fundo do Final em `docs/identidade.md`). Os PCs dentro dos quadros são os `design/svg/pc-<ano>.svg`, sem mudança.
- As telas dos PCs nos quadros da ponte saem **sem texto** (os SVGs de origem trazem "TAREFAS 4/4 OK", contagem antiga que sugeriria que o leitor jogou, e em tamanho minúsculo). No recorte do celular da visita, a tela do XT também fica só com o cursor e as plaquinhas de nome somem, porque a 0,7 ficariam abaixo de 13 px.
- A cena de 1985 mostra a porta como **0/5** (o `cena.svg` diz 2/5): quem passeia não jogou nada.
- Encurtei "Agentes de IA" para "Agentes IA" só nos quadros do celular, e a fala do Hello no celular para "SOU O HELLO. ESTE É O XT.".

## O que precisa de fonte ("a conferir")

Tudo no cartão "A visita" de 1985:

- "a reserva de mercado, de 1984, limitava a importação": a Política Nacional de Informática é a Lei 7.232, de outubro de 1984. Conferir a data e a palavra "limitava" (era restrição à importação de computadores e à entrada de fabricantes, não uma proibição simples).
- "XT vinha do PC XT da IBM, e os compatíveis feitos aqui ficaram com o apelido": conferir que "XT" era usado assim no Brasil em 1985 e se algum compatível nacional já circulava num laboratório de micros naquele ano (o plano dos escritórios já pede "PC nacional de 1985").
- "disquete de 5¼ polegadas" e "tela verde": plausíveis, a conferir (também listados no LEIAME de `../1985/`).
- "uns 256K de memória": é a memória do Hello em 1985 na história; não é um fato de mercado.
- O monitor com as cores bege e verde do XT e o teclado da leitura são simplificados, como no restante da cena.

## Divergência com o pedido, para o dono decidir

**A nota "não vale ponto e não atrapalha" não é inteiramente verdadeira hoje.** `docs/passeio.md` ("Regra de ranking") diz que abrir o Passeio de uma tarefa a deixa `com_ajuda`: se for resolvida depois, vale 0 ponto e fica fora do ranking. Como a trilha usa a 1ª tarefa de cada época, quem aceitar o convite e jogar `asm-1` (e as outras cinco da trilha) fica **sem ponto naquelas seis**. Escrevi a ponte de acordo com a regra: o botão principal é seguido de *"FÁCIL pistas grátis, guia aberto e passo a passo. Pontos x0,5 (esta, que você já leu, não pontua)."* e a nota diz *"O que você leu não vale ponto e não trava nada: as outras 24 tarefas valem normal, o que você já fez mantém os pontos e o modo segue livre. Só as 6 que você viu prontas ficam sem ponto e fora do ranking. Sua leitura fica guardada."* Se o dono quiser a promessa mais forte ("jogar depois vale ponto"), a regra do servidor precisa mudar primeiro; a tela segue a regra, não o contrário. "Sua leitura fica guardada" supõe `passeios_vistos` e as viagens abertas pelo Passeio (também de `docs/passeio.md`); conferir o texto contra o comportamento final.

## Outras diferenças da tela atual (`Passeio.tsx`)

- **Código sem os comentários de fim de linha** na tela do XT. O `codigo` de `asm-1` tem linhas de até 96 colunas, e o EDLIN tem 80: nem em 22 px nem em 18 px cabem ao lado da explicação. Os comentários já estão nas explicações dos blocos. Hoje a página mostra a linha inteira; é decisão do dono qual dos dois vale.
- **"Executar" e a saída já aparecem no bloco 4.** Hoje o botão só surge depois do último bloco e a saída só depois do clique. Desenhei o estado "já executado" para a tela mostrar tudo; fica como proposta liberar o "Executar" desde o início.
- **Sem "Quero tentar eu mesmo" fixo.** A página atual tem esse link no topo, apontando para `/modo`. Nas telas novas a saída é a ponte, e o topo tem só "Sair do Passeio".
- **Barra de progresso**: virou a faixa "Trilha · tarefa 1 de 6" com as seis épocas (e, no celular, seis chips de ano). A página atual tem só uma barra com percentual.
- **Glossário** aparece como botão (só no desktop), sem a lista aberta.
- **Calendário "feitas N/5" e botão de som**: o som fica (mudo, riscado); o calendário sai, porque o Passeio não conta tarefa feita.

## Dúvidas de direção para o dono

1. **O Hello é arquivo com rosto, bichinho ou robô?** Fiz o arquivo (é o nome do jogo e do símbolo). Um bichinho (por exemplo um gato-disquete) seria mais "mascote", mas se afasta da identidade; um robô combinaria com 2026, mas destoa de 1985.
2. **Mãos e sapatos amarelos**: dão identidade ao Hello (cor dele na história), mas é mais uma cor na paleta de cada época. Manter?
3. **Escurecer a cena** (72 % de tinta) para realçar o objeto da visita: a cena rica de 1985 some um pouco. Prefere menos escuro, ou só um contorno?
4. **O cartão "A visita" cobre a porta e o Aristides** no desktop. Aceitar, ou mover o cartão para a esquerda quando o objeto estiver à direita?
5. **Quantos objetos tem a visita?** Propus cinco por época e só escrevi o primeiro. Quem escreve os outros, e cada um precisa de fonte?
6. **A voz do Hello em CAIXA ALTA em 1985** só na saudação, e nunca nas explicações. Está certo?
7. **O botão principal da ponte** leva a `/modo` com o Fácil já escolhido, ou direto para a tarefa? A tela só diz o que o jogador vê.
8. **Fontes**: como nas outras telas, as fontes entram pelo nome (Space Grotesk, IBM Plex Mono, VT323). Sem elas instaladas, o navegador cai em `system-ui` e `monospace`, e o código na tela do XT (largura fixada por `textLength`) se estreita. Conferi com as fontes de `public/fontes/`.
