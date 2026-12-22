<?php

namespace App\BancoDescartavel;

/**
 * Os dados de cada tarefa (D2 a D5c de docs/testes/sql-*.md). Tudo é criado pela conexão do role
 * da tentativa, então as tabelas são do jogador: ele pode alterá-las e indexá-las.
 */
final class Massas
{
    /** clientes (vazia) e produtos (1 a 40, de 11.00 a 50.00; estoque 10). */
    public static function base(Ambiente $a): void
    {
        $a->executar('CREATE TABLE clientes (id SERIAL PRIMARY KEY, nome VARCHAR(100) NOT NULL, email VARCHAR(100))');
        $a->executar('CREATE TABLE produtos (id SERIAL PRIMARY KEY, nome VARCHAR(100) NOT NULL, preco NUMERIC(10,2) NOT NULL, estoque INT NOT NULL DEFAULT 0)');
        $a->executar("INSERT INTO produtos (id, nome, preco, estoque) SELECT g, 'Produto ' || g, 10 + g, 10 FROM generate_series(1, 40) g");
        $a->executar("SELECT setval(pg_get_serial_sequence('produtos', 'id'), 40)");
    }

    /** @param list<string> $nomes o id é a posição, a partir de 1 */
    public static function clientes(Ambiente $a, array $nomes): void
    {
        foreach ($nomes as $i => $nome) {
            $a->executar('INSERT INTO clientes (id, nome, email) VALUES (?, ?, ?)', [$i + 1, $nome, mb_strtolower($nome).($i + 1).'@exemplo.com.br']);
        }
        $a->executar("SELECT setval(pg_get_serial_sequence('clientes', 'id'), ?)", [count($nomes)]);
    }

    /** O modelo de referência (a solução do sql-1), para as tarefas que já o têm pronto. */
    public static function modeloDePedidos(Ambiente $a, bool $comChaveNosItens = true): void
    {
        $a->executar("CREATE TABLE pedidos (
            id SERIAL PRIMARY KEY, cliente_id INT NOT NULL REFERENCES clientes (id),
            situacao VARCHAR(10) NOT NULL DEFAULT 'aberto' CHECK (situacao IN ('aberto', 'pago', 'enviado', 'cancelado')),
            criado_em TIMESTAMP NOT NULL DEFAULT now())");
        $a->executar('CREATE TABLE itens (
            pedido_id INT NOT NULL REFERENCES pedidos (id) ON DELETE CASCADE, produto_id INT NOT NULL REFERENCES produtos (id),
            qtd INT NOT NULL CHECK (qtd > 0), preco NUMERIC(10,2) NOT NULL CHECK (preco >= 0),
            PRIMARY KEY (pedido_id, produto_id))');
    }

    /**
     * @param  list<array{0: int, 1: int, 2: string, 3: string, 4: list<array{0: int, 1: int, 2: float}>}>  $pedidos  id, cliente, situação, data, itens (produto, qtd, preço)
     */
    public static function pedidos(Ambiente $a, array $pedidos): void
    {
        foreach ($pedidos as [$id, $cliente, $situacao, $data, $itens]) {
            $a->executar('INSERT INTO pedidos (id, cliente_id, situacao, criado_em) VALUES (?, ?, ?, ?)', [$id, $cliente, $situacao, $data]);
            foreach ($itens as [$produto, $qtd, $preco]) {
                $a->executar('INSERT INTO itens (pedido_id, produto_id, qtd, preco) VALUES (?, ?, ?, ?)', [$id, $produto, $qtd, number_format($preco, 2, '.', '')]);
            }
        }
        $a->executar("SELECT setval(pg_get_serial_sequence('pedidos', 'id'), (SELECT max(id) FROM pedidos))");
    }

    /** D2: o mês de março de 2005 com todas as bordas. */
    public static function d2(Ambiente $a): void
    {
        self::clientes($a, ['Ana', 'Bruno', 'Célia', 'Davi', 'Elisa', 'Fred', 'Ana']);
        self::pedidos($a, [
            [101, 1, 'pago', '2005-03-02 10:00:00', [[1, 2, 50.00], [2, 1, 62.50]]],
            [102, 1, 'enviado', '2005-03-31 23:59:59', [[1, 1, 50.00], [3, 4, 25.00]]],
            [103, 1, 'pago', '2005-04-01 00:00:00', [[1, 10, 50.00]]],
            [104, 1, 'pago', '2005-02-28 23:59:59', [[3, 2, 40.00]]],
            [105, 2, 'aberto', '2005-03-01 00:00:00', [[2, 3, 62.50], [4, 1, 2.40]]],
            [106, 3, 'pago', '2005-03-15 12:00:00', [[3, 3, 25.00]]],
            [107, 5, 'cancelado', '2005-03-10 09:30:00', [[1, 2, 50.00]]],
            [108, 6, 'pago', '2005-04-10 08:00:00', [[2, 1, 62.50]]],
            [109, 7, 'pago', '2005-03-20 14:00:00', [[4, 5, 2.00]]],
        ]);
    }

    /** O que o jogador vê ao executar o relatório (outros números, mesmo desenho). */
    public static function visivel2(Ambiente $a): void
    {
        self::clientes($a, ['Ana', 'Bruno', 'Célia']);
        self::pedidos($a, [
            [301, 1, 'pago', '2005-03-05 09:00:00', [[1, 2, 40.00]]],
            [302, 2, 'aberto', '2005-03-10 15:30:00', [[2, 1, 55.00]]],
            [303, 3, 'pago', '2005-04-03 10:00:00', [[3, 1, 30.00]]],
        ]);
    }

    /** D3: 50 mil pedidos, 2% abertos. */
    public static function d3(Ambiente $a): void
    {
        $a->executar("CREATE TABLE pedidos (id SERIAL PRIMARY KEY, cliente_id INT NOT NULL, situacao VARCHAR(10) NOT NULL DEFAULT 'aberto', criado_em TIMESTAMP NOT NULL DEFAULT now())");
        $a->executar("INSERT INTO pedidos (cliente_id, situacao, criado_em)
            SELECT 1 + (g * 7919) % 2000,
                   CASE WHEN g % 50 = 0 THEN 'aberto' WHEN g % 12 = 0 THEN 'cancelado' WHEN g % 3 = 0 THEN 'enviado' ELSE 'pago' END,
                   TIMESTAMP '2004-01-01 00:00:00' + ((g * 7919) % 63072000) * INTERVAL '1 second'
            FROM generate_series(1, 50000) AS g");
        $a->executar('ANALYZE pedidos');
    }

    /** D4: 20 clientes, produtos 7 (75.00) e 8, pedidos 901 a 920 abertos. */
    public static function d4(Ambiente $a): void
    {
        self::clientes($a, array_map(fn (int $i) => "Cliente {$i}", range(1, 20)));
        $a->executar('UPDATE produtos SET preco = 75.00 WHERE id = 7');
        self::modeloDePedidos($a);
        $a->executar('INSERT INTO pedidos (id, cliente_id, situacao, criado_em) SELECT 900 + g, g, \'aberto\', TIMESTAMP \'2005-05-02 10:00:00\' FROM generate_series(1, 20) g');
    }

    /** Estoque do produto 7 e itens zerados: o estado de partida de cada rodada de compras. */
    public static function reiniciarEstoque(Ambiente $a, int $estoque): void
    {
        $a->executar('DELETE FROM itens');
        $a->executar('UPDATE produtos SET estoque = ? WHERE id = 7', [$estoque]);
    }

    /** Os clientes e pedidos de D5, sem os pagamentos (a tabela pagamentos é do jogador). O modelo de pedidos já existe. */
    public static function d5(Ambiente $a): void
    {
        self::clientes($a, ['Ana', 'Bruno', 'Célia', 'Davi']);
        self::pedidos($a, [
            [201, 1, 'enviado', '2005-06-01 00:00:00', [[1, 2, 50.00], [2, 1, 62.50]]],
            [202, 1, 'aberto', '2005-06-12 18:00:00', [[3, 2, 25.00]]],
            [203, 2, 'aberto', '2005-06-30 23:59:59', [[4, 10, 2.40]]],
            [204, 2, 'aberto', '2005-07-01 00:00:00', [[1, 1, 50.00]]],
            [205, 2, 'aberto', '2005-05-31 23:59:59', [[1, 1, 50.00]]],
            [206, 3, 'cancelado', '2005-06-15 10:00:00', [[1, 4, 50.00]]],
            [207, 4, 'pago', '2005-06-20 12:00:00', [[2, 2, 62.50]]],
        ]);
    }

    /** Os pagamentos de D5 (precisa da tabela do jogador). */
    public static function pagamentosD5(Ambiente $a): void
    {
        $sql = 'INSERT INTO pagamentos (id, pedido_id, parcela, forma, valor, vencimento, pago_em) VALUES (?, ?, ?, ?, ?, ?, ?)';
        $a->executar($sql, [1, 201, 1, 'boleto', '81.25', '2005-06-10', '2005-06-02 09:00:00']);
        $a->executar($sql, [2, 201, 2, 'boleto', '81.25', '2005-07-02', null]);
        $a->executar($sql, [3, 202, 1, 'cartao', '50.00', '2005-06-12', '2005-06-12 18:01:00']);
        $a->executar($sql, [4, 207, 1, 'boleto', '125.00', '2005-06-25', '2005-06-21 11:00:00']);
    }

    /** O que o jogador vê no relatório do sql-5. */
    public static function visivel5(Ambiente $a): void
    {
        self::clientes($a, ['Ana', 'Bruno']);
        self::pedidos($a, [
            [401, 1, 'aberto', '2005-06-02 11:00:00', [[1, 2, 40.00]]],
            [402, 2, 'enviado', '2005-06-20 16:00:00', [[2, 1, 35.00]]],
        ]);
        $sql = 'INSERT INTO pagamentos (id, pedido_id, parcela, forma, valor, vencimento, pago_em) VALUES (?, ?, ?, ?, ?, ?, ?)';
        $a->executar($sql, [1, 401, 1, 'boleto', '50.00', '2005-06-10', '2005-06-08 10:00:00']);
        $a->executar($sql, [2, 401, 2, 'boleto', '30.00', '2005-07-10', null]);
    }

    /** D5b: 50 mil pagamentos, 1% sem pago_em (precisa de pedidos 201 a 207). */
    public static function d5b(Ambiente $a): void
    {
        $a->executar("INSERT INTO pagamentos (pedido_id, parcela, forma, valor, vencimento, pago_em)
            SELECT 201 + g % 7, g, 'boleto', 10.00, DATE '2005-01-01' + (g % 365),
                   CASE WHEN g % 100 = 0 THEN NULL ELSE TIMESTAMP '2005-01-01 00:00:00' + (g % 365) * INTERVAL '1 day' END
            FROM generate_series(1, 50000) g");
        $a->executar('ANALYZE pagamentos');
    }

    /** D5c: o pedido 210 de Bruno, com dois boletos de 50.00. */
    public static function d5c(Ambiente $a): void
    {
        self::pedidos($a, [[210, 2, 'aberto', '2005-06-18 10:00:00', [[1, 1, 100.00]]]]);
        $sql = 'INSERT INTO pagamentos (id, pedido_id, parcela, forma, valor, vencimento, pago_em) VALUES (?, ?, ?, ?, ?, ?, NULL)';
        $a->executar($sql, [5, 210, 1, 'boleto', '50.00', '2005-06-25']);
        $a->executar($sql, [6, 210, 2, 'boleto', '50.00', '2005-07-25']);
    }
}
