# BancoDescartavel

Cria, usa e apaga o banco de cada tentativa da fase de SQL. Visão geral, limites, ataques e pendências em `docs/sql.md`.

| Classe | Papel |
| --- | --- |
| `Servidor` | Conexão de administração com o banco descartável (só cria e apaga esquemas e roles) |
| `Esquema` | Esquema e role de uma tentativa; limpeza dos que têm mais de 10 minutos |
| `Vigia` + `trabalhador.php` | Segunda conexão (processo à parte) que cancela o que passa de 5 s; também as conexões das corridas |
| `ExecutorSql` | Roda o SQL do jogador numa transação, com SET LOCAL e limite de linhas |
| `DivisorDeComandos` | Divide o script em comandos e em blocos (`-- preparar`, `-- compra`...) |
| `PlanoDeConsulta` | Interpreta o EXPLAIN (Seq Scan, Index Scan, Sort, páginas lidas) |
| `Massas` | Dados de cada tarefa (D2 a D5c) |
| `CorretorSql` + `Testes/TestesSql1..5` | Corretor da fase 4 e os testes escondidos |
| `Concorrencia` | Compras e pagamentos em 5 conexões de verdade |

O módulo nunca usa a conexão do jogo (há um teste que confere o código-fonte).
