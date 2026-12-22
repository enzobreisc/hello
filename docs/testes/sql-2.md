# sql-2 · Relatório de março: testes escondidos

Fase 4 · 2005 · SQL. **Uso restrito ao servidor:** estes testes nunca vão para o navegador. O jogador só vê o nome do teste e se passou (`docs/estrutura.md`).

Os nomes abaixo são exatamente os de `docs/tarefas.v2.json` (campo `etapas[].testes[]`). Cada tarefa tem 3 etapas encadeadas, e cada etapa tem testes próprios. Uma etapa só conta como concluída se todos os testes dela e os das etapas anteriores passam.

## Contrato dos testes

```text
Como os testes de SQL funcionam (todos os testes desta tarefa)
- Cada tentativa roda em um esquema próprio do PostgreSQL descartável, com um usuário que só enxerga esse esquema. Comandos têm limite de 5 s, e o servidor aceita no máximo 5 conexões.
- As tabelas clientes (id SERIAL, nome, email) e produtos (id SERIAL, nome, preco NUMERIC(10,2), estoque INT) já existem. O SQL é escrito em PostgreSQL: SERIAL, TIMESTAMP, sem ENGINE, EXPLAIN com Seq Scan e Sort.
- Os testes comparam o resultado e o estado do banco, e não o texto do SQL: soluções diferentes que dão o mesmo resultado passam. Colunas numéricas são comparadas como números, com 2 casas.

Massa de dados D2 (usada nos testes desta tarefa)
clientes: 1 Ana, 2 Bruno, 3 Célia, 4 Davi, 5 Elisa, 6 Fred, 7 Ana (homônima)
pedidos e itens (pedido, cliente, situação, criado_em: item = produto x qtd x preço):
  101 Ana(1)   pago       2005-03-02 10:00:00   1x2x50.00, 2x1x62.50
  102 Ana(1)   enviado    2005-03-31 23:59:59   1x1x50.00, 3x4x25.00
  103 Ana(1)   pago       2005-04-01 00:00:00   1x10x50.00
  104 Ana(1)   pago       2005-02-28 23:59:59   3x2x40.00
  105 Bruno(2) aberto     2005-03-01 00:00:00   2x3x62.50, 4x1x2.40
  106 Célia(3) pago       2005-03-15 12:00:00   3x3x25.00
  107 Elisa(5) cancelado  2005-03-10 09:30:00   1x2x50.00
  108 Fred(6)  pago       2005-04-10 08:00:00   2x1x62.50
  109 Ana(7)   pago       2005-03-20 14:00:00   4x5x2.00
```

Total: **10 testes** em 3 etapas.

## Etapa 1 · Total por cliente (funcionar)

Objetivo: Nome, pedidos e total por cliente, do maior para o menor, sem contar pedido em dobro.

### sql-2-e1-t1 · total por cliente

- **Entrada:** massa D2 inteira, conferindo só as linhas de quem comprou em março (as linhas com 0.00 são tema da etapa 3)
- **Saída esperada:** as linhas 'Ana 2 312.50', 'Bruno 1 189.90' e 'Célia 1 75.00' existem com esses valores (a segunda Ana, 1 pedido e 10.00, também)
- **O que prova:** A soma qtd x preço está certa nas linhas com vários itens.

### sql-2-e1-t2 · pedido com vários itens conta uma vez

- **Entrada:** D2: o pedido 101 tem 2 itens e o 102 tem 2 itens
- **Saída esperada:** Ana: pedidos = 2 (e não 4)
- **O que prova:** COUNT(*) conta linhas de item; COUNT(DISTINCT p.id) conta pedidos.

### sql-2-e1-t3 · do maior para o menor

- **Entrada:** mesma massa
- **Saída esperada:** a coluna total nunca cresce de uma linha para a próxima (312.50, 189.90, 75.00, 10.00 e depois os zeros)
- **O que prova:** ORDER BY total DESC; a consulta inicial ordenava do menor para o maior.

## Etapa 2 · Bordas do mês (borda)

Objetivo: O último segundo de março entra, a meia-noite de abril não; cancelados e homônimos.

### sql-2-e2-t1 · o último segundo de março entra

- **Entrada:** D2: pedido 102 em 2005-03-31 23:59:59
- **Saída esperada:** o pedido 102 está nos 2 pedidos e nos 312.50 da Ana
- **O que prova:** BETWEEN '2005-03-01' AND '2005-03-31' termina às 00:00:00 do dia 31 e perde o dia quase inteiro.

### sql-2-e2-t2 · a meia-noite de abril e o fim de fevereiro ficam fora

- **Entrada:** D2: pedidos 103 (2005-04-01 00:00:00) e 104 (2005-02-28 23:59:59); o 105 é de 2005-03-01 00:00:00
- **Saída esperada:** 103 e 104 fora; 105 dentro (Bruno 189.90)
- **O que prova:** Início fechado e fim aberto: >= '2005-03-01' e < '2005-04-01'.

### sql-2-e2-t3 · pedido cancelado não conta

- **Entrada:** D2: pedido 107 (Elisa, cancelado, março)
- **Saída esperada:** Elisa não tem pedidos nem total no mês
- **O que prova:** O filtro de situação faz parte da regra do negócio.

### sql-2-e2-t4 · clientes homônimos ficam separados

- **Entrada:** D2: dois clientes chamados Ana (ids 1 e 7)
- **Saída esperada:** duas linhas Ana: 2 pedidos 312.50 e 1 pedido 10.00
- **O que prova:** GROUP BY c.nome junta pessoas diferentes; é preciso agrupar por c.id também.

## Etapa 3 · Quem não comprou aparece (endurecer)

Objetivo: Clientes sem pedido no mês entram com zero, e a ordem é completa e estável.

### sql-2-e3-t1 · cliente sem compra aparece com zero

- **Entrada:** D2: Davi nunca comprou
- **Saída esperada:** linha Davi 0 0.00
- **O que prova:** LEFT JOIN mais COALESCE para que o total NULL vire 0.00.

### sql-2-e3-t2 · compra só em abril aparece com zero em março

- **Entrada:** D2: Fred tem pedido só em 2005-04-10
- **Saída esperada:** linha Fred 0 0.00
- **O que prova:** Se o filtro de data fica no WHERE, Fred some, e o LEFT JOIN vira um JOIN comum. Tem de estar no ON.

### sql-2-e3-t3 · empate de total ordena pelo nome

- **Entrada:** D2: Davi, Elisa e Fred com total 0.00
- **Saída esperada:** ordem final: Ana 312.50, Bruno 189.90, Célia 75.00, Ana 10.00, Davi 0.00, Elisa 0.00, Fred 0.00
- **O que prova:** A ordem completa não depende da sorte do banco.

## Solução de referência

Aprovada em todos os testes acima (é com ela que se confere o corretor). Nunca vai para o navegador.

```sql
SELECT c.nome,
       COUNT(DISTINCT p.id) AS pedidos,
       COALESCE(SUM(i.qtd * i.preco), 0.00) AS total
FROM clientes c
LEFT JOIN pedidos p ON p.cliente_id = c.id
                   AND p.criado_em >= '2005-03-01'
                   AND p.criado_em <  '2005-04-01'
                   AND p.situacao <> 'cancelado'
LEFT JOIN itens i ON i.pedido_id = p.id
GROUP BY c.id, c.nome
ORDER BY total DESC, c.nome;
```
