<?php

namespace App\Montador\Testes;

use App\Montador\Afirma;
use App\Montador\Bancada;
use Closure;

/** Somar uma lista (asm-1). Os nomes e as ideias vêm de docs/testes/asm-1.md. */
final class TestesAsm1
{
    /** @return array<string, Closure(Bancada): void> */
    public static function casos(): array
    {
        return [
            'asm-1-e1-t1' => function (Bancada $b): void {
                $e = $b->executar(['NUMS' => [12, 7, 30, 1, 5]]);
                Afirma::registradores($e, ['AX' => 0x37, 'SI' => 0x0A, 'CX' => 0]);
            },
            'asm-1-e1-t2' => function (Bancada $b): void {
                $e = $b->executar(['NUMS' => [3, 4]]);
                Afirma::registradores($e, ['AX' => 7, 'SI' => 4]);
            },
            'asm-1-e1-t3' => function (Bancada $b): void {
                $e = $b->executar(['NUMS' => [1, 1]]);
                Afirma::registradores($e, ['AX' => 2]);
            },
            'asm-1-e2-t1' => function (Bancada $b): void {
                $e = $b->executar(['NUMS' => []]);
                Afirma::registradores($e, ['AX' => 0, 'CX' => 0, 'SI' => 0]);
                Afirma::instrucoesAte($e, 12);
            },
            'asm-1-e2-t2' => function (Bancada $b): void {
                $e = $b->executar(['NUMS' => [42]]);
                Afirma::registradores($e, ['AX' => 0x2A, 'SI' => 2]);
            },
            'asm-1-e2-t3' => function (Bancada $b): void {
                $e = $b->executar(['NUMS' => [0, 0, 0]]);
                Afirma::registradores($e, ['AX' => 0, 'SI' => 6]);
            },
            'asm-1-e3-t1' => function (Bancada $b): void {
                $e = $b->executar(['NUMS' => [40000, 30000]]);
                Afirma::registradores($e, ['AX' => 0xFFFF]);
            },
            'asm-1-e3-t2' => function (Bancada $b): void {
                $e = $b->executar(['NUMS' => array_fill(0, 1000, 1)]);
                Afirma::registradores($e, ['AX' => 1000, 'SI' => 0x07D0]);
                Afirma::instrucoesAte($e, 6000);
            },
            'asm-1-e3-t3' => function (Bancada $b): void {
                $e = $b->executar(['NUMS' => array_fill(0, 1000, 100)]);
                Afirma::registradores($e, ['AX' => 0xFFFF]);
                Afirma::instrucoesAte($e, 3000);
            },
        ];
    }
}
