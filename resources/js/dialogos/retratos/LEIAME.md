# Retratos dos personagens

Retratos da caixa de fala dos diálogos de viagem (`docs/dialogos/*.json`), em SVG desenhado por código. O estilo é de cartum expressivo: cabeça grande, contorno escuro, cor chapada, sem sombra difusa nem gradiente (`docs/identidade.md`). O retrato é montado na hora a partir de três entradas:

- **aparência** (`personagens.ts`): pele, cabelo, formato do rosto, nariz, roupa, acessórios e pelos. Não muda entre arquivos.
- **pose** (`emocoes.ts`): uma das 23 emoções, com olhos, sobrancelhas, boca, cabeça, gesto, extras ("?", gota, zzz…) e movimento.
- **cor** (prop `cor`, vinda do roteiro): pinta a roupa, o fundo e a borda. A cor muda por arquivo (o Leo é lilás em 2015 e ciano em 2026), e o desenho continua o mesmo.

```tsx
import Retrato from './retratos/Retrato'; // a partir de resources/js/dialogos

<Retrato personagemId="vania" nome="Vânia" cor="#A8D8B9" emocao="debochado" falando tamanho={128} />
```

As props são as de `RetratoProps` e não mudaram. O SVG tem `role="img"` e `aria-label` com nome e emoção ("Vânia, debochado, falando").

## Hello

O Hello é o PC de cada época (gabinetes de `design/svg/pc-<ano>.svg`), e a tela é o rosto. Como o roteiro não passa o ano, a época vem da **cor** do Hello, que em cada arquivo é a cor da extensão daquela fase (`EPOCA_POR_COR` em `partes/Hello.tsx`):

| Cor | Máquina | Rosto |
| --- | --- | --- |
| `#5CFF8F` | 1985, PC nacional bege, tela verde | blocos (tela de texto), cursor piscando |
| `#C9C6BC` | 1989, monitor com barras cinza | blocos |
| `#8AA6FF` | 2000, CRT grande | vetor, barra de título vinho |
| `#FF9A5C` | 2005, LCD prata | vetor, barra de título azul |
| `#FFD84A` | 2015, monitor de borda fina | vetor, barra lateral de editor |
| `#B79CFF` | 2026, ultrawide | vetor, pontos dos quatro agentes |

Cor desconhecida vira 2026. Só o id `hello` passa por essa tabela.

## Pessoas reais: CartaoMidia, nunca Retrato

Pessoas reais não ganham retrato, nem caricatura. Os cartões "Quem foi" usam `CartaoMidia`, com o campo `midia` do nó:

```tsx
<CartaoMidia tipo="capa_de_livro" nome="Brian W. Kernighan" anos="K&R, 1978" tamanho={128} />
```

Os tipos são `silhueta`, `capa_de_livro`, `logo`, `pagina`, `poster` e `tela`. Um valor desconhecido (inclusive `retrato`) vira `silhueta`. Nenhum tipo tem olho, boca ou traço de rosto:

- A silhueta é a mesma forma genérica para todo mundo.
- O logo é um monograma inventado com as iniciais, nunca a marca real.
- Capa, pôster e tela mostram só as iniciais em letra grande.

Nome, anos e fonte ficam no texto do cartão, fora do desenho, para respeitar o mínimo de 13 px. O teste garante que nenhum id de `quem_foi` está no catálogo de retratos nem aparece como falante.

## Movimento

Todo o CSS está em `retrato.css`, importado pelo `Retrato.tsx`:

- **`falando`**: a boca da pose alterna com uma boca aberta correspondente (`bocaDeFala`).
- **Sempre ligados**: piscar (cada personagem com um atraso próprio) e respiração.
- **Troca de pose**: sobrancelhas, pupilas, cabeça e corpo deslizam por `transform` com um leve exagero. Olho, boca, gesto e extras novos entram com um "pop".
- **Movimento de entrada**: algumas poses têm um (pulo, tremor, balanço, cochilo), que recomeça a cada troca de emoção.
- **Movimento desligado**: com `prefers-reduced-motion: reduce`, tudo fica parado e a boca não anima. Para a opção do próprio jogo, ponha a classe `ret-sem-movimento` em qualquer ancestral e o efeito é o mesmo.

## Como adicionar um personagem

1. Escreva o personagem no roteiro (`docs/dialogos/<arquivo>.json`), com `id`, `cor` e `humor_padrao`.
2. Em `personagens.ts`, acrescente uma entrada em `PERSONAGENS` com o mesmo `id`:

   ```ts
   joana: {
       pele: PELE.media,
       cabelo: { estilo: 'chanel_mecha', cor: '#2B1D14' },
       rosto: 'oval',
       nariz: 'pequeno',
       roupa: 'camisa_xadrez',
       acessorios: ['oculos_redondos'],
       idade: 'adulto',
       epoca: 2015,
       descricao: 'Uma linha dizendo o que torna o visual dela da época.',
   },
   ```

   Antes de escolher acessório ou roupa, confira se existiam no ano (`docs/identidade.md`, "Anacronismo"). Fone sem fio é de 2026; walkman, de 1985.
3. Precisa de cabelo, roupa ou acessório novo? Acrescente o nome ao tipo em `personagens.ts` e o desenho em `partes/Cabelo.tsx` (`CabeloTras` e `CabeloFrente`), `partes/Roupa.tsx` ou `partes/Acessorios.tsx`. Use o sistema de coordenadas `0 0 120 120`: cabeça em (60, 50), olhos em (50, 52) e (70, 52), boca em (60, 68), ombros em (34, 96) e (86, 96). Contorno `#101218` de 1,2 a 1,4. Acessório de pescoço ou peito entra em `DE_CORPO`.
4. Rode os testes e regenere a galeria:

   ```sh
   npx vitest run resources/js/dialogos/retratos
   node resources/js/dialogos/retratos/gerar-galeria.mjs   # reescreve galeria.html
   ```

   Abra `galeria.html` no navegador e confira as 23 poses a 96 px. Um id sem entrada no catálogo ainda renderiza, com uma aparência genérica sorteada pelo id, mas o teste "todo personagem dos roteiros tem desenho próprio" falha até a entrada existir.

## Como mexer numa emoção

As poses ficam em `POSES` (`emocoes.ts`). Cada uma combina:

- tipo de olho, para onde ele olha, altura, ângulo e assimetria das sobrancelhas;
- tipo de boca;
- `extras`, `gesto`, inclinação da cabeça, `corpoDy`, `movimento` e `tom` (corado ou pálido).

O teste exige que as 23 poses continuem diferentes entre si. A 96 px quem carrega a leitura são os extras e o gesto, então prefira mexer neles a afinar curvas.

## Arquivos

| Arquivo | O quê |
| --- | --- |
| `Retrato.tsx` | Componente (props `RetratoProps`), montagem das camadas |
| `CartaoMidia.tsx` | Mídia dos cartões "Quem foi" |
| `emocoes.ts` | As 23 poses como dados |
| `personagens.ts` | Catálogo visual dos personagens fictícios e aparência genérica de reserva |
| `partes/` | Rosto, cabelo, roupa, acessórios, braços, extras e Hello |
| `retrato.css` | Piscar, respiração, fala, transições e `prefers-reduced-motion` |
| `retratos.test.tsx` | Vitest: todo personagem × emoção renderiza, calado e falando; pessoas reais sem retrato |
| `galeria.tsx`, `gerar-galeria.mjs`, `galeria.html` | Ensaio visual estático para revisão (gerado; não edite o HTML à mão) |

## Pendências

- As fontes do jogo (`--hello-fonte-*`) ainda não estão hospedadas no projeto. O `CartaoMidia` usa as variáveis com fonte de sistema como reserva, e os retratos não usam texto.
- O Vitest entrou como `devDependency`. Não há script `npm` para ele; o comando está acima.
- Os retratos ainda não estão ligados ao motor de diálogo. Isso cabe a quem integra `resources/js/dialogos`.
