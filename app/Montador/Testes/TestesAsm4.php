<?php

namespace App\Montador\Testes;

use App\Montador\Afirma;
use App\Montador\Bancada;
use Closure;

/** Fatorial recursivo (asm-4). Os nomes e as ideias vêm de docs/testes/asm-4.md. */
final class TestesAsm4
{
    /** @return array<string, Closure(Bancada): void> */
    public static function casos(): array
    {
        return [
            'asm-4-e1-t1' => function (Bancada $b): void {
                $e = $b->executar(['N' => [5]]);
                Afirma::registradores($e, ['AX' => 0x78, 'BX' => 5]);
            },
            'asm-4-e1-t2' => function (Bancada $b): void {
                $e = $b->executar(['N' => [5]]);
                Afirma::registradores($e, ['SP' => 0]);
                Afirma::pilhaAte($e, 18);
            },
            'asm-4-e1-t3' => function (Bancada $b): void {
                $e = $b->executar(['N' => [3]], ['BX' => Bancada::SUJO]);
                Afirma::registradores($e, ['AX' => 6]);
            },
            'asm-4-e2-t1' => function (Bancada $b): void {
                $e = $b->executar(['N' => [0]]);
                Afirma::registradores($e, ['AX' => 1, 'DX' => 0]);
            },
            'asm-4-e2-t2' => function (Bancada $b): void {
                $e = $b->executar(['N' => [1]]);
                Afirma::registradores($e, ['AX' => 1]);
                Afirma::pilhaAte($e, 2);
            },
            'asm-4-e2-t3' => function (Bancada $b): void {
                Afirma::registradores($b->executar(['N' => [7]]), ['AX' => 0x13B0]);
            },
            'asm-4-e2-t4' => function (Bancada $b): void {
                $e = $b->executar(['N' => [8]]);
                Afirma::registradores($e, ['AX' => 0x9D80, 'DX' => 0]);
                Afirma::pilhaAte($e, 32);
            },
            'asm-4-e3-t1' => function (Bancada $b): void {
                $e = $b->executar(['N' => [9]]);
                Afirma::registradores($e, ['AX' => 0, 'DX' => 0xFFFF]);
                Afirma::instrucoesAte($e, 20);
            },
            'asm-4-e3-t2' => function (Bancada $b): void {
                $e = $b->executar(['N' => [0xFFFF]]);
                Afirma::registradores($e, ['AX' => 0, 'DX' => 0xFFFF]);
                Afirma::pilhaAte($e, 0);
            },
            'asm-4-e3-t3' => function (Bancada $b): void {
                $m = $b->maquina(['N' => [9]]);
                Bancada::exigirConclusao($m->executar());
                $m->poke(Bancada::endereco($m, 'N'), 5);
                $m->reiniciar();
                $e = Bancada::exigirConclusao($m->executar());
                Afirma::registradores($e, ['AX' => 0x78, 'DX' => 0]);
            },
        ];
    }
}
