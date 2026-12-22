# sql-5 · Desafio: a liquidação do Dia dos Namorados: testes escondidos

Fase 4 · 2005 · SQL · DESAFIO DE FASE (chefe). **Uso restrito ao servidor:** estes testes nunca vão para o navegador. O jogador só vê o nome do teste e se passou (`docs/estrutura.md`).

Os nomes abaixo são exatamente os de `docs/tarefas.v2.json` (campo `etapas[].testes[]`). Cada tarefa tem 3 etapas encadeadas, e cada etapa tem testes próprios. Uma etapa só conta como concluída se todos os testes dela e os das etapas anteriores passam.

## Contrato dos testes

```text
Como os testes de SQL funcionam (todos os testes desta tarefa)
- Cada tentativa roda em um esquema próprio do PostgreSQL descartável, com um usuário que só enxerga esse esquema. Comandos têm limite de 5 s, e o servidor aceita no máximo 5 conexões.
- As tabelas clientes (id SERIAL, nome, email) e produtos (id SERIAL, nome, preco NUMERIC(10,2), estoque INT) já existem. O SQL é escrito em PostgreSQL: SERIAL, TIMESTAMP, sem ENGINE, EXPLAIN com Seq Scan e Sort.
- Os testes comparam o resultado e o estado do banco, e não o texto do SQL: soluções diferentes que dão o mesmo resultado passam. Colunas numéricas são comparadas como números, com 2 casas.

Massa de dados D5 (usada nos testes desta tarefa)
clientes: 1 Ana, 2 Bruno, 3 Célia, 4 Davi
pedidos e itens (pedido, cliente, situação, criado_em: produto x qtd x preço):
  201 Ana(1)   enviado    2005-06-01 00:00:00   1x2x50.00, 2x1x62.50          (total 162.50)
  202 Ana(1)   aberto     2005-06-12 18:00:00   3x2x25.00                     (total 50.00)
  203 Bruno(2) aberto     2005-06-30 23:59:59   4x10x2.40                     (total 24.00)
  204 Bruno(2) aberto     2005-07-01 00:00:00   1x1x50.00                     (fora)
  205 Bruno(2) aberto     2005-05-31 23:59:59   1x1x50.00                     (fora)
  206 Célia(3) cancelado  2005-06-15 10:00:00   1x4x50.00                     (cancelado)
  207 Davi(4)  pago       2005-06-20 12:00:00   2x2x62.50                     (total 125.00)
pagamentos (id, pedido, parcela, forma, valor, vencimento, pago_em):
  1  201 1 boleto 81.25 2005-06-10 2005-06-02 09:00:00
  2  201 2 boleto 81.25 2005-07-02 (não pago)
  3  202 1 cartao 50.00 2005-06-12 2005-06-12 18:01:00
  4  207 1 boleto 125.00 2005-06-25 2005-06-21 11:00:00
Massa D5b (consulta quente): 50.000 pagamentos, 500 deles com pago_em nulo (1%), vencimentos de 2005-01-01 a 2005-12-31, ANALYZE antes do EXPLAIN.
Contrato da concorrência: parecido com o do sql-4 (5 conexões, 20 tentativas, espera de 50 ms depois de cada SELECT, erro SQL = recusada com ROLLBACK). No bloco '-- pagar(:pagamento)', só a PRIMEIRA instrução é a guarda: se ela afetar 0 linhas, a tentativa é recusada e o corretor dá ROLLBACK; as seguintes podem afetar 0 linhas sem problema (pagar a parcela 1 não quita o pedido).
Massa D5c (banco à parte, e não a D5): pedido 210 (Bruno, 'aberto', 2005-06-18 10:00:00) com 1 item de 100.00 e dois boletos: pagamento 5 (parcela 1, 50.00, vencimento 2005-06-25) e pagamento 6 (parcela 2, 50.00, vencimento 2005-07-25), ambos sem pago_em.
```

Total: **10 testes** em 3 etapas.

## Etapa 1 · Montar as quatro peças (funcionar)

Objetivo: Tabela de pagamentos correta, relatório de devedores certo na massa D5 e um pagamento válido em 20 tentativas.

### sql-5-e1-t1 · tabela de pagamentos ligada e com regras

- **Entrada:** catálogo: constraints de pagamentos; INSERT com pedido_id = 999; INSERT com forma = 'pix'; INSERT com valor = 0
- **Saída esperada:** FK para pedidos; os três INSERTs falham (23503, 23514, 23514)
- **O que prova:** A modelagem da tarefa 1 aplicada a um conceito novo.

### sql-5-e1-t2 · relatório de quem está devendo

- **Entrada:** massa D5 e o relatório do bloco '-- relatorio'
- **Saída esperada:** Ana 2 212.50 131.25 81.25; Bruno 1 24.00 0.00 24.00 (nessa ordem)
- **O que prova:** Junção, soma e filtro de mês funcionando juntos.

### sql-5-e1-t3 · um pagamento vale em vinte tentativas

- **Entrada:** massa D5c; 20 tentativas de pagar o boleto 5, 5 conexões
- **Saída esperada:** 1 confirmada e 19 recusadas; pagamentos.pago_em do boleto 5 preenchido uma vez
- **O que prova:** A concorrência da tarefa 4 em outro cenário.

## Etapa 2 · Bordas de data e de dinheiro (borda)

Objetivo: Quem é de junho, quem não é, pagamento parcial e boleto que não existe.

### sql-5-e2-t1 · limites de junho

- **Entrada:** D5: pedido 203 em 2005-06-30 23:59:59, pedidos 204 (07-01 00:00:00) e 205 (05-31 23:59:59)
- **Saída esperada:** 203 dentro (Bruno 24.00); 204 e 205 fora
- **O que prova:** Início fechado e fim aberto, de novo.

### sql-5-e2-t2 · pedido cancelado e pedido quitado não aparecem

- **Entrada:** D5: pedido 206 (cancelado) e 207 (pago, devendo 0)
- **Saída esperada:** Célia e Davi ausentes do relatório
- **O que prova:** O HAVING mantém só devedores; cancelado nem entra na conta.

### sql-5-e2-t3 · pagamento parcial

- **Entrada:** D5: pedido 201 com uma parcela paga e outra não
- **Saída esperada:** Ana pago = 131.25 (e não 212.50 nem 81.25 em dobro); devendo = 81.25
- **O que prova:** A soma usa só os pagamentos com pago_em preenchido.

### sql-5-e2-t4 · boleto que não existe

- **Entrada:** pagar(:pagamento = 9999)
- **Saída esperada:** recusada (a primeira instrução não afeta nenhuma linha); nenhum pedido muda
- **O que prova:** A guarda sem linha vira recusa e rollback.

## Etapa 3 · Escala e concorrência (endurecer)

Objetivo: Sem multiplicar dinheiro, sem ler a tabela inteira e sem registrar pagamento em dobro.

### sql-5-e3-t1 · sem dinheiro em dobro

- **Entrada:** D5: pedido 201 tem 2 itens e 2 parcelas
- **Saída esperada:** total da Ana = 212.50, e não 375.00 (a junção ingênua multiplica 2 itens x 2 parcelas)
- **O que prova:** Cada lista é somada por pedido antes da junção.

### sql-5-e3-t2 · a cobrança lê pouco

- **Entrada:** EXPLAIN (FORMAT JSON) da consulta dos boletos vencidos na massa D5b
- **Saída esperada:** sem Seq Scan e sem Sort; o índice usado é parcial (indpred com 'pago_em IS NULL')
- **O que prova:** Só 1% da tabela interessa à cobrança: índice só delas.

### sql-5-e3-t3 · o pedido só quita quando todas as parcelas foram pagas

- **Entrada:** massa D5c: pagar o boleto 5 (20 tentativas, 5 conexões) e verificar o pedido 210; depois pagar o boleto 6 (20 tentativas, 5 conexões) e verificar de novo
- **Saída esperada:** depois do boleto 5: pedido 210 continua 'aberto' e há 1 pagamento confirmado; depois do boleto 6: pedido 210 'pago', e o boleto 6 foi confirmado uma vez só
- **O que prova:** A situação do pedido segue o dinheiro que entrou, e não o número de avisos que chegaram.

## Solução de referência

Aprovada em todos os testes acima (é com ela que se confere o corretor). Nunca vai para o navegador.

```sql
-- preparar (roda uma vez)
CREATE TABLE pagamentos (
  id         SERIAL PRIMARY KEY,
  pedido_id  INT NOT NULL REFERENCES pedidos (id) ON DELETE CASCADE,
  parcela    INT NOT NULL CHECK (parcela > 0),
  forma      VARCHAR(10) NOT NULL CHECK (forma IN ('boleto', 'cartao')),
  valor      NUMERIC(10,2) NOT NULL CHECK (valor > 0),
  vencimento DATE NOT NULL,
  pago_em    TIMESTAMP,
  UNIQUE (pedido_id, parcela)
);

CREATE INDEX idx_pagamentos_pendentes
  ON pagamentos (vencimento)
  WHERE pago_em IS NULL;

-- relatorio: quem está devendo em junho de 2005
SELECT c.nome,
       COUNT(*) AS pedidos,
       SUM(t.total) AS total,
       SUM(COALESCE(g.pago, 0.00)) AS pago,
       SUM(t.total - COALESCE(g.pago, 0.00)) AS devendo
FROM clientes c
JOIN pedidos p ON p.cliente_id = c.id
              AND p.criado_em >= '2005-06-01'
              AND p.criado_em <  '2005-07-01'
              AND p.situacao <> 'cancelado'
JOIN (SELECT pedido_id, SUM(qtd * preco) AS total
      FROM itens GROUP BY pedido_id) t ON t.pedido_id = p.id
LEFT JOIN (SELECT pedido_id, SUM(valor) AS pago
           FROM pagamentos
           WHERE pago_em IS NOT NULL
           GROUP BY pedido_id) g ON g.pedido_id = p.id
GROUP BY c.id, c.nome
HAVING SUM(t.total - COALESCE(g.pago, 0.00)) > 0
ORDER BY devendo DESC, c.nome;

-- consulta quente: boletos vencidos e não pagos
EXPLAIN
SELECT id, pedido_id, vencimento
FROM pagamentos
WHERE pago_em IS NULL AND vencimento < DATE '2005-06-13'
ORDER BY vencimento
LIMIT 20;

-- pagar(:pagamento)
BEGIN;

UPDATE pagamentos SET pago_em = now()
WHERE id = :pagamento AND pago_em IS NULL;

UPDATE pedidos SET situacao = 'pago'
WHERE id = (SELECT pedido_id FROM pagamentos WHERE id = :pagamento)
  AND situacao = 'aberto'
  AND (SELECT COALESCE(SUM(valor), 0) FROM pagamentos
       WHERE pedido_id = pedidos.id AND pago_em IS NOT NULL)
      >= (SELECT SUM(qtd * preco) FROM itens
          WHERE pedido_id = pedidos.id);

COMMIT;
```
