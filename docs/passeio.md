# hello.*: o Passeio

O **Passeio** é uma trilha de leitura para quem nunca programou e só quer viver a experiência. Em cada tarefa da trilha a pessoa vê o código JÁ PRONTO e CERTO, lê uma explicação em português simples, bloco por bloco, aperta "Executar" e vê o resultado. Não digita nada. Não grava tentativa, não pontua, não entra no ranking.

## A trilha: seis tarefas, uma por época

O Passeio percorre só **6 tarefas, a primeira de cada fase**, na ordem das épocas: `asm-1` (1985), `c-1`, `php-1`, `sql-1`, `js-1` e `md-1`. A lista mora em um só lugar, `config('hello.passeio.trilha')` (lida por `App\Passeio\ListaDoPasseio`); `TrilhaDoPasseio`, `PortaDasCenas` e os testes perguntam a ela. Com fases desativadas (`hello.fases_ativas`), a trilha encolhe junto e a barra mostra o novo total.

As outras 24 tarefas continuam no jogo normal e os JSONs delas continuam em `docs/passeio/` (e no contrato), mas não fazem parte da trilha.

**Tarefa fora da trilha: 404.** `GET /passeio/asm-2` e `POST /passeio/asm-2/concluir` dão 404, sem gravar nada (nem `passeios_vistos`), com a mesma resposta de qualquer id inexistente. Escolhi 404 e não redirecionar porque o Passeio só serve a trilha: um redirecionamento esconderia um link errado e daria ao leitor uma tarefa que ele não pediu. Como o Passeio fora da trilha nunca abre, ele também não deixa a tarefa `com_ajuda`: só as 6 da trilha podem ficar assim.

## Arquivo de conteúdo: `docs/passeio/<id>.json`

Um por tarefa do jogo, 30 no total (asm-1..5, c-1..5, php-1..5, sql-1..5, js-1..5, md-1..5). Os 6 da trilha são obrigatórios; os outros 24 seguem no contrato, mas o Passeio não os serve.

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

Todas com `auth` (visitante vale) e `throttle:passeio` (60/min por jogador, 180 por IP). A tarefa precisa estar na trilha e a fase dela ativa (`RotaDaJornada`).

| Rota | O que faz |
| --- | --- |
| `GET /passeio` | Redireciona à primeira tarefa da trilha ainda não lida (ou ao `/final?passeio=1` se leu as seis) |
| `GET /passeio/{tarefa}` | Página `Passeio`. Registra a tarefa em `passeios_vistos` (`firstOrCreate`) e entrega só o conteúdo de `docs/passeio`. 404 para id fora da forma `asm-1`, tarefa fora da trilha, fase inativa, arquivo ausente ou fora do contrato |
| `POST /passeio/{tarefa}/concluir` | Grava `passeio_progresso` e devolve `{tipo, destino}`: `/viagem/N?passeio=1` (cada tarefa da trilha fecha a época dela), `/final?passeio=1` na última; quem pulou épocas e conclui a última volta à primeira que falta |

## Tabelas

- `passeios_vistos` (jogador_id, tarefa, visto_em): única por jogador e tarefa.
- `passeio_progresso` (jogador_id, tarefa, concluido_em): idem.

Ambas caem com o jogador e são zeradas pela "Nova jornada".

## Regra de ranking

Abrir o Passeio de uma tarefa a deixa `com_ajuda`: se for resolvida depois (Fácil, Normal ou Difícil), vale 0 ponto e fica fora do ranking, como "ver solução comentada". A pergunta é uma só, `SolucaoVista::tarefaComAjuda`, usada por `Pontuacao` e `CalculadoraDoEstado`. O Passeio NÃO entra em `solucoes_vistas`: não tem etapa e não prende o modo. Tarefa já concluída antes de abrir o Passeio mantém os pontos.

## O Passeio dentro do escritório (E11)

Com `HELLO_ESCRITORIO` ligado, o objeto do Hello (`obj-passeio`, só nas tarefas da trilha) abre o aviso "0 ponto, fora do ranking"; ao confirmar, o Passeio acontece numa janela sobre a cena (`escritorio/motor/PasseioGuiado.tsx`): selo "Só leitura", código com o bloco em destaque, balão do Hello com título e explicação, "Bloco anterior/Próximo bloco" e "Executar" no último. O conteúdo vem de `GET /passeio/{tarefa}` com `Accept: application/json` (a mesma rota, a mesma marca `passeios_vistos` e o mesmo 404 fora da trilha; com o flag desligado o JSON dá 404 e a página Inertia segue igual). "Executar" grava a leitura (`/concluir`) e "Voltar ao escritório" fecha a janela sem sair da página; "Quero tentar eu mesmo" vai ao editor. A página `/passeio` continua existindo para quem entra pelo link.

## Viagem e final

`PortaDasCenas::faseFechada` fecha a fase se todas as tarefas dela foram concluídas no jogo OU se a tarefa dela na trilha foi lida até o fim no Passeio; assim quem só passeia também abre `/viagem/N` e `/final`. (Quem ler a tarefa da trilha de uma época também abre a viagem dela, mesmo sem ter jogado as outras quatro: é só cena, nunca progresso.) A viagem aberta com `?passeio=1` termina em `/passeio` (próxima época), e não em `/fase/N`. O Passeio nunca vira progresso do jogo.

## Tela

`resources/js/paginas/Passeio.tsx` + `passeio.css`: código à esquerda com o bloco atual destacado e linhas numeradas, explicação à direita, "Bloco anterior"/"Próximo bloco", "Executar" depois do último bloco (mostra `saida` e `o_que_mudou` numa região `aria-live`), "Próxima tarefa", glossário recolhível, link fixo "Quero tentar eu mesmo" para `/modo` e barra "tarefa N de 6 · ano" (o total vem do servidor); "Voltar à tarefa anterior" leva à tarefa da época de trás. Cores da época por `data-epoca`. Em 390 px vira uma coluna e o código rola por dentro do painel.

## A ponte para o jogo (fim do Passeio)

Quem lê as seis tarefas cai em `/final?passeio=1`. O servidor só marca `passeio: {primeira}` nas props do `Final` se o jogador tiver ao menos uma tarefa em `passeio_progresso` (`PaginasController::fimDoPasseio`); sem isso o parâmetro sozinho não faz nada. Ao fim da cena do final, em vez de voltar ao início, `Final.tsx` mostra `FimDoPasseio.tsx`: em português claro, o Passeio é só leitura, não vale pontos nem ranking, as tarefas abertas nele valem 0 ponto se forem resolvidas depois, e as outras valem normalmente. Botões: **Jogar no modo Fácil** (`/modo?sugerido=facil`), **Ver os outros modos** (`/modo`) e o link "Reler o Passeio desde o começo" (`/passeio/<primeira da trilha>`). Nada do Passeio é apagado nem gravado pela ponte, e a regra `com_ajuda` continua igual.

`/modo?sugerido=facil` abre direto nos três cartões com o Fácil marcado e uma nota ("Depois do Passeio, o modo Fácil costuma ser o melhor começo"). Só o valor `facil` é aceito; qualquer outro vira nada. A escolha continua sendo do jogador (nada é gravado até ele apertar "Começar").

Na tela de fase, a tarefa `com_ajuda` e ainda aberta mostra `AvisoDeAjuda`: "vale 0 ponto e fica fora do ranking, porque você abriu o Passeio ou a solução comentada dela. Você pode resolver mesmo assim, para praticar."

## Testes

`tests/Feature/Passeio/PasseioTest.php`, `tests/Unit/Passeio/CarregadorDePasseioTest.php`, `tests/Feature/Passeio/ContratoDosRoteirosTest.php` (os 6 da trilha são obrigatórios e válidos; os demais arquivos seguem validados), `tests/Feature/NadaEscondidoVaiAoNavegadorTest.php`, `resources/js/paginas/Passeio.test.tsx`, `FimDoPasseio.test.tsx`, `Final.test.tsx` e `fase/AvisoDeAjuda.test.tsx`. Fixtures em `tests/Fixtures/passeio/`.
