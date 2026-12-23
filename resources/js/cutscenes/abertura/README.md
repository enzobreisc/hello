# Palcos da abertura e das viagens 1 e 2

Cada palco implementa `PalcoProps` (`../palco.ts`) e cobre os quatro momentos: `saida`, `ida`, `chegada` e `cartoes`.

| Palco | Arquivo | Saída | Ida | Chegada |
| --- | --- | --- | --- | --- |
| Abertura (1984 → 1985) | `abertura/PalcoAbertura.tsx` | Loja de componentes, vitrine com o XT, Seu Tadeu, a Profa. Dalva entra pela porta | 10 s reais (30 s na linha do tempo, ritmo ×3): o caderno escrito à mão, três semanas de céu e relógio, a caixa FRÁGIL, o boot até 256K e o túnel de fósforo verde | Laboratório de 1985, manhã, XT com plástico-bolha, rádio, Naldo e Dalva |
| Viagem 1 (1985 → 1989) | `viagem1/PalcoViagem1.tsx` | Laboratório com chuva, o relatório do festival (`asm-5`), a folha "existe" / "versão 2, anotada", a luz apagando | 11 s reais (32 s na linha do tempo, ritmo ×3): o CRT desliga, os anos passam (a etiqueta da revista troca de moeda: Cr$, Cz$, NCz$; sem valores, que ainda não têm fonte), o XT sai, o PC de 1989 entra, o disquete de 5¼, o boot até 640K e o túnel de janelas azuis | Laboratório de 6 de novembro de 1989, fim de tarde, ventilador de teto, quadro com `realloc`, disquetes, Vânia e Seu Orestes, a página do livro de 1978 |
| Viagem 2 (1989 → 2000) | `viagem2/PalcoViagem2.tsx` | Laboratório na véspera do recesso, a apuração refeita (`c-5`), o disquete "hello.c, NÃO FORMATAR" na mesa | 11 s reais (34 s na linha do tempo, ritmo ×3): disquete de 5¼ → 3½ → CD com a memória do Hello subindo, meia-noite (um pulso só), discando, ocupado, de novo, a negociação, "Conectado a 56.000 bps" e o túnel de janelas com bisel | Agência de 14 de agosto de 2000: lâmpada balançando, modem com LEDs, pôster da CBBS, pizza, servidor, Kelly e Rubão |

## Como o palco reage ao diálogo

`../comum/reacao.ts` transforma o `EventoDePalco` em estado visual, uma vez por nó:

- **emoção** muda a luz da sala (`quente`, `fria`, `tensa` pulsando, `escura`, `suave`);
- **falante** puxa a câmera um pouco na direção dele; personagens em cena "falam" (balanço curto); quando quem fala é o Hello, a tela brilha e reage à emoção sem repetir a fala (`../comum/hello.ts`: `!!`, `???` tremendo, o cursor que encolhe, a memória);
- **zoom** e **camera**: o texto livre do `valor` ("na margem do caderno", "no rosto dela", "enquadra os dois lado a lado") é casado por palavra-chave com os alvos de cada palco (`MapaDoPalco`);
- **tremer**: tremor do quadro (Web Animations API); **piscar**: flash curto; **interjeicao**: texto grande que salta; **tela**: fusão de dia e noite; **objeto**: o objeto em destaque (folha do caderno, página do livro, disquete, pôster); **som**: efeito sintetizado, se o som estiver ligado;
- marcos do roteiro (`ordem.ts`, gerado de `docs/dialogos/*.json`): o PC liga em `c12`, a Dalva entra em `s09`, a luz apaga em `s14`, a missão aparece no quadro em `c22` e assim por diante.

## Ida

- `../comum/useIda.ts`: relógio por `requestAnimationFrame`, com `dt` limitado (aba escondida não pula a cena). Chama `onIdaFim` uma única vez: no fim, no botão "Pular" ou com Esc.
- Faixas de 48 e 112 px em `#07090D` com ano, `hello.ext`, frase de época e "Pular" (`../comum/Faixas.tsx`, `design/componentes.md` §8–9).
- **Movimento reduzido**: a ida mostra direto o quadro final, parado, com "Continuar" (que chama `onIdaFim`). Nas outras cenas, a câmera fica parada, as micro-animações param e o resto vira fade.

## Som

Opcional e desligado por padrão, e igual em todas as cenas do jogo (abertura, viagens, pontes e final). Há um único botão, na barra do diálogo (`dialogos/Dialogo.tsx`, `comum/BotaoSom.tsx`), e um único interruptor em `../comum/som.ts`, com um só `AudioContext`. A escolha fica em `localStorage` (`hello.som`); se estava ligado, o botão já volta ligado e o áudio começa no primeiro clique ou tecla da visita. Os timbres são sintetizados em `../comum/somAbertura.ts` (bipe, teclas, sininho, DTMF, modem, chuva e ventoinha em laço) e `../comum/somFinal.ts`. Não há arquivo de áudio.

## Quem desenha os efeitos

`tremer`, `piscar`, `zoom` e `interjeicao` têm um dono só: o palco que declara `cobre` (`../palco.ts`). Os palcos desta pasta usam `COBERTURA_DO_QUADRO`, que devolve os efeitos ao motor nos cartões, onde o fundo calmo não tem quadro.

## Espera do servidor

`EsperaPorDemora` (usada em `paginas/Inicio.tsx` e `paginas/Abertura.tsx`) mostra o `EsperaDoServidor` quando uma visita do Inertia ou o ping em `/saude` passa de 1,2 s, em laço, até a resposta chegar.

## Registro

- `abertura/index.ts`: `palcoDaAbertura` e `EsperaDoServidor` (o XT contando a memória em laço, para quando o servidor do Render acorda).
- `viagem1/index.ts` e `viagem2/index.ts`: `palcoDaViagem1/2` (o `Palco` completo, para o motor de diálogo) e `cenaDaViagem1/2`, o adaptador do contrato antigo `CenaProps` usado em `../cenas.ts` (mostra só a ida e chama `onFim`).

## Bancada de dev

Com `npm run dev` rodando, abra `http://localhost:5173/resources/js/cutscenes/abertura/dev/index.html` (troque a porta se o Vite usar outra). Ela percorre os nós reais de `docs/dialogos/*.json` e permite disparar efeitos, trocar falante e emoção, ligar o movimento reduzido e, na ida, mudar a velocidade, começar em um segundo qualquer e congelar. Parâmetros de URL: `palco`, `cena`, `no` (índice ou id), `t`, `congelar=1`, `reduzir=1`, `so=1` (só o palco, para capturas). A bancada não entra no build do jogo.

Capturas de cada momento: `docs/cenas/<palco>/`.

## Fonte

A VT323 (SIL OFL 1.1) dos terminais de 1985 e 1989 vem de `tema/fontes.css`, hospedada em `public/fontes` com a licença em `public/fontes/OFL.txt`. Não há cópia da fonte dentro dos palcos.
