<?php

namespace App\BancoDescartavel\Testes;

use App\BancoDescartavel\Ambiente;
use App\BancoDescartavel\Massas;
use App\BancoDescartavel\SuiteSql;

/** sql-1: modelagem. Estrutura pelo catálogo, comportamento por INSERT/UPDATE/DELETE (tudo desfeito no fim). */
final class TestesSql1 extends SuiteSql
{
    protected function preparar(Ambiente $a, string $codigo): ?string
    {
        Massas::base($a);
        Massas::clientes($a, ['Ana', 'Bruno', 'Célia']);
        $a->executar('UPDATE produtos SET preco = 75.00 WHERE id = 7');
        $this->rodar($a, $codigo);

        $liga = $a->executor->consultar(
            "SELECT t.relname AS tabela, string_agg(DISTINCT r.relname, ', ' ORDER BY r.relname) AS \"liga com\"
             FROM pg_constraint c JOIN pg_class t ON t.oid = c.conrelid JOIN pg_class r ON r.oid = c.confrelid
             JOIN pg_namespace n ON n.oid = t.relnamespace
             WHERE c.contype = 'f' AND n.nspname = '{$a->esquema->nome}' GROUP BY t.relname ORDER BY t.relname"
        );
        $tabelas = (int) $a->valor("SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = ? AND c.relkind = 'r' AND c.relname NOT IN ('clientes', 'produtos')", [$a->esquema->nome]);
        $indices = (int) $a->valor("SELECT count(*) FROM pg_index i JOIN pg_class c ON c.oid = i.indrelid JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = ? AND NOT i.indisprimary AND c.relname NOT IN ('clientes', 'produtos')", [$a->esquema->nome]);
        $this->exemplo = ['res' => $liga->paraTabela(), 'msg' => "{$tabelas} tabelas e {$indices} índices criados"];

        return null;
    }

    protected function testes(): array
    {
        $pedido = fn (Ambiente $a, int $cliente = 1): int => (int) $a->valor('INSERT INTO pedidos (cliente_id) VALUES (?) RETURNING id', [$cliente]);
        $item = 'INSERT INTO itens (pedido_id, produto_id, qtd, preco) VALUES (?, ?, ?, ?)';

        return [
            'sql-1-e1-t1' => function (Ambiente $a): void {
                foreach ([['pedidos', 'cliente_id', 'clientes'], ['itens', 'pedido_id', 'pedidos'], ['itens', 'produto_id', 'produtos']] as [$t, $c, $r]) {
                    $this->exigir($a->temChaveEstrangeira($t, $c, $r), "Falta a chave estrangeira de {$t}.{$c} para {$r}.");
                }
            },
            'sql-1-e1-t2' => fn (Ambiente $a) => $a->isolado(function () use ($a) {
                $this->exigirErro($a, 'INSERT INTO pedidos (cliente_id) VALUES (999)', '23503', 'um pedido de cliente que não existe');
            }),
            'sql-1-e1-t3' => fn (Ambiente $a) => $a->isolado(function () use ($a, $pedido, $item) {
                $p = $pedido($a);
                $a->executar($item, [$p, 7, 1, '75.00']);
                $this->exigirErro($a, $item, '23505', 'o mesmo produto duas vezes no pedido', [$p, 7, 2, '75.00']);
            }),
            'sql-1-e1-t4' => fn (Ambiente $a) => $a->isolado(function () use ($a, $pedido, $item) {
                $p = $pedido($a);
                $a->executar($item, [$p, 7, 1, '75.00']);
                $a->executar('UPDATE produtos SET preco = 99.90 WHERE id = 7');
                $this->exigir(Ambiente::n2($a->valor('SELECT preco::text FROM itens WHERE pedido_id = ?', [$p])) === '75.00', 'O preço do item mudou junto com o do produto.');
            }),
            'sql-1-e2-t1' => fn (Ambiente $a) => $a->isolado(function () use ($a, $pedido, $item) {
                $p = $pedido($a);
                $this->exigirErro($a, $item, '23514', 'quantidade zero', [$p, 7, 0, '75.00']);
                $this->exigirErro($a, $item, '23514', 'quantidade negativa', [$p, 8, -2, '75.00']);
            }),
            'sql-1-e2-t2' => fn (Ambiente $a) => $a->isolado(function () use ($a) {
                $l = $a->consulta('INSERT INTO pedidos (cliente_id) VALUES (1) RETURNING situacao, criado_em::text')[0];
                $this->exigir($l[0] === 'aberto', "O pedido novo não nasce 'aberto'.");
                $this->exigir($l[1] !== null && $l[1] !== '', 'O criado_em do pedido não é preenchido sozinho.');
                $this->exigirErro($a, "INSERT INTO pedidos (cliente_id, situacao) VALUES (1, 'perdido')", '23514', 'uma situação inválida');
            }),
            'sql-1-e2-t3' => fn (Ambiente $a) => $a->isolado(function () use ($a, $pedido, $item) {
                $ps = [$pedido($a), $pedido($a), $pedido($a)];
                foreach ($ps as $p) {
                    $a->executar($item, [$p, 7, 1, '0.10']);
                }
                $soma = $a->valor('SELECT SUM(qtd * preco)::text FROM itens WHERE pedido_id = ANY (?::int[])', ['{'.implode(',', $ps).'}']);
                $this->exigir($soma === '0.30', 'A soma de três preços de 0.10 não deu 0.30 exato: dinheiro perdeu centavo.');
                $a->executar($item, [$pedido($a), 8, 1, '19.999']);
                $guardado = $a->valor('SELECT preco::text FROM itens WHERE produto_id = 8 ORDER BY pedido_id DESC LIMIT 1');
                $this->exigir($guardado === '20.00', 'O preço com três casas não foi arredondado para centavos.');
            }),
            'sql-1-e3-t1' => fn (Ambiente $a) => $a->isolado(function () use ($a, $pedido) {
                $pedido($a, 1);
                $this->exigirErro($a, 'DELETE FROM clientes WHERE id = 1', '23503', 'apagar um cliente que tem pedido');
                $this->exigir($a->valor('SELECT count(*) FROM clientes WHERE id = 1') === '1', 'O cliente sumiu.');
            }),
            'sql-1-e3-t2' => fn (Ambiente $a) => $a->isolado(function () use ($a, $pedido, $item) {
                $x = $pedido($a, 1);
                $y = $pedido($a, 2);
                foreach ([1, 2, 3] as $prod) {
                    $a->executar($item, [$x, $prod, 1, '10.00']);
                }
                foreach ([4, 5] as $prod) {
                    $a->executar($item, [$y, $prod, 1, '10.00']);
                }
                $a->executar('DELETE FROM pedidos WHERE id = ?', [$x]);
                $this->exigir($a->valor('SELECT count(*) FROM itens WHERE pedido_id = ?', [$x]) === '0', 'Apagar o pedido deixou itens soltos.');
                $this->exigir($a->valor('SELECT count(*) FROM itens WHERE pedido_id = ?', [$y]) === '2', 'Apagar um pedido apagou itens de outro.');
            }),
            'sql-1-e3-t3' => function (Ambiente $a): void {
                $this->exigir($a->temIndiceComecandoEm('pedidos', 'cliente_id'), 'Falta um índice em pedidos começando por cliente_id.');
                $this->exigir($a->temIndiceComecandoEm('itens', 'produto_id'), 'Falta um índice em itens começando por produto_id.');
            },
        ];
    }
}
