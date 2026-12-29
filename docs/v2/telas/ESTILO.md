# v2: guia de estilo das telas (indie, chapado, nada realista)

As telas da v2 são **ilustração 2D chapada**, como um jogo indie: formas grandes, cores sólidas, contorno e bloco em vez de sombra, personagens simples. **Não é realista.** A referência viva é o que já existe em `design/svg/` (`quarto-<ano>.svg`, `dev-<ano>.svg`, `pc-<ano>.svg`, `tela-<ano>.svg`) e `docs/telas-v2/fase1-mesa-1440.png`. Leia `docs/identidade.md` e `design/tokens.css` antes de desenhar. Se o desenho parecer foto, render 3D, clip-art ou "vetor de banco de imagem", está errado.

## Regras de desenho

1. **Só formas simples**: `rect` (com `rx`), `circle`, `ellipse`, `path` de poucas curvas. Sem gradiente, sem blur, sem filtro, sem sombra difusa, sem textura realista. Profundidade com **uma faixa mais escura** na borda inferior/lateral (como o `#5E3B20` sob o tampo da mesa em `quarto-1985.svg`) ou com contorno de 3 a 4 px em tinta `#101218`.
2. **Paleta da época** em `docs/identidade.md` (cenário e interface de cada ano). Cada cena usa **6 a 9 cores** no total, mais tinta e papel. Cor de destaque (o que o jogador pode tocar) = âmbar `#FFB23E`.
3. **Personagens** (siga `dev-<ano>.svg`): torso em `path` arredondado com listras/estampa simples, cabeça `ellipse`, orelhas `circle`, cabelo `path` chapado. O **dev** aparece **de costas**, como nos SVGs. **Colegas e clientes (NPCs)** aparecem **de frente**, com a mesma construção, **dois pontos como olhos** (`r=4`, tinta), sobrancelha de um traço se precisar de expressão, **sem boca detalhada, sem nariz**. Roupa e cabelo fiéis a `docs/historia.md` e `docs/dialogos/`. Cada NPC tem uma **plaquinha de nome** (pílula papel + tinta, mono 13 px).
4. **Cena** parte do `quarto-<ano>.svg` da época (parede em cima, piso embaixo, 1280 x 800) e vira um **escritório**: mais largo, com mais objetos, mas ainda a mesma vista frontal de "corte de sala" (como uma casa de bonecas). O dev anda numa **faixa de piso** (cerca de y 600 a 780). Objetos grandes e legíveis a 390 px de largura.
5. **Objetos de época só se existiam** (Brasil, aquele ano). Marca real, logotipo real ou interface copiada de produto real: **não**. Nomes inventados ("Carteiro", "Psiu", "Micro Listagem").
6. **Texto na imagem**: só o que ajuda (letreiro, etiqueta, capa de revista). Mínimo de 13 px no tamanho final. Texto de interface e de conversa em português do Brasil, **tirado de `docs/mensagens/<tarefa>.json`**, não inventado.

## Interface (a moldura é do jogo)

Fora da cena, a interface é a do jogo: tinta `#101218`, papel `#F2F0E8`, âmbar `#FFB23E`, linha `#343846`, texto suave `#B9BCC8`. Fontes: **Space Grotesk** (interface), **IBM Plex Mono** (rótulos, anos, nomes de arquivo), **VT323** (terminais de 1985 e 1989). Alvos de toque de 44 px ou mais. Contraste AA. Nunca só cor: sempre rótulo.

O CSS compartilhado está em `base.css` (HUD, pílula de objeto, painel "Aqui perto", caixa de conversa, botão). **Copie-o inteiro para dentro do `<style>` de cada tela**, mude só as variáveis `--era-*`, e não invente outro estilo de botão ou painel. As seis épocas precisam parecer o mesmo jogo.

Elementos fixos de toda tela de escritório:

- **Barra de cima (HUD)**: pílula da época (`1985 · Assembly`, cor da época), nome do arquivo (`hello.asm`, mono), calendário `feitas 2/5` (cinco quadradinhos), botão de som (mudo por padrão, ícone riscado) e o botão **"Ir direto ao código"** (âmbar). Sempre visíveis.
- **Objetos tocáveis**: contorno âmbar tracejado de 3 px + **pílula de rótulo** (`Telefone`, `Bandeja`...) com a tecla de atalho (`1`, `2`...). Mostre 2 ou 3 realçados por tela, não todos.
- **Painel "Aqui perto"**: lista dos objetos do ponto onde o dev está, com ícone-forma (desenhado, não emoji), nome, e um selo "novo" onde há mensagem. É o plano B e o caminho do leitor de tela.
- **Porta**: no canto da cena. Trancada com cadeado de papel e contador `2/5`; aberta e acesa com 5/5.

## O que cada época entrega (arquivos em `docs/v2/telas/<ano>/`)

Cada arquivo é **HTML autossuficiente**, em dois blocos: um `<style>` e **um único `<div>` raiz** com tamanho fixo (`width` e `height` em px, `position:relative`, `overflow:hidden`). **Sem `<script>`, sem `<html>`/`<head>`/`<body>`, sem link externo, sem imagem externa**: a cena é `<svg>` inline. Prefixe todas as classes com `e<ano>-` para não colidir. Estático (sem animação).

| Arquivo | Tamanho | O que mostra |
| --- | --- | --- |
| `desktop-explorar.html` | 1280 x 800 | A cena inteira, o dev num ponto, 2 a 3 objetos realçados, HUD, painel "Aqui perto", a tarefa em curso (nome e etapa). Calendário com 2 de 5 |
| `desktop-conversa.html` | 1280 x 800 | A cena escurecida atrás; um canal aberto (telefone, memorando, fax, BBS, mensageiro, chat ou alerta, conforme a época) com 3 a 5 mensagens reais da tarefa e o botão "Ir para a tarefa" |
| `desktop-porta.html` | 1280 x 800 | Estado 5/5: porta destravada e acesa, a lembrança da época em cima da mesa, o diálogo de fechamento e o botão "Atravessar a porta → <próxima época>" (em 2026, "Ver as lembranças") |
| `mobile-explorar.html` | 390 x 844 | Recorte da cena que segue o dev (cerca de 390 x 440), HUD compacto, "Aqui perto" como lista fixa embaixo com alvos de 44 px |
| `mobile-conversa.html` | 390 x 844 | O canal aberto em tela cheia, no jeito do canal da época |

Além dos arquivos, crie `<ano>/cena.svg` (a cena completa em 1280 x 800 sem interface, com cada objeto tocável num `<g id="obj-...">`), que os cinco HTML reaproveitam, e `<ano>/LEIAME.md` com: lista dos objetos e do que cada um abre, falas dos NPCs, o que é inventado e o que **precisa de fonte** ("a conferir").

## Como conferir o resultado

Abra cada HTML no navegador (por exemplo com `orca` e o navegador embutido, ou `open`) no tamanho do arquivo. Olhe de verdade: texto cortado, sobreposição, contraste, objeto ilegível, personagem estranho, cara de foto. Compare com `quarto-<ano>.svg` e com a vizinha (`../<ano vizinho>/`) se já existir. Corrija antes de entregar. Rode os arquivos pelo `tidy`/validação XML se quiser, mas o que vale é o olho.

Não altere nada fora de `docs/v2/telas/`. Sem push. Commits locais pequenos.
