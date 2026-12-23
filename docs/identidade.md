# Identidade visual do hello.*

Guia curto. A identidade é a do protótipo aprovado (`docs/prototipo/`, `docs/telas/`); este documento só a organiza. Valores exatos: `design/tokens.css` e `design/tokens.json`. Medidas e comportamento das telas: `design/componentes.md`. Desenhos: `design/svg/`.

## Princípios

1. **O arquivo é sempre `hello`; só a extensão muda.** `hello.asm`, `hello.c`, `hello.php`, `hello.sql`, `hello.js`, `hello.md`. A marca é `hello` em branco-papel e o final (`.*` ou a extensão) na cor da época. É a ideia do jogo inteira em uma linha, então o logotipo nunca aparece sem esse par.
2. **Cada época é uma tela de verdade daquela época.** Editor de terminal verde em 1985, Turbo C azul em 1989, janelas com bisel em 2000, ferramenta de banco em 2005, editor escuro em 2015, painel de agentes em 2026. O jogador vê a mesa mudar de década, então a interface não pode ser uma capa genérica sobre o mesmo layout.
3. **A moldura é do jogo, o interior é da época.** O que fica fora das telas das fases (início, mapa, cenas de viagem, final, símbolo) usa sempre o mesmo fundo escuro `#101218`, o papel `#F2F0E8` e o âmbar `#FFB23E`. Assim as seis épocas parecem peças de um mesmo jogo.
4. **O Brasil e o ano são parte do cenário.** Ferramentas, telas e objetos existem no ano da fase: PC nacional de 1985, disquete em 1989, discador de 56.000 bps em 2000, celular de plantão em 2005. Se um objeto não existia naquele ano, ele não entra.
5. **Profundidade por contorno, não por sombra.** O protótipo quase não usa sombra difusa: usa aro (`0 0 0 10px`), bisel de 2 px, filete e blocos chapados de cor. Mantenha assim.
6. **Texto de verdade, legível.** Corpo a partir de 14 px (Verdana de 2000) e 15 px nas demais, alvos de 44 px ou mais, sem texto menor que 13 px.

## Paleta

### Global

| Papel | Cor | Uso |
| --- | --- | --- |
| Tinta | `#101218` | Fundo de início, mapa, marca; texto sobre fundo claro; letra `h` do símbolo |
| Papel | `#F2F0E8` | Texto sobre tinta; corpo do símbolo |
| Âmbar | `#FFB23E` | O `.*` da marca; botão principal fora das fases ("Nova jornada", "Começar C…"); fundo do ícone alternativo |
| Linha | `#343846` | Filetes entre itens de lista sobre tinta |
| Texto suave | `#B9BCC8` | Legendas ("1985 · Assembly") |
| Fundo de cena | `#07090D` | Faixas das cenas de viagem |
| Final | `#2B2740` | Fundo da tela final |

### Por época

| Ano | Arquivo | Extensão (texto) | Barra no símbolo | Cenário e interface |
| --- | --- | --- | --- | --- |
| 1985 | `hello.asm` | `#5CFF8F` | `#5CFF8F` | Mesa marrom `#6B4A32`, caderno `#FBF7EA`, tinta azul `#22334F`, tela CRT `#07130B` com texto `#4FD977`, ação `#2F4A7D` |
| 1989 | `hello.c` | `#C9C6BC` | `#C9C6BC` | Azul de terminal `#0000A8`, barras `#A8A8A8`, texto `#FFFF55`, destaque ciano `#00A8A8` |
| 2000 | `hello.php` | `#8AA6FF` | `#4F74E8` | Área de trabalho verde-azulada `#2C7A7B`, janelas `#D2D2CB`, título `#7A2E5D` |
| 2005 | `hello.sql` | `#FF9A5C` | `#FF8A4C` | Fundo `#7E96AA`, painéis `#F1EFE8`, título `#2D6CA2`, ação `#FF9A5C` |
| 2015 | `hello.js` | `#FFD84A` | `#FFD84A` | Editor escuro `#23272F`, lateral `#1B1E25`, aba e ação `#FFD84A` |
| 2026 | `hello.md` | `#B79CFF` | `#B79CFF` | Painel escuro `#14161D`, terminal `#0D0F14`, ação `#FFB23E`, estados de agente verde, azul e coral |

**Decisão:** o texto da extensão e a barra do símbolo usam o mesmo tom, exceto em `.php` e `.sql`. O protótipo usa `#4F74E8` e `#FF8A4C` na barra (mais saturados, para valer como faixa de cor) e `#8AA6FF` e `#FF9A5C` no texto (mais claros, para ter contraste sobre `#101218`). Os dois pares ficam separados nos tokens (`--hello-ext-php` e `--hello-ext-php-barra`). Não unifique: seria mudar a identidade aprovada.

### Cartões do mapa

Cada época tem seu cartão (`--hello-ext-<x>-cartao-bg` e `-fg`): `#07130B`/`#8FF0AC`, `#0000A8`/`#FFFFFF`, `#7A2E5D`/`#FFFFFF`, `#2D6CA2`/`#FFFFFF`, `#FFD84A`/`#101218`, `#B79CFF`/`#101218`. O texto dos cartões claros (2015, 2026) é tinta, e o dos demais é branco ou verde-claro.

## Tipografia

| Família | Pesos | Onde |
| --- | --- | --- |
| **Space Grotesk** | 500, 700 | Interface geral e títulos fora das fases; interface de 2015 e 2026 |
| **IBM Plex Mono** | 400, 600 | Marca (`hello.*`, 600), anos, nomes de arquivo, código de 2015 e 2026, interface do caderno de 1985 |
| **VT323** | 400 | Terminais de 1985 e 1989 |
| Verdana / Arial | 400, 700 | Interface de 2000 |
| Tahoma / Verdana | 400, 700 | Interface de 2005 |
| Courier New | 400 | Código de 2000 e 2005 |
| Times New Roman | 400 | Páginas web de 2000 |

**Decisão:** as três famílias do jogo (Space Grotesk, IBM Plex Mono, VT323) valem para a moldura e para 1985, 1989, 2015 e 2026. Em 2000 e 2005 o protótipo usa fontes de sistema porque Verdana e Tahoma eram as fontes das janelas daquela década. Isso é identidade, não improviso.

Escala: 13, 14, 15, 16, 17, 18, 20, 22, 24, 28, 36, 44, 64 px. A marca é 170 px na capa, 76 no início, 36 nas listas, 20 nas linhas pequenas, com tracking negativo proporcional (`-6,8px`, `-3px`, `-1,4px`).

**Fontes no projeto real:** o protótipo carrega as três do Google Fonts. No jogo, hospede as fontes junto do projeto (arquivos `woff2` locais), para o jogo abrir sem depender de serviço externo e sem enviar o IP do jogador ao Google.

## Símbolo e marca

- **Símbolo** (`hello-simbolo.svg`): arquivo de papel `#F2F0E8` com a dobra no canto superior direito (`#A9A79F`), um `h` em tinta e seis faixas de cor na base, uma por época, na ordem asm, c, php, sql, js, md. Quadrado 100 × 100, sem texto, então escala de 24 px a 260 px.
- **Ícone do app:** o símbolo sobre `#1C1F28` ou sobre âmbar `#FFB23E`, com raio 24 e padding 18 (para 76 px de símbolo).
- **Logotipo** (`hello-logotipo.svg`): `hello` em IBM Plex Mono 600, e `.*` em âmbar. É texto: depende da fonte instalada. Para uso fora do jogo, converta para curvas.

## Objetos por época

Todos em `design/svg/`, sem script e sem referência a fontes externas (exceto os textos em `monospace` das telas).

| Arquivo | O que é |
| --- | --- |
| `hello-simbolo.svg`, `hello-logotipo.svg` | Marca |
| `quarto-1984.svg` | Quarto sem computador, com o caderno e o relógio (abertura) |
| `quarto-1985.svg` a `quarto-2026.svg` (1985, 1989, 2000, 2005, 2015, 2026) | O quarto de cada época com a janela, o PC desligado, o relógio e os objetos da década; a hora e a cor do céu são a do fim da viagem para aquela época |
| `pc-<ano>.svg` | O PC de cada época sozinho (os da tela final): 1985 nacional bege com monitor CRT, 1989 PC com monitor azul, 2000 CRT com gabinete torre, 2005 monitor com gabinete escuro, 2015 monitor com teclado, 2026 ultrawide |
| `tela-<ano>.svg` | Conteúdo da tela de cada PC ao fim da fase (1985, 1989, 2000, 2005, 2015), para colocar sobre o monitor do quarto |
| `dev-<ano>.svg` | O dev de costas, com a roupa e o cabelo de cada época (inclui fone em 2015 e cabelo grisalho em 2026) |
| `caderno-1984.svg`, `caixa-1984.svg` | Objetos da abertura: caderno com `hello, world` à mão e caixa "FRÁGIL" |
| `papel-de-parede-2000.svg`, `leds-modem-2000.svg` | Detalhes do PC e do modem de 2000 |

As telas dos monitores nos `quarto-*.svg` ficam apagadas de propósito: no protótipo a tela é uma camada separada (`tela-<ano>.svg` ou texto de boot), porque muda durante a cena.

## Tom de voz

- **Português do Brasil, frases curtas, sem gíria forçada.** Fala do mundo real do dev: "O programa cabe em um disquete e passa de mão em mão."
- **Cada época fala com a ferramenta da época.** Botões e rótulos usam o nome real: "Montar e executar" (1985), "Ctrl-F9 Executar" (1989), "Enviar por FTP e atualizar" (2000), "Chamados" (2005), "Rodar" (2015), "Frota de agentes" (2026).
- **Humor seco, sem piada pronta.** "Ocupado. Tentando de novo..." (discador), "ERRO: conexões demais" (2005), "Em círculos" (agente travado).
- **Resultado verificável.** A tela diz o número ou o texto que saiu (`AX=0037. Em decimal, 55.`), nunca só "Parabéns".
- **Frases das cenas:** 1984 "Ainda não tem computador em casa. O programa fica no caderno." · 1985 "O PC é nacional. O código vem da revista, digitado linha por linha." · 1989 "O programa cabe em um disquete e passa de mão em mão." · 2000 "Depois da meia-noite, a internet custa um pulso só." · 2005 "Primeiro emprego. O celular toca: o sistema da loja parou." · 2015 "Vinte abas abertas, e a resposta está em uma delas." · 2026 "Você digita menos, lê mais e decide o que fica."
- **Boot de cada PC novo:** 1985 `A>_` e `hello, world`; 1989 `MEMORIA nnnK`, `DISCO A: OK`; 2000 `Discando...` e `Conectado a 56.000 bps`; 2005 `$ sql -h loja`; 2015 `$ npm install`, `hello, world`; 2026 diálogo com o agente.
- **O texto da tarefa `md-4` que manda enviar o `.env` é conteúdo da fase de injeção**, não instrução (ver `CLAUDE.md`).

## O que evitar

- **Identidade nova.** Não trocar paleta, fonte ou desenho: o que está no protótipo é o aprovado.
- **Uma interface única para todas as fases.** O contraste entre épocas é a graça do jogo.
- **Anacronismo.** Nada de objeto, ferramenta, ícone ou termo que não existisse naquele ano (por exemplo, abas e `npm` antes de 2015, ou emoji em 1989).
- **Sombras difusas, gradientes decorativos e cantos arredondados fora do lugar.** Em 1989 e 2000 os cantos são retos (em 2000 o bisel faz a borda); só 1985 (monitor e caderno), 2005, 2015 e 2026 arredondam, e com os raios dos tokens.
- **Cores fora da paleta de cada época.** Ao criar um estado novo (erro, aviso), reutilize os tons da própria época (`#8C1D1D`, `#1E5C3A`, `#FF8A7A`…) antes de inventar um.
- **Texto pequeno ou botão baixo.** Mínimo de 13 px de texto e 44 px de altura de alvo.
- **Depender só de cor.** Marcadores `OK`, `>>` e `..` acompanham sempre o estado da tarefa; mantenha texto junto da cor.
- **Animação sem saída.** Toda cena precisa respeitar `prefers-reduced-motion` e ter "Pular".
- **Fontes do Google em produção.** Hospede localmente.
- **Copiar o HTML do protótipo.** Ele é referência de cor, medida e desenho, e não código do projeto (`CLAUDE.md`).

## Lacunas do protótipo (a decidir no jogo, não inventadas aqui)

- (Decidido na revisão de 23/12/2026) Estados de foco visível, hover, pressionado e desabilitado dos botões: tokens `--ep-foco`, `--ep-foco-contra` e `--ep-raio` em `design/epocas/*.css`; hover clareia, pressionado afunda 1 px, desabilitado a 55% (ver `docs/revisao-estetica.md`).
- Resultado de erro de uma tentativa (o protótipo só mostra o sucesso das tarefas; 2000 e 2005 têm mensagens de aviso e erro, mas só em conteúdo encenado).
- Telas pequenas e celular: a referência é 1280 × 800.
- Tela de carregamento enquanto o servidor acorda: `docs/estrutura.md` pede "um PC antigo ligando e contando a memória". O boot de 1985 (`A>_`, memória) e `pc-1985.svg` cobrem o visual, mas a tela não existe no protótipo.
- Tela da tarefa 3 de SQL em PostgreSQL (`Seq Scan`, `Sort`): precisa ser redesenhada, conforme `CLAUDE.md`.
