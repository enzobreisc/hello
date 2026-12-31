# hello.\*: modos de dificuldade

22 de dezembro de 2026

O contrato de conteúdo (o que cada arquivo de `docs/dificuldade` traz) está em `docs/dificuldade/README.md`. Este texto descreve o **sistema**: o que o servidor decide, o que a tela mostra e como provamos que nada escondido vaza.

## Princípio

Quem não lembra Assembly, SQL ou qualquer linguagem **nunca fica travado no Fácil**, e o jogo não vira cópia de resposta: as pistas são grátis, mas a solução comentada só abre depois de 5 falhas na mesma etapa, por pedido explícito e com aviso de que a tarefa vale 0 ponto.

## O que cada modo faz

| | Fácil | Normal | Difícil |
| --- | --- | --- | --- |
| Código inicial | `facil.codigo_inicial[etapa]` | `code` da tarefa | `dificil.codigo_inicial[etapa]` |
| Pistas | Três níveis, na hora, de graça | Uma por vez, depois de N tentativas, com custo | Bloqueadas (403, e o botão some) |
| Guia da linguagem | Aberto por padrão, com glossário | Disponível, fechado | Ausente (404) |
| Passo a passo | Passos da etapa, com marca de concluído | Não | Não |
| Testes | Nome, o que confere e o erro explicado | Nome, passou e mensagem | "Teste N" e passou/não passou |
| Tentativas | Sem limite | Sem limite | Limite por etapa e contador |
| Restrições | Nenhuma | Nenhuma | Repassadas ao corretor |
| Solução comentada | Depois de 5 falhas, por pedido | Não | Não |
| Pontos | x0,5 | x1 | x1,5 + extra |

## Onde mora cada regra

- `App\Dificuldade\Modo`: o enum, o multiplicador e os cartões da tela de escolha.
- `CarregadorDeDificuldade`: lê `docs/dificuldade/<id>.json` e `guias/<linguagem>.json` (pasta em `config('hello.dificuldade.pasta')`). Arquivo ausente ou quebrado vira `null`. O id e a linguagem são conferidos antes de virar caminho.
- `ConteudoDaTarefa`: duas saídas para o navegador, `paraFacil()` e `paraDificil()`, montadas campo a campo. `solucao_comentada` e `restricoes` só têm métodos próprios, chamados pelo servidor.
- `CalculadoraDoEstado`: etapa atual, modo preso, tentativas do Difícil, falhas, solução disponível. Roda a cada pedido.
- `Restricoes` e `CorretorRestringivel`: limites do Difícil, sempre apertando (nunca afrouxando) o limite da fase. Hoje o Assembly, o SQL e o agente de IA os recebem.
- `ApresentadorDoModo`: molda etapas, resultados e exemplo conforme o modo. `ErrosDidaticos` casa a mensagem do corretor com `erros_comuns[].padrao` (trecho de texto, sem diferenciar maiúsculas, ou `/regex/i`).
- `Pontuacao`: calcula os pontos ao concluir a tarefa.
- `PreparadorDaFase`: monta a página da fase já no modo de cada tarefa (props `fase`, `progresso`, `dificuldade`).

## Rotas

| Rota | O que faz |
| --- | --- |
| `GET /modo` | Tela de escolha (depois da abertura, antes da fase 1) |
| `POST /modo` | Guarda o modo. Com `tarefa`, recusa com 409 se a etapa já começou. Sem sessão, guarda na sessão e `Visitante::entrar` aplica |
| `GET /guias/{linguagem}` | Guia da linguagem (`asm`, `sql`, `md`, `c`, `php`, `js`). Fácil e Normal; 404 no Difícil |
| `POST /tarefas/{id}/pistas` | Pista conforme o modo |
| `POST /tarefas/{id}/solucao` | Solução comentada da etapa atual. Só Fácil, só depois de 5 falhas |
| `POST /tarefas/{id}/tentativas` | Corrige. No Difícil com tentativas esgotadas, 422 `sem_tentativas` e nada é gravado |

## Banco

Migration `2026_12_24_000010_cria_modos_de_dificuldade`: `jogadores.modo`; `tentativas.modo`, `etapa` e `etapas_ok`; `progressos.modo`, `com_ajuda` e `pontos`; tabelas `usos_pista` (substitui o cache das pistas) e `solucoes_vistas`.

## O que nunca vai ao navegador

Em nenhum modo: testes escondidos, `solucao_comentada` (só sai na resposta do pedido explícito), `restricoes` e o `fim` das tarefas. `tests/Feature/Dificuldade/ModosTest.php` usa marcadores únicos no arquivo de exemplo (`SEGREDO-SOL-*`, valores como `73317`) e prova que eles não aparecem nas props, nas respostas de tentativa, pista, guia e troca de modo, nos três modos, inclusive depois de ver a solução.

## Tela

- Escolha: `paginas/Modo.tsx`, três cartões.
- Fase: selo e seletor discreto (`BarraDoModo`), `GuiaDaLinguagem`, `PassosGuiados`, `Pistas`, `SolucaoDaTarefa`, `ContadorDeTentativas`, erros explicados em `Resultados` e `ResumoDaTarefa`.
- O rascunho de código fica por modo e por código inicial (`chaveDoRascunho`), então o do Normal nunca aparece no Fácil.
- Conteúdo ainda não escrito não quebra a tela: sem arquivo, o jogador vê o Normal naquela parte.

## Pendências

- Os arquivos `docs/dificuldade/<id>.json` e os guias vêm de outro trabalho; até chegarem, os modos mudam as regras mas não o conteúdo.
- O ranking ainda não existe: `progressos.pontos` e `progressos.com_ajuda` são os campos que ele vai ler.
- Fases da versão 2 (C, PHP, JS) rodam no navegador e não têm corretor no servidor; os modos delas dependem dessa etapa.

## O Passeio (trilha de leitura)

Além dos três modos, quem não quer digitar nada pode fazer o **Passeio** (`docs/passeio.md`): o código pronto, explicado bloco a bloco, sem tentativa nem pontos. Abrir o Passeio de uma tarefa a deixa `com_ajuda` (0 ponto, fora do ranking) se ela for resolvida depois, pela mesma via da solução comentada (`SolucaoVista::tarefaComAjuda`), sem prender o modo da etapa. A tela tem o link "Quero tentar eu mesmo" para a escolha de modo, e o fim do Passeio oferece "Jogar no modo Fácil" (`/modo?sugerido=facil`, que só pré-marca o cartão; ver `docs/passeio.md`).
