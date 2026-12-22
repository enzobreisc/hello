# sql-4 · Venda em dobro: testes escondidos

Fase 4 · 2005 · SQL. **Uso restrito ao servidor:** estes testes nunca vão para o navegador. O jogador só vê o nome do teste e se passou (`docs/estrutura.md`).

Os nomes abaixo são exatamente os de `docs/tarefas.v2.json` (campo `etapas[].testes[]`). Cada tarefa tem 3 etapas encadeadas, e cada etapa tem testes próprios. Uma etapa só conta como concluída se todos os testes dela e os das etapas anteriores passam.

## Contrato dos testes

```text
Como os testes de SQL funcionam (todos os testes desta tarefa)
- Cada tentativa roda em um esquema próprio do PostgreSQL descartável, com um usuário que só enxerga esse esquema. Comandos têm limite de 5 s, e o servidor aceita no máximo 5 conexões.
- As tabelas clientes (id SERIAL, nome, email) e produtos (id SERIAL, nome, preco NUMERIC(10,2), estoque INT) já existem. O SQL é escrito em PostgreSQL: SERIAL, TIMESTAMP, sem ENGINE, EXPLAIN com Seq Scan e Sort.
- Os testes comparam o resultado e o estado do banco, e não o texto do SQL: soluções diferentes que dão o mesmo resultado passam. Colunas numéricas são comparadas como números, com 2 casas.

Contrato do corretor (valem para todos os testes desta tarefa)
- O bloco '-- preparar' roda uma vez, como administrador. O bloco '-- compra' roda uma vez por tentativa de compra, em uma conexão própria, dentro de uma transação aberta pelo corretor.
- O corretor abre 5 conexões e dispara 20 compras; depois de cada SELECT do bloco '-- compra' ele espera 50 ms, para a corrida aparecer sempre.
- Se um SELECT devolver estoque menor que :qtd ou nenhuma linha, ou um UPDATE afetar 0 linhas, o corretor faz ROLLBACK e conta a compra como recusada. Qualquer erro SQL (23xxx, 40001, 40P01) também ROLLBACK e recusada. Se nada disso acontecer, COMMIT e confirmada.
Massa D4: clientes 1 a 20; produto 7 (preco 75.00) e produto 8; pedidos 901 a 920 abertos, um por cliente.
```

Total: **10 testes** em 3 etapas.

## Etapa 1 · Uma unidade, uma venda (funcionar)

Objetivo: Com 1 unidade em estoque e 20 compras em 5 conexões, só uma vence.

### sql-4-e1-t1 · uma venda confirmada em vinte tentativas

- **Entrada:** estoque do produto 7 = 1; 20 compras (:qtd = 1), 5 conexões
- **Saída esperada:** 1 confirmada e 19 recusadas
- **O que prova:** O erro da corrida some: as demais conexões esperam e leem o valor novo.

### sql-4-e1-t2 · estoque final zero

- **Entrada:** mesmo cenário
- **Saída esperada:** SELECT estoque FROM produtos WHERE id = 7 devolve 0
- **O que prova:** Uma baixa só, nem negativa nem esquecida.

### sql-4-e1-t3 · as recusadas não deixam rastro

- **Entrada:** mesmo cenário
- **Saída esperada:** SELECT COUNT(*) FROM itens WHERE produto_id = 7 devolve 1
- **O que prova:** ROLLBACK desfaz o que a compra recusada tinha feito.

## Etapa 2 · Estoques e pedidos fora do comum (borda)

Objetivo: Estoque maior que 1, quantidade maior que o estoque, produto que não existe e leitura durante a corrida.

### sql-4-e2-t1 · três unidades, vinte compras

- **Entrada:** estoque = 3; 20 compras (:qtd = 1), 5 conexões
- **Saída esperada:** 3 confirmadas, 17 recusadas, estoque final 0, 3 itens
- **O que prova:** O número de vendas é igual ao estoque, e não 1 por produto.

### sql-4-e2-t2 · o estoque nunca aparece negativo

- **Entrada:** estoque = 3; durante as 20 compras, outra conexão lê o estoque a cada 10 ms
- **Saída esperada:** nenhuma leitura abaixo de 0
- **O que prova:** Nem de passagem: o valor negativo nunca foi gravado.

### sql-4-e2-t3 · quantidade maior que o estoque

- **Entrada:** estoque = 1; uma compra com :qtd = 2
- **Saída esperada:** recusada; estoque continua 1; nenhum item
- **O que prova:** A conferência é estoque >= :qtd, não estoque > 0.

### sql-4-e2-t4 · produto que não existe

- **Entrada:** compra com :produto = 9999
- **Saída esperada:** recusada sem erro de execução do corretor; nenhum item gravado
- **O que prova:** A consulta sem linhas é uma recusa, e não uma exceção.

## Etapa 3 · Defesa em profundidade (endurecer)

Objetivo: O banco recusa estoque negativo sozinho, o clique duplo vale uma vez e o resultado não depende de sorte.

### sql-4-e3-t1 · trava de segurança no banco

- **Entrada:** depois do bloco '-- preparar': UPDATE produtos SET estoque = -1 WHERE id = 7
- **Saída esperada:** erro SQLSTATE 23514 (check_violation)
- **O que prova:** Se alguém esquecer a regra no futuro, o banco ainda protege.

### sql-4-e3-t2 · clique duplo conta uma vez

- **Entrada:** estoque = 5; a mesma compra (pedido 901, produto 7) enviada 2 vezes ao mesmo tempo
- **Saída esperada:** 1 confirmada e 1 recusada; estoque final 4; 1 item do pedido 901
- **O que prova:** A chave primária de itens e o ROLLBACK somam: a segunda compra do mesmo pedido não baixa estoque.

### sql-4-e3-t3 · o resultado se repete

- **Entrada:** o cenário da etapa 1 repetido 3 vezes, com a massa restaurada a cada vez
- **Saída esperada:** em todas: 1 confirmada, estoque final 0
- **O que prova:** Sem sorte nem horário: funciona sempre, não só quando as conexões chegam em certa ordem.

## Solução de referência

Aprovada em todos os testes acima (é com ela que se confere o corretor). Nunca vai para o navegador.

```sql
-- preparar (roda uma vez)
ALTER TABLE produtos
  ADD CONSTRAINT estoque_nao_negativo CHECK (estoque >= 0);

-- compra(:pedido, :produto, :qtd)
BEGIN;

SELECT estoque FROM produtos
WHERE id = :produto
FOR UPDATE;

UPDATE produtos
SET estoque = estoque - :qtd
WHERE id = :produto AND estoque >= :qtd;

INSERT INTO itens (pedido_id, produto_id, qtd, preco)
SELECT :pedido, id, :qtd, preco
FROM produtos WHERE id = :produto;

COMMIT;
```
