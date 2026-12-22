<?php

namespace App\Montador\Testes;

use App\Montador\Afirma;
use App\Montador\Bancada;
use Closure;

/** Imprimir em decimal (asm-3). Os nomes e as ideias vêm de docs/testes/asm-3.md. */
final class TestesAsm3
{
    /** @return array<string, Closure(Bancada): void> */
    public static function casos(): array
    {
        $imprime = fn (int $valor, int $sinal, string $esperado): Closure => function (Bancada $b) use ($valor, $sinal, $esperado): void {
            Afirma::saida($b->executar(['VALOR' => [$valor], 'SINAL' => [$sinal]]), $esperado);
        };

        return [
            'asm-3-e1-t1' => $imprime(1985, 0, "1985\r\n"),
            'asm-3-e1-t2' => $imprime(120, 0, "120\r\n"),
            'asm-3-e1-t3' => function (Bancada $b): void {
                $e = $b->executar(['VALOR' => [1985], 'SINAL' => [0]]);
                Afirma::registradores($e, ['SP' => 0]);
            },
            'asm-3-e2-t1' => $imprime(0, 0, "0\r\n"),
            'asm-3-e2-t2' => $imprime(7, 0, "7\r\n"),
            'asm-3-e2-t3' => $imprime(100, 0, "100\r\n"),
            'asm-3-e2-t4' => $imprime(0xFFFF, 0, "65535\r\n"),
            'asm-3-e3-t1' => $imprime(0xF83F, 1, "-1985\r\n"),
            'asm-3-e3-t2' => $imprime(0xFFFF, 1, "-1\r\n"),
            'asm-3-e3-t3' => $imprime(0x8000, 1, "-32768\r\n"),
        ];
    }
}
