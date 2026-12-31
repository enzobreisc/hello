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
| `npcs[].sai_ao_fechar` | não | O NPC já foi embora com a porta aberta (5/5 e fechamento lido): some da cena e da lista, junto com o botão. Usado em 2026. |

A arte da época também recebe do motor (todos opcionais, as épocas antigas não mudam):

- `Cenario` recebe `jogador`, o nome do jogador (`mesa.nome`). Só 2000 desenha nome (o crachá, `2000/cracha.ts`: errado de propósito, "Ana" vira "ANNA"; só letras, o texto entra como filho de `<text>`).
- `Dev` recebe `variante`, o que `pacote.varianteDoDev(feitas, portaAberta)` devolve. 2000 troca o dev sentado pelo de pé, ao lado da cadeira vazia, quando a porta abre (`desktop-porta.html`). As outras épocas mostram o mesmo dev nas telas aprovadas, então não têm variante.
- O gerador de 2000 (`tools/escritorio/gerar-cena-2000.mjs`) produz as duas variantes e a cadeira vazia; não edite `Arte2000.tsx` à mão.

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
