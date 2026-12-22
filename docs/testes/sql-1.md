# sql-1 · Modelar pedidos: testes escondidos

Fase 4 · 2005 · SQL. **Uso restrito ao servidor:** estes testes nunca vão para o navegador. O jogador só vê o nome do teste e se passou (`docs/estrutura.md`).

Os nomes abaixo são exatamente os de `docs/tarefas.v2.json` (campo `etapas[].testes[]`). Cada tarefa tem 3 etapas encadeadas, e cada etapa tem testes próprios. Uma etapa só conta como concluída se todos os testes dela e os das etapas anteriores passam.

## Contrato dos testes

```text
Como os testes de SQL funcionam (todos os testes desta tarefa)
- Cada tentativa roda em um esquema próprio do PostgreSQL descartável, com um usuário que só enxerga esse esquema. Comandos têm limite de 5 s, e o servidor aceita no máximo 5 conexões.
- As tabelas clientes (id SERIAL, nome, email) e produtos (id SERIAL, nome, preco NUMERIC(10,2), estoque INT) já existem. O SQL é escrito em PostgreSQL: SERIAL, TIMESTAMP, sem ENGINE, EXPLAIN com Seq Scan e Sort.
- Os testes comparam o resultado e o estado do banco, e não o texto do SQL: soluções diferentes que dão o mesmo resultado passam. Colunas numéricas são comparadas como números, com 2 casas.

```

Total: **10 testes** em 3 etapas.

## Etapa 1 · Ligar as tabelas (funcionar)

Objetivo: Cliente, pedido, produto e item ligados por chaves estrangeiras, com o preço pago guardado no item.

### sql-1-e1-t1 · as três ligações existem

- **Entrada:** consulta ao catálogo (information_schema.table_constraints)
- **Saída esperada:** FOREIGN KEY em pedidos.cliente_id, itens.pedido_id e itens.produto_id
- **O que prova:** O modelo liga mesmo as tabelas; não basta ter colunas com os mesmos nomes.

### sql-1-e1-t2 · pedido de cliente que não existe é recusado

- **Entrada:** INSERT INTO pedidos (cliente_id) VALUES (999)
- **Saída esperada:** erro SQLSTATE 23503 (foreign_key_violation)
- **O que prova:** A integridade referencial protege contra pedido órfão.

### sql-1-e1-t3 · o mesmo produto não entra duas vezes no pedido

- **Entrada:** dois INSERT INTO itens com pedido 1 e produto 7
- **Saída esperada:** o segundo falha com SQLSTATE 23505 (unique_violation)
- **O que prova:** A chave primária composta (pedido_id, produto_id) modela o 'muitos para muitos' sem repetição.

### sql-1-e1-t4 · preço pago não muda quando o produto encarece

- **Entrada:** item do produto 7 gravado com preco 75.00; depois UPDATE produtos SET preco = 99.90 WHERE id = 7
- **Saída esperada:** SELECT preco FROM itens devolve 75.00
- **O que prova:** O preço é cópia gravada no item, e não uma consulta ao produto.

## Etapa 2 · Regras que o banco impõe (borda)

Objetivo: Valores impossíveis são recusados e o padrão faz sentido: quantidade, situação, dinheiro.

### sql-1-e2-t1 · quantidade zero ou negativa é recusada

- **Entrada:** INSERT INTO itens com qtd = 0 e outro com qtd = -2
- **Saída esperada:** os dois falham com SQLSTATE 23514 (check_violation)
- **O que prova:** A regra mora no banco, e não só no formulário.

### sql-1-e2-t2 · situação inicial e situação inválida

- **Entrada:** INSERT INTO pedidos (cliente_id) sem situacao; depois INSERT com situacao = 'perdido'
- **Saída esperada:** o primeiro fica com situacao = 'aberto' e criado_em preenchido; o segundo falha com 23514
- **O que prova:** DEFAULT e CHECK funcionam juntos, e criado_em nasce sozinho.

### sql-1-e2-t3 · dinheiro não perde centavo

- **Entrada:** três itens de preco 0.10 em pedidos diferentes, depois SELECT SUM(qtd * preco) e um INSERT com preco 19.999
- **Saída esperada:** soma = 0.30 exato; o preço 19.999 fica gravado como 20.00
- **O que prova:** NUMERIC(10,2) é exato; FLOAT somaria 0.30000000000000004.

## Etapa 3 · Apagar com segurança e índices (endurecer)

Objetivo: Apagar não deixa lixo nem destrói histórico, e as chaves estrangeiras têm índice.

### sql-1-e3-t1 · cliente com pedido não pode ser apagado

- **Entrada:** DELETE FROM clientes WHERE id = 1 (cliente que tem pedido)
- **Saída esperada:** erro SQLSTATE 23503, e o cliente continua lá
- **O que prova:** O histórico de vendas não some quando alguém apaga o cadastro.

### sql-1-e3-t2 · apagar o pedido apaga os itens dele

- **Entrada:** DELETE FROM pedidos WHERE id = 1 (3 itens); outro pedido tem 2 itens
- **Saída esperada:** itens do pedido 1: 0 linhas; itens do outro pedido: 2 linhas
- **O que prova:** ON DELETE CASCADE só no lado certo e só no necessário.

### sql-1-e3-t3 · chaves estrangeiras têm índice

- **Entrada:** consulta a pg_indexes
- **Saída esperada:** existe índice com cliente_id como primeira coluna em pedidos e com produto_id como primeira coluna em itens
- **O que prova:** O PostgreSQL não cria índice para a chave estrangeira. Sem ele, o relatório por cliente lê a tabela toda.

## Solução de referência

Aprovada em todos os testes acima (é com ela que se confere o corretor). Nunca vai para o navegador.

```sql
CREATE TABLE pedidos (
  id         SERIAL PRIMARY KEY,
  cliente_id INT NOT NULL REFERENCES clientes (id),
  situacao   VARCHAR(10) NOT NULL DEFAULT 'aberto'
             CHECK (situacao IN ('aberto', 'pago', 'enviado', 'cancelado')),
  criado_em  TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE itens (
  pedido_id  INT NOT NULL REFERENCES pedidos (id) ON DELETE CASCADE,
  produto_id INT NOT NULL REFERENCES produtos (id),
  qtd        INT NOT NULL CHECK (qtd > 0),
  preco      NUMERIC(10,2) NOT NULL CHECK (preco >= 0),
  PRIMARY KEY (pedido_id, produto_id)
);

CREATE INDEX idx_pedidos_cliente ON pedidos (cliente_id);
CREATE INDEX idx_itens_produto   ON itens (produto_id);
```
