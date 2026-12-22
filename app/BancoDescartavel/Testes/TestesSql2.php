<?php

namespace App\BancoDescartavel\Testes;

use App\BancoDescartavel\Ambiente;
use App\BancoDescartavel\DivisorDeComandos;
use App\BancoDescartavel\ErroDoBanco;
use App\BancoDescartavel\Massas;
use App\BancoDescartavel\SuiteSql;

/** sql-2: relatório. O SQL do jogador roda em dados que ele não viu (D2) e as linhas são comparadas. */
final class TestesSql2 extends SuiteSql
{
    /** @var list<array{0: string, 1: int, 2: string}> */
    private array $linhas = [];

    protected function preparar(Ambiente $a, string $codigo): ?string
    {
        Massas::base($a);
        // Primeiro os dados que o jogador vê: o exemplo nasce deles. Depois o D2 escondido.
        $comando = self::unico($codigo);
        Massas::modeloDePedidos($a);
        Massas::visivel2($a);
        $visivel = $a->executor->consultar($comando);
        $this->exemplo = ['res' => $visivel->paraTabela(), 'msg' => count($visivel->linhas).' linhas em '.self::msTexto(0).' s'];

        $a->executar('DELETE FROM itens');
        $a->executar('DELETE FROM pedidos');
        $a->executar('DELETE FROM clientes');
        Massas::d2($a);

        $inicio = hrtime(true);
        try {
            $r = $a->executor->consultar($comando);
        } catch (ErroDoBanco $e) {
            // Com os dados escondidos no banco, o texto do servidor pode ecoar o que o jogador não viu: só o código.
            $estado = $e->sqlstate !== null ? " (SQLSTATE {$e->sqlstate})" : '';

            return "O relatório falhou ao rodar com outros dados{$estado}. Confira se ele não depende dos dados que você viu.";
        }
        $this->exemplo['msg'] = count($visivel->linhas).' linhas em '.self::msTexto((int) ((hrtime(true) - $inicio) / 1_000_000)).' s';
        if (array_slice($r->colunas ?? [], 0, 3) !== ['nome', 'pedidos', 'total'] || count($r->colunas ?? []) !== 3) {
            return 'As colunas do relatório devem ser nome, pedidos e total, nessa ordem.';
        }
        $this->linhas = array_map(fn (array $l) => [(string) $l[0], (int) $l[1], Ambiente::n2($l[2])], $r->linhas);

        return null;
    }

    /** O relatório é um único SELECT: assim nenhum comando extra roda junto com ele. */
    public static function unico(string $codigo): string
    {
        $comandos = DivisorDeComandos::dividir($codigo);
        if (count($comandos) !== 1) {
            throw new ErroDoBanco('Escreva um único comando SELECT.');
        }
        if (! DivisorDeComandos::ehConsulta($comandos[0])) {
            throw new ErroDoBanco('O relatório é uma consulta: comece com SELECT.');
        }

        return $comandos[0];
    }

    protected function testes(): array
    {
        $tem = fn (string $nome, int $pedidos, string $total): bool => in_array([$nome, $pedidos, $total], $this->linhas, true);

        return [
            'sql-2-e1-t1' => function () use ($tem): void {
                foreach ([['Ana', 2, '312.50'], ['Bruno', 1, '189.90'], ['Célia', 1, '75.00'], ['Ana', 1, '10.00']] as [$n, $p, $t]) {
                    $this->exigir($tem($n, $p, $t), 'O relatório não trouxe todas as linhas esperadas de quem comprou em março.');
                }
            },
            'sql-2-e1-t2' => fn () => $this->exigir(count(array_filter($this->linhas, fn ($l) => $l[0] === 'Ana' && $l[1] === 2)) === 1, 'Um pedido com vários itens foi contado mais de uma vez.'),
            'sql-2-e1-t3' => function (): void {
                $totais = array_map(fn ($l) => (float) $l[2], $this->linhas);
                $ordenado = $totais;
                rsort($ordenado);
                $this->exigir($this->linhas !== [] && $totais === $ordenado, 'O total não vai do maior para o menor.');
            },
            'sql-2-e2-t1' => fn () => $this->exigir($tem('Ana', 2, '312.50'), 'O último segundo de março ficou de fora.'),
            'sql-2-e2-t2' => fn () => $this->exigir($tem('Bruno', 1, '189.90') && $tem('Ana', 2, '312.50'), 'As bordas do mês estão erradas: um pedido de fora entrou ou um de dentro saiu.'),
            'sql-2-e2-t3' => fn () => $this->exigir(array_filter($this->linhas, fn ($l) => $l[0] === 'Elisa' && ($l[1] !== 0 || $l[2] !== '0.00')) === [], 'Um pedido cancelado foi contado.'),
            'sql-2-e2-t4' => fn () => $this->exigir($tem('Ana', 2, '312.50') && $tem('Ana', 1, '10.00'), 'Clientes com o mesmo nome foram juntados.'),
            'sql-2-e3-t1' => fn () => $this->exigir($tem('Davi', 0, '0.00'), 'Quem não comprou no mês não aparece com 0 pedidos e total 0.00.'),
            'sql-2-e3-t2' => fn () => $this->exigir($tem('Fred', 0, '0.00'), 'Quem só comprou em outro mês não aparece com zero.'),
            'sql-2-e3-t3' => fn () => $this->exigir(
                array_map(fn ($l) => [$l[0], $l[2]], $this->linhas) === [['Ana', '312.50'], ['Bruno', '189.90'], ['Célia', '75.00'], ['Ana', '10.00'], ['Davi', '0.00'], ['Elisa', '0.00'], ['Fred', '0.00']],
                'A ordem final não bate: em empate de total, ordene pelo nome.'
            ),
        ];
    }
}
