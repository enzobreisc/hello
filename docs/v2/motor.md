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
- **Peso da cena**: o 1985 desenha cerca de 530 nós de DOM por estado (meta do plano: 300). O teste segura em 600. O pacote da época desce sob demanda (chunk do escritório 20 KB, arte 24 KB, 7 KB gzip cada).

## Fora desta etapa

Marcos e conquistas (E2), as outras cinco épocas, o modo de passear com WASD, som por época.
