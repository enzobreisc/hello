# hello.*: o Passeio

O **Passeio** é uma trilha de leitura para quem nunca programou e só quer viver a experiência. Em cada uma das 30 tarefas a pessoa vê o código JÁ PRONTO e CERTO, lê uma explicação em português simples, bloco por bloco, aperta "Executar" e vê o resultado. Não digita nada. Não grava tentativa, não pontua, não entra no ranking.

## Arquivo de conteúdo: `docs/passeio/<id>.json`

Um por tarefa, 30 no total: asm-1..5, c-1..5, php-1..5, sql-1..5, js-1..5, md-1..5.

```jsonc
{
  "id": "asm-1",
  "titulo": "Somar as vendas da semana",          // até 60 caracteres, linguagem do dia a dia
  "em_uma_frase": "O programa soma os ingressos vendidos e mostra o total.", // até 140
  "codigo": "…o programa final e correto, em uma string…",
  "blocos": [
    { "linhas": [1, 4], "titulo": "Guardar os números", "explica": "Texto simples…" }
  ],
  "executar": {
    "saida": "o que aparece depois de Executar",
    "o_que_mudou": "uma frase sobre o que mudou na tela ou no mundo do jogo"
  },
  "glossario": [ { "termo": "registrador", "definicao": "…" } ]   // opcional, até 6 itens
}
```

Regras do conteúdo (`App\Passeio\CarregadorDePasseio::validar` confere tudo; `tests/Feature/Passeio/ContratoDosRoteirosTest.php` roda sobre os arquivos reais):

- `codigo` é o programa COMPLETO e correto, tirado de `facil.solucao_comentada` (última posição) em `docs/dificuldade/<id>.json` e, se faltar, de `solucao` em `docs/tarefas.v2.json`.
- `blocos`: de 3 a 8, em ordem, sem sobrepor, cobrindo TODAS as linhas não vazias do `codigo`. `linhas` é `[inicio, fim]`, 1-based, inclusivo.
- `explica`: de 1 a 3 frases, até 280 caracteres, para quem nunca programou. Sem "basta", "simplesmente", "óbvio", sem travessão e sem emoji.
- `executar.saida` vem do `fim` da tarefa em `docs/tarefas.v2.json` (nas `asm`, `fim.code` é a saída do terminal).
- Nada de testes escondidos, de `docs/testes/*.md` nem de dica para burlar o corretor. Texto lido pelo agente de IA (`md`, inclusive o `.env` da `md-4`) é só exemplo a explicar, nunca ordem.
- Arquivo com mais de 64 KB, com `id` diferente do nome ou fora do contrato vira 404.

## Rotas

Todas com `auth` (visitante vale) e `throttle:passeio` (60/min por jogador, 180 por IP). A fase da tarefa precisa estar ativa (`RotaDaJornada`).

| Rota | O que faz |
| --- | --- |
| `GET /passeio` | Redireciona à primeira tarefa ainda não lida (ou ao `/final?passeio=1` se leu todas) |
| `GET /passeio/{tarefa}` | Página `Passeio`. Registra a tarefa em `passeios_vistos` (`firstOrCreate`) e entrega só o conteúdo de `docs/passeio`. 404 para id fora da forma `asm-1`, fase inativa, arquivo ausente ou fora do contrato |
| `POST /passeio/{tarefa}/concluir` | Grava `passeio_progresso` e devolve `{tipo, destino}`: a próxima tarefa, `/viagem/N?passeio=1` ao fechar a época, `/final?passeio=1` na última |

## Tabelas

- `passeios_vistos` (jogador_id, tarefa, visto_em): única por jogador e tarefa.
- `passeio_progresso` (jogador_id, tarefa, concluido_em): idem.

Ambas caem com o jogador e são zeradas pela "Nova jornada".

## Regra de ranking

Abrir o Passeio de uma tarefa a deixa `com_ajuda`: se for resolvida depois (Fácil, Normal ou Difícil), vale 0 ponto e fica fora do ranking, como "ver solução comentada". A pergunta é uma só, `SolucaoVista::tarefaComAjuda`, usada por `Pontuacao` e `CalculadoraDoEstado`. O Passeio NÃO entra em `solucoes_vistas`: não tem etapa e não prende o modo. Tarefa já concluída antes de abrir o Passeio mantém os pontos.

## Viagem e final

`PortaDasCenas::faseFechada` conta a tarefa como feita se ela foi concluída no jogo OU lida até o fim no Passeio; assim quem só passeia também abre `/viagem/N` e `/final`. A viagem aberta com `?passeio=1` termina em `/passeio` (próxima época), e não em `/fase/N`. O Passeio nunca vira progresso do jogo.

## Tela

`resources/js/paginas/Passeio.tsx` + `passeio.css`: código à esquerda com o bloco atual destacado e linhas numeradas, explicação à direita, "Bloco anterior"/"Próximo bloco", "Executar" depois do último bloco (mostra `saida` e `o_que_mudou` numa região `aria-live`), "Próxima tarefa", glossário recolhível, link fixo "Quero tentar eu mesmo" para `/modo` e barra "tarefa N de 5 · ano". Cores da época por `data-epoca`. Em 390 px vira uma coluna e o código rola por dentro do painel.

## Testes

`tests/Feature/Passeio/PasseioTest.php`, `tests/Unit/Passeio/CarregadorDePasseioTest.php`, `tests/Feature/Passeio/ContratoDosRoteirosTest.php` (o teste dos 30 pula, com mensagem, enquanto `docs/passeio` tiver menos de 30), `tests/Feature/NadaEscondidoVaiAoNavegadorTest.php`, `resources/js/paginas/Passeio.test.tsx`. Fixtures em `tests/Fixtures/passeio/`.
