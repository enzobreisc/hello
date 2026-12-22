<?php

namespace App\Montador\Testes;

use App\Montador\Afirma;
use App\Montador\Bancada;
use App\Montador\Instrucao;
use App\Montador\Maquina;
use App\Montador\TesteFalhou;
use Closure;

/** Desafio: o fechamento do festival (asm-5). Os nomes e as ideias vêm de docs/testes/asm-5.md. */
final class TestesAsm5
{
    private const AMOSTRA = ['VENDAS' => [12000, 15000, 9000, 18000, 11000], 'NBANDAS' => [5]];

    private const ROTINAS = ['SOMA', 'INVERTE', 'ESCREVE', 'NL', 'IMPDEC', 'FATORIAL'];

    /** @return array<string, Closure(Bancada): void> */
    public static function casos(): array
    {
        return [
            'asm-5-e1-t1' => function (Bancada $b): void {
                $e = $b->executar(self::AMOSTRA);
                Afirma::saida($e, "ROCK IN RIO 85\r\nTOTAL: 65000\r\nORDENS: 120\r\n");
            },
            'asm-5-e1-t2' => function (Bancada $b): void {
                Afirma::texto($b->executar(self::AMOSTRA), 'TITULO', 'ROCK IN RIO 85');
            },
            'asm-5-e1-t3' => function (Bancada $b): void {
                $e = $b->executar(self::AMOSTRA);
                if (count(array_unique($e->chamadas)) < 6) {
                    throw new TesteFalhou('O programa precisa estar dividido em rotinas: o INICIO deveria chamar pelo menos 6 rotinas diferentes.');
                }
                Afirma::registradores($e, ['SP' => 0]);
            },
            'asm-5-e2-t1' => function (Bancada $b): void {
                Afirma::linha($b->executar(['VENDAS' => []] + self::AMOSTRA), 2, 'TOTAL: 0');
            },
            'asm-5-e2-t2' => function (Bancada $b): void {
                Afirma::linha($b->executar(['TITULO' => 'X'] + self::AMOSTRA), 1, 'X');
            },
            'asm-5-e2-t3' => function (Bancada $b): void {
                Afirma::linha($b->executar(['NBANDAS' => [0]] + self::AMOSTRA), 3, 'ORDENS: 1');
            },
            'asm-5-e3-t1' => function (Bancada $b): void {
                Afirma::linha($b->executar(['VENDAS' => [40000, 40000]] + self::AMOSTRA), 2, 'TOTAL: 65535');
            },
            'asm-5-e3-t2' => function (Bancada $b): void {
                $e = $b->executar(['NBANDAS' => [9]] + self::AMOSTRA);
                Afirma::linha($e, 3, 'ORDENS: ERRO');
                Afirma::terminouComInt21($e);
            },
            'asm-5-e3-t3' => function (Bancada $b): void {
                $quadros = [];
                $chamadas = 0;
                $antes = function (Maquina $m, Instrucao $i) use (&$quadros, &$chamadas): void {
                    $alvo = $i->operandos[0]->nome ?? null;
                    if ($i->mnemonico === 'CALL' && in_array($alvo, self::ROTINAS, true)) {
                        $chamadas++;
                        $quadros[] = [$alvo, $m->reg('SP'), [$m->reg('BX'), $m->reg('CX'), $m->reg('SI'), $m->reg('DI')]];
                    }
                };
                $depois = function (Maquina $m, Instrucao $i) use (&$quadros): void {
                    $topo = end($quadros);
                    if ($i->mnemonico === 'RET' && $topo !== false && $m->reg('SP') === $topo[1]) {
                        array_pop($quadros);
                        if ([$m->reg('BX'), $m->reg('CX'), $m->reg('SI'), $m->reg('DI')] !== $topo[2]) {
                            throw new TesteFalhou("A rotina {$topo[0]} não preservou BX, CX, SI e DI.");
                        }
                    }
                };
                $b->executar(self::AMOSTRA, antes: $antes, depois: $depois);
                if ($chamadas === 0) {
                    throw new TesteFalhou('Nenhuma das rotinas esperadas foi chamada.');
                }
            },
            'asm-5-e3-t4' => function (Bancada $b): void {
                $e = $b->executar(['VENDAS' => array_fill(0, 200, 50)] + self::AMOSTRA);
                Afirma::linha($e, 2, 'TOTAL: 10000');
                Afirma::instrucoesAte($e, 2500);
            },
        ];
    }
}
