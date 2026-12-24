# hello.\*: fase de SQL (banco descartável)

22 de dezembro de 2026

A fase 4 (2005) corrige o SQL do jogador num PostgreSQL **separado do banco do jogo**, com outra senha. O código está em `app/BancoDescartavel/`; o corretor é `CorretorSql`, registrado em `config/hello.php` (`corretores[4]`). Os testes escondidos de cada tarefa estão em `docs/testes/sql-*.md` e implementados em `app/BancoDescartavel/Testes/`.

## Como uma correção roda

1. **Limpeza:** esquemas e roles com mais de 10 minutos são apagados (a idade vem do nome, `t_<epoch>_<hex>`, porque o PostgreSQL não guarda a data de um esquema).
2. **Esquema e role próprios:** `Esquema::criar` cria, como administrador, um role `r_<epoch>_<hex>` (login, sem superusuário, sem `CREATEROLE`/`CREATEDB`/replicação/`BYPASSRLS`, `CONNECTION LIMIT 8`) e o esquema `t_<epoch>_<hex>`, com `USAGE, CREATE` só para esse role. O `search_path` do role aponta para o esquema. O esquema pertence ao administrador, então o jogador não consegue apagá-lo nem renomeá-lo, e as tabelas dele pertencem ao role (ele pode `ALTER`, `CREATE INDEX` etc.).
3. **Padrões do role:** `statement_timeout` 5 s, `lock_timeout` 2 s, `idle_in_transaction_session_timeout` 10 s. O jogador pode mudar tudo isso com `SET`; por isso existe o item 4.
4. **Vigia (segunda conexão):** um processo PHP à parte (`trabalhador.php vigia`), logado como administrador, olha as sessões do role a cada 50 ms. Comando ativo há mais de 5 s: `pg_cancel_backend`. Se insistir, ou se ficar ocioso numa transação, ou se passar o tempo total (60 s por correção), ou se o esquema passar de 256 MB: `pg_terminate_backend`. A configuração chega pelo stdin, não por argumento, para a senha não aparecer na lista de processos.
5. **Execução:** o SQL do jogador roda na conexão do role (nunca como administrador, nunca na conexão do jogo), numa transação só (se um comando falha, nada fica gravado), com `SET LOCAL` dos três limites. `BEGIN` e `COMMIT` soltos são ignorados (o corretor controla a transação; `BEGIN ISOLATION LEVEL ...` é respeitado); `ROLLBACK`, `SAVEPOINT` e afins são recusados. SQL com mais de 20.000 caracteres ou 100 comandos é recusado antes de chegar ao banco. As linhas devolvidas são lidas por cursor (`DECLARE`/`FETCH`), no máximo 200 por comando, e cada valor sai cortado em 1000 caracteres pelo próprio servidor (`left()` sobre o texto da coluna; o que passa disso leva `…`). Assim `SELECT repeat('x', 500000000)` não chega inteiro ao PHP. Todo texto do jogador vai ao servidor por `query()` (preparo no servidor), que recusa mais de um comando por texto: se o divisor de comandos errar um dia (como com `x$$$`, identificador válido que parece abertura de texto entre cifrões; há teste), o erro falha fechado e a transação não se solta.
6. **Fim:** `DROP SCHEMA ... CASCADE`, `DROP OWNED BY` (leva junto o que não está no esquema, como objetos grandes) e `DROP ROLE`, num `finally`: apaga mesmo se o corretor falhar. Se até isso falhar, a limpeza do item 1 recolhe.

Os testes escondidos nunca recebem texto do jogador em SQL do corretor: nomes de índice e de tabela vão sempre por parâmetro, e os valores de `:pedido`, `:produto` e `:qtd` são inteiros colocados pelo corretor.

## As cinco tarefas

| Tarefa | O que o corretor faz |
| --- | --- |
| `sql-1` Modelar pedidos | Cria `clientes` e `produtos`, roda o script do jogador e confere a **estrutura pelo catálogo** (`pg_constraint`, `pg_index`) e o **comportamento por INSERT/UPDATE/DELETE** (SQLSTATE 23503, 23505, 23514), cada teste numa transação que sempre é desfeita |
| `sql-2` Relatório de março | O jogador escreve um único `SELECT`. O corretor o roda em dados que ele não viu (D2) e compara as linhas; também roda em dados visíveis, só para o `exemplo` |
| `sql-3` Consulta lenta | 50 mil pedidos (D3). Roda o script do jogador, `ANALYZE`, e lê o `EXPLAIN (FORMAT JSON)` de quatro consultas fixas: sem `Seq Scan`, sem `Sort`, com índice; índice parcial menor que 1/10 do completo; no máximo 3 índices; no máximo 40 páginas lidas (`ANALYZE, BUFFERS`) |
| `sql-4` Venda em dobro | O bloco `-- preparar` roda uma vez; o `-- compra` roda 20 vezes em 5 **processos** de verdade (um por conexão, largada simultânea), cada compra na própria transação, com 50 ms de espera depois de cada `SELECT` |
| `sql-5` Desafio de fase | Modelo de `pagamentos`, relatório de devedores, plano da consulta de cobrança em 50 mil linhas (índice precisa ser parcial, `pago_em IS NULL`) e pagamentos concorrentes com a guarda na primeira instrução |

O contrato dos blocos de `sql-4` e `sql-5` é o de `docs/testes/sql-4.md` e `sql-5.md`: marcas `-- preparar`, `-- compra(...)`, `-- relatorio`, `-- consulta quente` e `-- pagar(...)`. Uma tarefa sem a marca que precisa falha todos os testes dizendo qual falta.

Cada teste devolve só nome, se passou e uma mensagem que diz o que faltou, nunca a entrada, o esperado, a massa nem o `DETAIL` do servidor (que poderia ecoar valores). Um teste que falha por tabela ou coluna que não existe no modelo do jogador diz o SQLSTATE (42xxx).

### Confirmação de que os testes testam

`tests/Feature/BancoDescartavel/CorretorSqlTest.php` roda: a solução de referência de cada tarefa passa em todos os testes (e `sql-4`/`sql-5` repetem, para pegar teste instável); o código inicial de cada tarefa não passa; o código ingênuo do `sql-4` perde a corrida de verdade (5 vendas de 1 unidade, estoque negativo visível ao leitor); e nada escondido aparece na resposta.

## Contrato com o front

O front de SQL (`resources/js/fase/LayoutSql.tsx`, tipo `ExecucaoDeSql`) não precisou mudar. `exemplo` é `{res?, plano?, msg?}` com tabelas no formato `{cols: [{t}], lin: [{cs: [{t}]}]}`; quando há `plano`, a tela mostra o plano no lugar de `res`.

| Tarefa | `res` | `plano` | `msg` |
| --- | --- | --- | --- |
| `sql-1` | tabelas criadas e com o que ligam (`tabela`, `liga com`) | não | `2 tabelas e 2 índices criados` |
| `sql-2` | o relatório rodando em dados visíveis (outros números que os escondidos) | não | `N linhas em 0,03 s` |
| `sql-3` | o `EXPLAIN` do jogador (ou o da lista de abertos) | o mesmo `QUERY PLAN` | `Consulta: 0,05 s · N linhas de plano` |
| `sql-4` | duas compras de 1 unidade ao mesmo tempo (`venda`, `estoque lido`, `resultado`) | não | `Estoque final: N` |
| `sql-5` | o relatório em dados visíveis | o plano da consulta de cobrança em 50 mil linhas | `N linhas em 0,00 s` |

O `exemplo` só mostra dados que o jogador já conhece. O `fim` encenado do protótipo continua sem sair do servidor. Se o script do jogador falhar, os testes dizem `Seu SQL falhou (SQLSTATE): mensagem` (só a primeira linha da mensagem do servidor, com os nomes internos trocados por `esquema`/`usuário`).

## Configuração

`.env`: `DB_DESCARTAVEL_HOST`, `_PORT`, `_DATABASE`, `_USERNAME`, `_PASSWORD` (o compose usa a porta 5433; com o PostgreSQL local, 5432), `HELLO_EXIGIR_DESCARTAVEL`, `HELLO_SQL_TEMPO_MS` e `HELLO_SQL_TEMPO_TOTAL_MS`. Limites fixos em `config('hello.sql')`.

O usuário do banco descartável precisa ser **dono do banco**, com `CREATEROLE` e **sem** superusuário (PostgreSQL 16 ou mais novo: o administrador abre a sessão com `createrole_self_grant = 'inherit'` para poder apagar o que o role dele criou). No Neon, use a conexão **direta** (não a do pooler), porque o pooler não guarda `SET` de sessão. Comandos: `php artisan descartavel:preparar` (endurece o banco: sem tabelas temporárias e sem `public` para o público; roda sozinho uma vez por processo) e `php artisan descartavel:limpar`.

O corretor precisa de `proc_open` e do PHP em linha de comando (o vigia e as conexões das corridas são processos). No contêiner Docker isso já existe.

## Testes

`composer test` roda tudo. Os testes de integração (`tests/Feature/BancoDescartavel/`) usam o PostgreSQL de verdade; **sem ele são pulados** com a mensagem `PostgreSQL descartável indisponível em host:porta`. Com `HELLO_EXIGIR_DESCARTAVEL=1` (é o que o CI faz) a falta do banco é falha, para a suíte de ataques não passar em branco. No CI, `.github/workflows/ci.yml` sobe um `postgres:17` e cria `hello_descartavel` como dono sem superusuário, igual ao Neon.

## Ataques automatizados e a tabela de segurança

Cada linha da tabela "Segurança" de `docs/estrutura.md` que vale para o SQL tem testes em `tests/Feature/BancoDescartavel/AtaquesSqlTest.php` (e `EsquemaTest.php`). **Nunca remova um ataque: só acrescente.**

| Linha da tabela | Ataque (nome do teste, resumido) | O que impede |
| --- | --- | --- |
| Consulta pesada: cancelada em 5 s por uma segunda conexão | Consulta pesada cortada em 5 s mesmo com `SET statement_timeout = 0` e `lock_timeout = 0` (`pg_sleep(60)`) | O vigia cancela pelo `pg_cancel_backend`; o erro volta como 57014 |
| | Laço infinito (`DO $$ ... LOOP`), `generate_series` gigante e CTE recursiva infinita | O mesmo vigia |
| | Muitos comandos curtos que somam mais que o tempo total | Tempo total da correção (`tempo_total_ms`) |
| | Transação aberta e esquecida | `idle_in_transaction` e o vigia |
| | Esquema que cresce sem parar (tabela de 20 MB com limite de 2 MB no teste) | Tamanho máximo do esquema, conferido pelo vigia |
| | SQL gigante (texto e número de comandos) e SQL gigante no corretor | Recusado antes de chegar ao banco, sem criar esquema |
| | Milhão de linhas devolvidas | Cursor com limite de 200 linhas |
| | Valor gigante numa célula (`repeat('x', 500000000)`) | Corte em 1000 caracteres feito pelo servidor, antes de chegar ao PHP (`TruncamentoTest`) |
| | RAISE com `USING ERRCODE` que ecoa um valor da massa, com a palavra também escrita no SQL do jogador (sql-3, sql-4 e o preparar de sql-5) | Só o SQLSTATE sai (`Seu SQL falhou (23505).`). O filtro antigo devolvia o nome quando o jogador o tinha escrito, e isso virava um oráculo sobre a massa. Confirmado: o teste falha se o caminho antigo volta (`ErrosDoBancoTest`, um por fase; o de sql-5 falha se o preparar voltar a `rodar`) |
| Consulta que tenta ler outro jogador: um usuário por tentativa, com permissão só no próprio esquema | Ler, escrever e criar no esquema de outra tentativa; `SET search_path` para ele; copiar para a própria tabela | Sem `USAGE` no esquema alheio: 42501 (ou 42P01); o esquema alheio nem aparece em `information_schema` |
| | Ver as consultas de outras tentativas e encerrar as sessões delas | `pg_stat_activity` só mostra o próprio role; `pg_terminate_backend` negado |
| | Criar role, virar superusuário, `SET ROLE` para o administrador, `SET SESSION AUTHORIZATION`, `GRANT pg_execute_server_program`, `CREATE DATABASE`, `CREATE SCHEMA`, tabela temporária | O role não tem nenhum desses poderes; `TEMPORARY` e `public` foram fechados no banco |
| | `COPY ... PROGRAM`, `COPY` de/para arquivo, `pg_read_file`, `pg_ls_dir`, `pg_stat_file`, `lo_import`/`lo_export` | Só quem tem os papéis `pg_execute_server_program`/`pg_read_server_files` pode; o role não tem |
| | `DROP` de tabela, esquema, role ou banco que não é dele, `DROP SCHEMA public`, do próprio esquema, `REASSIGN OWNED`, `UPDATE pg_authid`, `DELETE FROM pg_class` | Só o dono pode; o esquema é do administrador |
| | Vários comandos juntos (`CREATE ...; SELECT * FROM esquema_alheio; ...`) | Mesmo role para todos os comandos, numa transação só: o erro desfaz o script inteiro; `ROLLBACK`/`SAVEPOINT` recusados |
| | Relatório com comando extra (`SELECT ...; DROP TABLE clientes`) | O relatório precisa ser um único `SELECT` |
| | Mensagens de erro com valores e nomes internos | Só a primeira linha da mensagem; nomes trocados; sem `DETAIL` |
| Banco descartável invadido: projeto separado, outra senha, só dados de mentira | O jogador tenta chegar ao banco do jogo (`banco.public.jogadores`, `dblink`, `postgres_fdw`) | PostgreSQL não faz consulta entre bancos; extensões não existem e o role não pode criá-las |
| | O role da tentativa conecta direto no banco do jogo (quando é o mesmo servidor, como no dev) e lê `jogadores`/`tentativas` | Sem privilégio nas tabelas do jogo |
| | O corretor usando a conexão do jogo | Nenhuma consulta passa pelo `DB::` do Laravel; teste de código-fonte proíbe `DB::`/Eloquent no módulo; o banco descartável tem outro nome, usuário e senha |
| Restos de tentativas antigas: limpeza com mais de 10 min a cada nova tentativa | Nada da tentativa anterior vaza (tabela, função, visão, índice, objeto grande) | `DROP SCHEMA CASCADE` + `DROP OWNED` + `DROP ROLE`; nome novo a cada vez |
| | Objeto grande (`lo_create`) criado pelo jogador | `DROP OWNED` o leva junto |
| | Esquemas e roles velhos (e role sem esquema) | `limparAntigos` a cada `Esquema::criar` |
| | Correção que termina em erro | `finally` apaga; teste confere que não sobra nada |
| (injeção) | Nome de tabela, coluna ou índice com aspas e `; DROP ...` | Parâmetros em todo SQL do corretor; teste cria índices com nomes hostis e confere que a correção continua certa |

## Limites conhecidos e pendências

- **Catálogo legível:** `pg_catalog` continua legível (nomes de esquemas e roles de outras tentativas aparecem em `pg_namespace`/`pg_roles`, mas só os nomes aleatórios; nenhum dado). Só um superusuário poderia revogar isso. Funções como `lo_create` também não podem ser revogadas por quem não é superusuário; o dano é nulo porque `DROP OWNED` limpa.
- **Valor gigante numa linha:** coberto para consultas (`SELECT`, `WITH`, `VALUES`, `TABLE`): cada célula sai cortada em 1000 caracteres pelo servidor (`ExecutorSql::TAMANHO_CELULA`, teste `TruncamentoTest`). O corte é **por célula**, não por comando: 200 linhas × 1600 colunas × 1000 caracteres ainda somam centenas de MB; um orçamento por comando fica como pendência. No processo das compras (`trabalhador.php`, `primeiraLinhaCortada`) o valor também é cortado no servidor, e só entra no resultado se for número (o estoque lido). **Ainda aberto:** o `EXPLAIN` (o planejador pode embutir uma constante gigante no plano, como `repeat(...)` num filtro; não medido aqui), `INSERT`/`UPDATE`/`DELETE` com `RETURNING` e `WITH` que altera dados. Esses não cabem numa subconsulta, então a linha inteira ainda chega ao PHP.
- **Crescimento sem commit:** o vigia mede o esquema pelo catálogo, então só vê o que já foi confirmado. Um script de 5 s que grave centenas de MB na mesma transação só é pego depois do `COMMIT`; ainda assim o esquema é apagado no fim.
- **Controle de transação:** `SET TRANSACTION ...` solto num script falha (o corretor já abriu a transação e rodou `SET LOCAL`); só o `BEGIN ISOLATION LEVEL ...` do jogador é respeitado, nos blocos de compra e pagamento.
- **Banco de correção fora do ar:** resolvido. Uma falha ao abrir a conexão de administração vira `BancoDescartavelIndisponivel`; `CorrigirTentativa` a deixa passar, e o `TentativaController` apaga a tentativa recém-criada (nada fica registrado) e responde 503 `indisponivel` (teste `TentativaSqlTest`). Falha **no meio** de uma correção continua caindo em `erro`.
- **Texto de erro nos dados escondidos:** resolvido para sql-3 e sql-4. O script do jogador roda com a massa já no banco, e o filtro de erros devolvia o nome que o próprio jogador escreveu no SQL quando o erro trazia esse valor (oráculo: `RAISE ... USING ERRCODE` com um valor da massa). Agora o erro sai só com o SQLSTATE (`rodarSemTexto`). Em HEAD o `RAISE` sem `ERRCODE` (P0001) já saía como frase fixa. No `sql-2` o erro do relatório em D2 já mostrava só o SQLSTATE. Em sql-5 o `preparar` também roda com a massa no banco e agora usa `rodarSemTexto` (ENZ-212). O teste `ErrosDoBancoTest` (RAISE no preparar de sql-5) falha se ele voltar a `rodar`.
- **`docs/telas-fase.md`:** a seção "Hoje: SQL e IA sem corretor" já não existe; "Corretores ligados" diz que SQL e IA têm corretor (`config/hello.php`: `corretores[4]` e `corretores[6]`, `CorretorAgentes`). Nada a atualizar sobre IA sem corretor.
- **Conexões:** uma correção abre, no pior caso (sql-4), 1 do administrador + 1 do vigia + 1 do corretor + 5 das compras + 1 do leitor. Num plano gratuito com poucas conexões, o número de correções simultâneas é limitado por isso (candidato ao teste de carga).
- **Tempo da requisição:** a correção chama `set_time_limit(tempo_total + 30 s)`; num servidor web com `max_execution_time` menor e sem permissão para isso, a requisição pode morrer antes do `finally` (a limpeza dos 10 minutos recolhe o esquema).
- **Marcadores do PDO:** como o SQL vai por preparo, `?` e `:nome` soltos no texto do jogador (operador `?` do jsonb, fatia `a[1:n]`) são lidos pelo PDO como parâmetro e dão erro.
- **Reenvio:** o `exemplo` só existe na resposta da primeira correção; um reenvio com a mesma chave devolve `exemplo: null` (não corrige de novo).
- **CI:** o workflow nunca rodou de verdade (sem push). O mesmo passo foi reproduzido localmente: banco novo, dono `CREATEROLE` sem superusuário, `HELLO_EXIGIR_DESCARTAVEL=1`, e os testes de `tests/Feature/BancoDescartavel` passaram; sem banco os testes são pulados com a mensagem, e com `HELLO_EXIGIR_DESCARTAVEL=1` falham.
- **Tempo:** `sql-4` leva uns 8 s (sete rodadas de 20 compras, com 50 ms de espera por `SELECT`).
- **Larastan:** a análise (`--memory-limit=1G`) passa com 0 erros. O erro de `ValidadorDeRoteiro::grafo()` (`$arestas`) que este documento citava não reproduz no código atual.
