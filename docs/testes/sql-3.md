# sql-3 · A consulta lenta: testes escondidos

Fase 4 · 2005 · SQL. **Uso restrito ao servidor:** estes testes nunca vão para o navegador. O jogador só vê o nome do teste e se passou (`docs/estrutura.md`).

Os nomes abaixo são exatamente os de `docs/tarefas.v2.json` (campo `etapas[].testes[]`). Cada tarefa tem 3 etapas encadeadas, e cada etapa tem testes próprios. Uma etapa só conta como concluída se todos os testes dela e os das etapas anteriores passam.

## Contrato dos testes

```text
Como os testes de SQL funcionam (todos os testes desta tarefa)
- Cada tentativa roda em um esquema próprio do PostgreSQL descartável, com um usuário que só enxerga esse esquema. Comandos têm limite de 5 s, e o servidor aceita no máximo 5 conexões.
- As tabelas clientes (id SERIAL, nome, email) e produtos (id SERIAL, nome, preco NUMERIC(10,2), estoque INT) já existem. O SQL é escrito em PostgreSQL: SERIAL, TIMESTAMP, sem ENGINE, EXPLAIN com Seq Scan e Sort.
- Os testes comparam o resultado e o estado do banco, e não o texto do SQL: soluções diferentes que dão o mesmo resultado passam. Colunas numéricas são comparadas como números, com 2 casas.

Massa de dados D3 (usada nos testes desta tarefa; ANALYZE é executado antes de cada EXPLAIN)
INSERT INTO pedidos (cliente_id, situacao, criado_em)
SELECT 1 + (g * 7919) % 2000,
       CASE WHEN g % 50 = 0 THEN 'aberto'      -- 1.000 linhas, 2% da tabela
            WHEN g % 12 = 0 THEN 'cancelado'
            WHEN g % 3  = 0 THEN 'enviado'
            ELSE 'pago' END,
       TIMESTAMP '2004-01-01 00:00:00' + ((g * 7919) % 63072000) * INTERVAL '1 second'
FROM generate_series(1, 50000) AS g;
ANALYZE pedidos;
```

Total: **9 testes** em 3 etapas.

## Etapa 1 · Fazer o plano usar índice (funcionar)

Objetivo: O plano da lista de abertos deixa de ter Seq Scan e Sort, e o resultado continua o mesmo.

### sql-3-e1-t1 · o plano usa um índice

- **Entrada:** EXPLAIN (FORMAT JSON) da consulta de abertos na massa D3
- **Saída esperada:** nenhum nó 'Seq Scan' sobre pedidos; há um nó 'Index Scan' ou 'Bitmap Heap Scan'
- **O que prova:** O índice foi criado e o planejador o escolheu.

### sql-3-e1-t2 · o plano não tem Sort

- **Entrada:** mesmo plano
- **Saída esperada:** nenhum nó 'Sort'
- **O que prova:** O índice entrega a ordem de criado_em; ordenar à parte seria trabalho perdido.

### sql-3-e1-t3 · o resultado não mudou

- **Entrada:** a consulta de abertos executada com e sem índice (SET enable_indexscan = off para a comparação)
- **Saída esperada:** as mesmas 20 linhas (id, criado_em), na mesma ordem
- **O que prova:** Otimizar não pode mudar a resposta.

## Etapa 2 · Outras telas, outras consultas (borda)

Objetivo: Ordem invertida, página 3 e pedidos de um cliente também ficam sem Seq Scan nem Sort.

### sql-3-e2-t1 · mais recentes primeiro

- **Entrada:** SELECT id, criado_em FROM pedidos WHERE situacao = 'aberto' ORDER BY criado_em DESC LIMIT 20
- **Saída esperada:** sem Seq Scan e sem Sort (o índice é lido de trás para frente)
- **O que prova:** O mesmo índice atende as duas direções; não é preciso um índice para cada ORDER BY.

### sql-3-e2-t2 · terceira página

- **Entrada:** a consulta de abertos com LIMIT 20 OFFSET 40
- **Saída esperada:** sem Seq Scan e sem Sort; as linhas 41 a 60 batem com o gabarito
- **O que prova:** O índice também ajuda quando o banco precisa pular linhas.

### sql-3-e2-t3 · pedidos de um cliente

- **Entrada:** WHERE cliente_id = 77 ORDER BY criado_em DESC LIMIT 20 (cliente de 25 pedidos)
- **Saída esperada:** sem Seq Scan e sem Sort
- **O que prova:** Outra consulta quente pede outro índice: cliente_id primeiro, criado_em depois.

## Etapa 3 · Índice pequeno e barato (endurecer)

Objetivo: O índice dos abertos só guarda abertos, a escrita não paga por índices demais e a leitura toca poucas páginas.

### sql-3-e3-t1 · índice parcial dos abertos

- **Entrada:** pg_index.indpred do índice usado pela consulta de abertos
- **Saída esperada:** o índice tem predicado (WHERE) e seu tamanho é menor que 1/10 do índice completo (situacao, criado_em)
- **O que prova:** Índice parcial: só as 1.000 linhas que a tela consulta, em vez das 50.000.

### sql-3-e3-t2 · no máximo 3 índices novos

- **Entrada:** contagem de índices em pedidos além da chave primária
- **Saída esperada:** 3 ou menos
- **O que prova:** Cada índice a mais deixa o INSERT e o UPDATE mais lentos.

### sql-3-e3-t3 · poucas páginas lidas

- **Entrada:** EXPLAIN (ANALYZE, BUFFERS) da consulta de abertos
- **Saída esperada:** shared hit + read menor ou igual a 40 páginas (uma varredura da tabela leria mais de 300)
- **O que prova:** A leitura é realmente curta, e não só o plano bonito.

## Solução de referência

Aprovada em todos os testes acima (é com ela que se confere o corretor). Nunca vai para o navegador.

```sql
CREATE INDEX idx_pedidos_abertos
  ON pedidos (criado_em)
  WHERE situacao = 'aberto';

CREATE INDEX idx_pedidos_cliente
  ON pedidos (cliente_id, criado_em);

EXPLAIN
SELECT id, criado_em
FROM pedidos
WHERE situacao = 'aberto'
ORDER BY criado_em
LIMIT 20;
```
