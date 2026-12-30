# Telas extras A (v2): introdução, modo, sentar ao PC, conquistas

Oito telas HTML, no contrato do `../ESTILO.md`: um `<style>` (com o `base.css` inteiro) e um `<div class="hv2 ...">` de tamanho fixo, SVG inline, sem script, sem imagem externa, classes novas com prefixo `x-`. Fontes só por nome (Space Grotesk, IBM Plex Mono, VT323). Conferidas no Chrome no tamanho de cada arquivo.

| Arquivo | Tamanho | O que mostra |
| --- | --- | --- |
| `introducao-desktop.html` | 1280 x 800 | Logo `hello.*` grande, "cinco tarefas, seis épocas", o dev e o PC de 1985 metade prontos e metade em esboço (tracejado âmbar, com lápis), os seis arquivos `hello.asm` a `hello.md` na ordem e na cor da época, trilha 1985 → 2026, botão "Continuar" |
| `introducao-mobile.html` | 390 x 844 | O mesmo, com os seis arquivos em lista de 54 px e o botão fixo embaixo |
| `modo-desktop.html` | 1280 x 800 | "Você já programou?" com três cartões ilustrados (Nunca → Passeio, Um pouco → Fácil, Sim → Normal), passos "1 Introdução · 2 Seu ritmo · 3 Abertura" |
| `modo-mobile.html` | 390 x 844 | Os três cartões empilhados, ilustração à esquerda |
| `sentar-ao-pc-desktop.html` | 1280 x 800 | O XT de 1985 em primeiro plano, editor da `asm-1` na tela do monitor, parede do laboratório atrás (janela, azulejo, calendário), botão "Levantar da mesa" (Esc) |
| `sentar-ao-pc-mobile.html` | 390 x 844 | O mesmo em retrato, com "Executar" e "Levantar da mesa" numa barra de 48 px |
| `conquistas-desktop.html` | 1280 x 800 | Cinco lembranças (três ganhas, duas em silhueta) e 12 selos (6 ganhos), contadores `6 de 23 selos` e `3 de 5 lembranças`, sem ponto nem ranking |
| `conquistas-mobile.html` | 390 x 844 | Lembranças em grade de 3, nove selos em grade de 3 |

## De onde veio cada coisa

- **Marca, dev e PC**: `hello-simbolo.svg`, `dev-1985.svg` e `pc-1985.svg` embutidos (o monitor grande da tela "sentar" é redesenhado com as mesmas formas e cores, porque o `pc-1985.svg` não tem o tamanho de uma tela cheia).
- **Código da tela "sentar"**: o `code` da `asm-1` de `docs/tarefas.v2.json`, linha por linha, com a linha de `hl` (a 11, `SOMA: ADD AX, [SI]`) em vídeo reverso. A etapa e o objetivo vêm da etapa 1 do mesmo arquivo. No mobile o recuo à esquerda dos números é cortado em 5 espaços para caber.
- **Textos do modo**: de `resources/js/paginas/Modo.tsx`, sem mudar uma palavra (só as notas "Fora do ranking", "Pistas grátis" e "Pistas custam pontos" são novas).
- **Conquistas e lembranças**: nomes e condições de `docs/v2/escritorios/*.md` e `docs/v2/ideias.md` §2.1.

## O que é inventado

- A **cena do esboço** (dev e PC "se desenhando" com lápis). Não existe no jogo atual.
- Os **seis cartões-arquivo**: forma de folha com canto dobrado, monitor de bolso da época e numeração `1/6`. As cores seguem `identidade.md`; a extensão (`.php`, `.sql`) fica em branco nos cartões roxo e azul porque o tom da barra do símbolo não passa AA ali.
- As **ilustrações dos três modos** (código com balão e olho; código com lacuna `TODO` e lâmpada; código com erro, etiqueta de preço e besouro).
- Os **ícones dos selos** e das lembranças. Os selos e lembranças em si são do material de escritórios, o desenho é novo.
- A **contagem**: `6 de 23 selos` soma as conquistas citadas nos seis arquivos de escritório (3 + 4 + 3 + 5 + 4 + 4). Muda se a lista mudar. `3 de 5 lembranças` supõe quem acabou 2000.
- As **descrições curtas** dos selos ("Ouvir o balde dez vezes" etc.) são paráfrases das condições dos escritórios. "Madrugada" (pizza fria) e "Boletim em dia" (rádio de pilha) só têm o objeto ligado, sem regra escrita.
- O texto "São só enfeite: ninguém ganha vantagem com eles." e o rótulo "Ainda por descobrir".
- Na tela "sentar", o **painel da direita** (tarefa, etapa, resultado, teclas `F5`, `F1`, `Esc`) e o rótulo "MICRO XT · 256K" no queixo do monitor. O "DISQUETES" e o caderno na mesa são enfeite.

## O que precisa de fonte ("a conferir")

- Calendário de **janeiro de 1985** com o Rock in Rio circulado e a janela com grade: vêm de `1985.md`, que já marca como a conferir.
- **Teclas de função** do editor de 1985 (`F5` executa): o EDLIN de verdade não tinha editor com painel. Aqui é licença de jogo, como a tela do "Passo a passo".
- Forma do **disquete 5¼** e do **cartão perfurado**: desenhados de memória, sem referência.

## Decisões para o dono

1. **Onde fica a conquista no jogo?** Menu do início, parede do Final ou os dois? A tela está desenhada como página própria, com "Voltar".
2. **Lembranças em silhueta mostram o nome?** Aqui mostram só "Lembrança de 2005" e a silhueta; o selo em silhueta mostra o nome e "Ainda por descobrir". Dá para esconder o nome dos selos também.
3. **Selo sem condição escrita** (Zero, não -1, PR pequeno, Fechou às 17:57...): quando ganho, o que a linha de baixo diz? Preciso do texto de cada um.
4. **O esboço da introdução** tem a divisão no meio do monitor. Ela pode virar animação (o lápis desenhando a outra metade) se a introdução puder ter movimento. Em estático, fica como está.
5. **Modo sem cartão pré-escolhido.** Nenhum dos três vem marcado, como na tela atual. Se o dono quiser sugerir um (por exemplo "Um pouco"), é só um contorno âmbar.
6. **Botão "Levantar da mesa"** está na barra de cima (âmbar) no desktop e embaixo no mobile. Se o `Esc` for ligado a isso, o atalho aparece só no desktop.

## Implementação de introdução e modo (React) e o que divergiu do desenho

`resources/js/paginas/Introducao.tsx` e `Modo.tsx` passam a seguir `introducao-*.html` e `modo-*.html`, sem flag. A lógica, as rotas, os textos de acessibilidade e os testes da v1 ficaram. Divergências:

- **Modo mantém o cabeçalho do jogo** (`Layout`, com a marca e o menu de conta) em vez da barra própria do desenho. Por isso a marca não se repete: só os passos "1 · Introdução, 2 · Seu ritmo, 3 · Abertura" aparecem (`<ol>` com `aria-current="step"`; no celular viram as três barrinhas, e o texto fica para o leitor de tela). Os testes da v1 exigem o topo com a navegação da conta.
- **"← Voltar" só aparece na primeira vez** (leva a `/introducao`). Quem volta pela fase para trocar de modo não deve ver um botão que o manda à introdução.
- **O cartão inteiro é o botão.** "Escolher" é só o desenho do que o clique faz (`aria-hidden`), para não haver botão dentro de botão. O nome do botão é o título da resposta e a descrição vem por `aria-describedby`, como na v1.
- **"Prefiro escolher o modo eu mesmo" fica** no rodapé (não está no desenho). A tela que ele abre, com as três colunas e o multiplicador, também não foi desenhada: foi reestilizada no mesmo tom (cartões de papel, contorno de tinta, escolhido com aro âmbar, "(•) escolhido" em texto) e mantém o "a seguir: hello.ext · ano".
- **Os seis arquivos da introdução são HTML + SVG pequeno**, não um SVG por arquivo: a folha com canto dobrado (desktop, a partir de 1240 px) e a linha de 54 px (abaixo disso) são o mesmo elemento com CSS diferente. Entre 600 e 1239 px (não desenhado) a página fica numa coluna: logo, frase, texto, cena, linhas, botão.
- **O texto "Um jogo sobre a vida de dev…" some abaixo de 600 px**, como no desenho do celular.
- **O lápis fica parado** (decisão 4 do dono: só vira animação se ele pedir). Todo movimento do Modo (cartão sobe 3 px ao passar o mouse, botão afunda ao apertar) só existe sem `prefers-reduced-motion: reduce`.
- Contraste conferido nos pares de cada cartão; a faixa da extensão segue o que está em "De onde veio cada coisa".
