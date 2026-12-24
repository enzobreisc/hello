<?php

namespace App\BancoDescartavel\Testes;

use App\BancoDescartavel\Ambiente;
use App\BancoDescartavel\Concorrencia;
use App\BancoDescartavel\DivisorDeComandos;
use App\BancoDescartavel\ErroDoBanco;
use App\BancoDescartavel\Massas;
use App\BancoDescartavel\PlanoDeConsulta;
use App\BancoDescartavel\SuiteSql;
use App\BancoDescartavel\TesteFalhou;
use RuntimeException;
use Throwable;

/** sql-5: desafio de fase. Modelo, relatório, índice e pagamento concorrente, tudo junto. */
final class TestesSql5 extends SuiteSql
{
    private const QUENTE = "SELECT id, pedido_id, vencimento FROM pagamentos WHERE pago_em IS NULL AND vencimento < DATE '2005-06-13' ORDER BY vencimento LIMIT 20";

    private string $relatorio = '';

    private string $pagar = '';

    protected function preparar(Ambiente $a, string $codigo): ?string
    {
        $blocos = DivisorDeComandos::blocos($codigo);
        foreach (['preparar' => '-- preparar', 'relatorio' => '-- relatorio', 'pagar' => '-- pagar(:pagamento)'] as $nome => $marca) {
            if (! isset($blocos[$nome])) {
                return "Faltou o bloco '{$marca}'.";
            }
        }
        $this->relatorio = TestesSql2::unico($blocos['relatorio']);
        $this->pagar = $blocos['pagar'];
        DivisorDeComandos::semControleDeTransacao(DivisorDeComandos::dividir($this->pagar));

        Massas::base($a);
        Massas::modeloDePedidos($a);
        // Massa já no banco: como em sql-3 e sql-4, o erro do script sai só com o SQLSTATE (ver rodarSemTexto).
        $this->rodarSemTexto($a, $blocos['preparar']);

        // O que o jogador vê: o relatório em dados pequenos e o plano da consulta quente em 50 mil linhas.
        $this->exemplo = ['msg' => ''];
        try {
            Massas::visivel5($a);
            $r = $a->executor->consultar($this->relatorio);
            $this->exemplo = ['res' => $r->paraTabela(), 'msg' => count($r->linhas).' linhas em '.self::msTexto(0).' s'];
        } catch (Throwable $e) {
            $this->exemplo = ['msg' => $e instanceof ErroDoBanco ? 'O relatório ainda não roda: '.$e->getMessage() : 'O relatório ainda não roda.'];
        }
        $this->esvaziar($a, comPagamentos: true);
        Massas::d5($a);

        try {
            $q = $this->planoQuente($a);
            $tabela = ['cols' => [['t' => 'QUERY PLAN']], 'lin' => array_map(fn (string $l) => ['cs' => [['t' => $l]]], $q['texto'])];
            $this->exemplo['plano'] = $tabela;
            $this->exemplo['res'] ??= $tabela;
        } catch (Throwable) {
            // sem tabela completa não há plano para mostrar
        }

        return null;
    }

    /** @return array{plano: PlanoDeConsulta, texto: list<string>, indice: ?array{predicado: ?string, tamanho: int}} */
    private function planoQuente(Ambiente $a): array
    {
        /** @var array{plano: PlanoDeConsulta, texto: list<string>, indice: ?array{predicado: ?string, tamanho: int}} */
        return $a->memo('quente', fn () => $a->isolado(function () use ($a) {
            $a->executar('DELETE FROM pagamentos');
            Massas::d5b($a);
            $plano = $a->plano(self::QUENTE);
            $nomes = $plano->indices();

            return ['plano' => $plano, 'texto' => $a->planoEmTexto(self::QUENTE), 'indice' => $nomes === [] ? null : $a->indice($nomes[0])];
        }));
    }

    /**
     * Relatório em D5: cada linha é [nome, pedidos, total, pago, devendo].
     *
     * @return list<array{0: string, 1: int, 2: string, 3: string, 4: string}>
     */
    private function linhas(Ambiente $a): array
    {
        /** @var list<array{0: string, 1: int, 2: string, 3: string, 4: string}> */
        return $a->memo('relatorio', function () use ($a) {
            Massas::pagamentosD5($a);
            try {
                $r = $a->executor->consultar($this->relatorio);
            } finally {
                $a->executar('DELETE FROM pagamentos');
            }
            if (($r->colunas ?? []) !== ['nome', 'pedidos', 'total', 'pago', 'devendo']) {
                throw new TesteFalhou('As colunas do relatório devem ser nome, pedidos, total, pago e devendo, nessa ordem.');
            }

            return array_map(fn (array $l) => [(string) $l[0], (int) $l[1], Ambiente::n2($l[2]), Ambiente::n2($l[3]), Ambiente::n2($l[4])], $r->linhas);
        });
    }

    /**
     * Roda `quantas` tentativas de pagar o boleto, em 5 conexões.
     *
     * @return array{confirmadas: int, recusadas: int}
     */
    private function pagarVarias(Ambiente $a, int $pagamento, int $quantas): array
    {
        $compras = [];
        for ($i = 1; $i <= $quantas; $i++) {
            [$comandos, $opcoes] = DivisorDeComandos::semControleDeTransacao(DivisorDeComandos::dividir($this->pagar, ['pagamento' => $pagamento]));
            $compras[] = ['rotulo' => "p{$i}", 'comandos' => $comandos, 'qtd' => 0, 'opcoes' => $opcoes];
        }
        $r = (new Concorrencia($a->esquema))->executar($compras, $a->esquema->limites()->conexoes, 'primeira');
        if (count($r['compras']) !== $quantas) {
            throw new RuntimeException('Faltaram resultados da concorrência.');
        }
        $ok = count(array_filter($r['compras'], fn (array $c) => $c['estado'] === 'confirmada'));

        return ['confirmadas' => $ok, 'recusadas' => $quantas - $ok];
    }

    /** Roda com o pedido 210 (D5c) no banco e apaga no fim. */
    private function comD5c(Ambiente $a, callable $f): void
    {
        try {
            Massas::d5c($a);
            $f();
        } finally {
            $a->executar('DELETE FROM pagamentos WHERE pedido_id = 210');
            $a->executar('DELETE FROM itens WHERE pedido_id = 210');
            $a->executar('DELETE FROM pedidos WHERE id = 210');
        }
    }

    protected function testes(): array
    {
        $achar = fn (Ambiente $a, string $nome): ?array => collect($this->linhas($a))->first(fn (array $l) => $l[0] === $nome);
        $insert = 'INSERT INTO pagamentos (pedido_id, parcela, forma, valor, vencimento) VALUES (?, ?, ?, ?, ?)';

        return [
            'sql-5-e1-t1' => fn (Ambiente $a) => $a->isolado(function () use ($a, $insert) {
                $this->exigir($a->temChaveEstrangeira('pagamentos', 'pedido_id', 'pedidos'), 'Falta a chave estrangeira de pagamentos.pedido_id para pedidos.');
                $this->exigirErro($a, $insert, '23503', 'um pagamento de pedido que não existe', [999, 1, 'boleto', '10.00', '2005-06-10']);
                $this->exigirErro($a, $insert, '23514', "a forma 'pix'", [201, 9, 'pix', '10.00', '2005-06-10']);
                $this->exigirErro($a, $insert, '23514', 'um valor zero', [201, 9, 'boleto', '0', '2005-06-10']);
            }),
            'sql-5-e1-t2' => fn (Ambiente $a) => $this->exigir(
                $this->linhas($a) === [['Ana', 2, '212.50', '131.25', '81.25'], ['Bruno', 1, '24.00', '0.00', '24.00']],
                'O relatório de devedores de junho não bate com o esperado.'
            ),
            'sql-5-e1-t3' => function (Ambiente $a): void {
                $this->comD5c($a, function () use ($a) {
                    $r = $this->pagarVarias($a, 5, 20);
                    $this->exigir($r['confirmadas'] === 1 && $r['recusadas'] === 19, "Em 20 tentativas de pagar o mesmo boleto, {$r['confirmadas']} valeram (devia ser 1).");
                    $this->exigir($a->valor('SELECT count(*) FROM pagamentos WHERE id = 5 AND pago_em IS NOT NULL') === '1', 'O boleto não ficou marcado como pago.');
                });
            },
            'sql-5-e2-t1' => fn (Ambiente $a) => $this->exigir($achar($a, 'Bruno') === ['Bruno', 1, '24.00', '0.00', '24.00'], 'Os limites de junho estão errados: um pedido de fora entrou ou um de dentro saiu.'),
            'sql-5-e2-t2' => fn (Ambiente $a) => $this->exigir($achar($a, 'Célia') === null && $achar($a, 'Davi') === null, 'Pedido cancelado ou já quitado apareceu no relatório.'),
            'sql-5-e2-t3' => function (Ambiente $a) use ($achar): void {
                $ana = $achar($a, 'Ana');
                $this->exigir($ana !== null && $ana[3] === '131.25' && $ana[4] === '81.25', 'O pagamento parcial não foi contado direito: só as parcelas pagas entram em "pago".');
            },
            'sql-5-e2-t4' => function (Ambiente $a): void {
                $this->comD5c($a, function () use ($a) {
                    $antes = $a->valor("SELECT string_agg(id || situacao, ',' ORDER BY id) FROM pedidos");
                    $r = $this->pagarVarias($a, 9999, 1);
                    $this->exigir($r['confirmadas'] === 0, 'Pagar um boleto que não existe devia ser recusado.');
                    $this->exigir($a->valor("SELECT string_agg(id || situacao, ',' ORDER BY id) FROM pedidos") === $antes, 'Um pedido mudou de situação sem pagamento.');
                });
            },
            'sql-5-e3-t1' => function (Ambiente $a) use ($achar): void {
                $ana = $achar($a, 'Ana');
                $this->exigir($ana !== null && $ana[2] === '212.50', 'O total foi multiplicado: itens e parcelas se cruzaram na junção.');
            },
            'sql-5-e3-t2' => function (Ambiente $a): void {
                $q = $this->planoQuente($a);
                $this->exigir(! $q['plano']->temSeqScan('pagamentos'), 'A consulta de cobrança ainda lê a tabela inteira (Seq Scan).');
                $this->exigir(! $q['plano']->temSort(), 'A consulta de cobrança ainda ordena à parte (Sort).');
                $this->exigir($q['plano']->usaIndice(), 'A consulta de cobrança não usa índice.');
                $this->exigir($q['indice'] !== null && str_contains((string) $q['indice']['predicado'], 'pago_em IS NULL'), 'O índice da cobrança precisa ser parcial: só os boletos sem pago_em.');
            },
            'sql-5-e3-t3' => function (Ambiente $a): void {
                $this->comD5c($a, function () use ($a) {
                    $r5 = $this->pagarVarias($a, 5, 20);
                    $this->exigir($r5['confirmadas'] === 1, 'O primeiro boleto não valeu uma única vez.');
                    $this->exigir($a->valor('SELECT situacao FROM pedidos WHERE id = 210') === 'aberto', 'O pedido foi quitado com só uma parcela paga.');
                    $r6 = $this->pagarVarias($a, 6, 20);
                    $this->exigir($r6['confirmadas'] === 1, 'O segundo boleto não valeu uma única vez.');
                    $this->exigir($a->valor('SELECT situacao FROM pedidos WHERE id = 210') === 'pago', 'O pedido não foi quitado com todas as parcelas pagas.');
                });
            },
        ];
    }
}
