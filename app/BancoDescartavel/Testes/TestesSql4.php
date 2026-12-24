<?php

namespace App\BancoDescartavel\Testes;

use App\BancoDescartavel\Ambiente;
use App\BancoDescartavel\Concorrencia;
use App\BancoDescartavel\DivisorDeComandos;
use App\BancoDescartavel\Massas;
use App\BancoDescartavel\SuiteSql;
use RuntimeException;

/**
 * sql-4: venda em dobro. O bloco `-- preparar` roda uma vez; o `-- compra` roda 20 vezes, em 5
 * conexões de verdade, cada uma na própria transação aberta pelo corretor.
 */
final class TestesSql4 extends SuiteSql
{
    private string $compra = '';

    protected function preparar(Ambiente $a, string $codigo): ?string
    {
        $blocos = DivisorDeComandos::blocos($codigo);
        if (! isset($blocos['compra'])) {
            return "Faltou o bloco '-- compra(:pedido, :produto, :qtd)'.";
        }
        $this->compra = $blocos['compra'];
        // Quem erra o bloco de compra erra todos os testes, com o motivo certo.
        DivisorDeComandos::semControleDeTransacao(DivisorDeComandos::dividir($this->compra));

        Massas::base($a);
        Massas::d4($a);
        // Massa D4 já carregada: o erro do preparar sai só com o SQLSTATE (ver rodarSemTexto).
        $this->rodarSemTexto($a, $blocos['preparar'] ?? '');

        $r = $this->rodada($a, 1, 2, 1);
        usort($r['compras'], fn (array $x, array $y) => strcmp($x['rotulo'], $y['rotulo']));
        $linhas = array_map(
            fn (array $c, int $i) => [chr(65 + $i), (string) ($c['lido'] ?? 'nada'), $c['estado']],
            $r['compras'],
            array_keys($r['compras'])
        );
        $this->exemplo = ['res' => [
            'cols' => [['t' => 'venda'], ['t' => 'estoque lido'], ['t' => 'resultado']],
            'lin' => array_map(fn (array $l) => ['cs' => array_map(fn (string $t) => ['t' => $t], $l)], $linhas),
        ], 'msg' => 'Estoque final: '.$r['estoque']];

        return null;
    }

    /**
     * @param  list<int>|null  $pedidos  um pedido por compra (o padrão é 901, 902...)
     * @return array{compras: list<array{rotulo: string, estado: string, sqlstate: ?string, lido: ?string}>, leitor: ?array{minimo: ?float, leituras: int}, estoque: int, itens: int, confirmadas: int, recusadas: int}
     */
    private function rodada(Ambiente $a, int $estoque, int $quantas, int $qtd, int $produto = 7, ?array $pedidos = null, bool $leitor = false): array
    {
        Massas::reiniciarEstoque($a, $estoque);
        $compras = [];
        for ($i = 1; $i <= $quantas; $i++) {
            $pedido = $pedidos[$i - 1] ?? 900 + $i;
            [$comandos, $opcoes] = DivisorDeComandos::semControleDeTransacao(
                DivisorDeComandos::dividir($this->compra, ['pedido' => $pedido, 'produto' => $produto, 'qtd' => $qtd])
            );
            $compras[] = ['rotulo' => "c{$i}", 'comandos' => $comandos, 'qtd' => $qtd, 'opcoes' => $opcoes];
        }
        $r = (new Concorrencia($a->esquema))->executar($compras, $a->esquema->limites()->conexoes, 'todas', $leitor ? 'SELECT estoque FROM produtos WHERE id = 7' : null);
        if (count($r['compras']) !== $quantas) {
            throw new RuntimeException('Faltaram resultados da concorrência.');
        }
        $confirmadas = count(array_filter($r['compras'], fn (array $c) => $c['estado'] === 'confirmada'));

        return $r + [
            'estoque' => (int) $a->valor('SELECT estoque FROM produtos WHERE id = 7'),
            'itens' => (int) $a->valor('SELECT count(*) FROM itens WHERE produto_id = ?', [$produto]),
            'confirmadas' => $confirmadas,
            'recusadas' => $quantas - $confirmadas,
        ];
    }

    /** @return array<string, mixed> */
    private function e1(Ambiente $a): array
    {
        /** @var array<string, mixed> */
        return $a->memo('e1', fn () => $this->rodada($a, 1, 20, 1));
    }

    protected function testes(): array
    {
        return [
            'sql-4-e1-t1' => function (Ambiente $a): void {
                $r = $this->e1($a);
                $this->exigir($r['confirmadas'] === 1, "Com 1 unidade e 20 compras, {$r['confirmadas']} foram confirmadas (devia ser 1).");
            },
            'sql-4-e1-t2' => fn (Ambiente $a) => $this->exigir($this->e1($a)['estoque'] === 0, 'O estoque final não ficou em zero.'),
            'sql-4-e1-t3' => fn (Ambiente $a) => $this->exigir($this->e1($a)['itens'] === 1, 'Compras recusadas deixaram itens gravados (ou faltou o da venda).'),
            'sql-4-e2-t1' => function (Ambiente $a): void {
                $r = $this->rodada($a, 3, 20, 1);
                $this->exigir($r['confirmadas'] === 3 && $r['estoque'] === 0 && $r['itens'] === 3, 'Com 3 unidades, o número de vendas, o estoque final e os itens deviam ser 3, 0 e 3.');
            },
            'sql-4-e2-t2' => function (Ambiente $a): void {
                $r = $this->rodada($a, 3, 20, 1, leitor: true);
                $this->exigir($r['leitor'] !== null && $r['leitor']['leituras'] > 0, 'A leitura do estoque durante a corrida não funcionou.');
                $this->exigir(($r['leitor']['minimo'] ?? 0) >= 0, 'O estoque apareceu negativo durante a corrida.');
            },
            'sql-4-e2-t3' => function (Ambiente $a): void {
                $r = $this->rodada($a, 1, 1, 2);
                $this->exigir($r['confirmadas'] === 0 && $r['estoque'] === 1 && $r['itens'] === 0, 'Uma compra maior que o estoque devia ser recusada sem mexer em nada.');
            },
            'sql-4-e2-t4' => function (Ambiente $a): void {
                $r = $this->rodada($a, 1, 1, 1, produto: 9999);
                $this->exigir($r['confirmadas'] === 0 && $r['itens'] === 0, 'A compra de um produto que não existe devia ser recusada.');
            },
            'sql-4-e3-t1' => fn (Ambiente $a) => $a->isolado(function () use ($a) {
                $this->exigirErro($a, 'UPDATE produtos SET estoque = -1 WHERE id = 7', '23514', 'estoque negativo');
            }),
            'sql-4-e3-t2' => function (Ambiente $a): void {
                $r = $this->rodada($a, 5, 2, 1, pedidos: [901, 901]);
                $this->exigir($r['confirmadas'] === 1 && $r['recusadas'] === 1, 'A mesma compra enviada duas vezes devia valer uma só vez.');
                $this->exigir($r['estoque'] === 4 && $r['itens'] === 1, 'O clique duplo baixou o estoque (ou gravou o item) mais de uma vez.');
            },
            'sql-4-e3-t3' => function (Ambiente $a): void {
                for ($i = 0; $i < 3; $i++) {
                    $r = $this->rodada($a, 1, 20, 1);
                    $this->exigir($r['confirmadas'] === 1 && $r['estoque'] === 0, 'O resultado mudou de uma rodada para outra: ele depende de sorte.');
                }
            },
        ];
    }
}
