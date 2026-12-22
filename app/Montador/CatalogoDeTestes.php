<?php

namespace App\Montador;

use App\Montador\Testes\TestesAsm1;
use App\Montador\Testes\TestesAsm2;
use App\Montador\Testes\TestesAsm3;
use App\Montador\Testes\TestesAsm4;
use App\Montador\Testes\TestesAsm5;
use Closure;

/**
 * Os testes escondidos da fase de Assembly, por id (`asm-1-e2-t1`).
 * Ficam só no servidor: o JSON das tarefas guarda apenas o id e o nome de cada teste.
 */
final class CatalogoDeTestes
{
    /** @return array<string, Closure(Bancada): void> */
    public static function todos(): array
    {
        return [
            ...TestesAsm1::casos(),
            ...TestesAsm2::casos(),
            ...TestesAsm3::casos(),
            ...TestesAsm4::casos(),
            ...TestesAsm5::casos(),
        ];
    }

    /** @return Closure(Bancada): void|null */
    public static function caso(string $id): ?Closure
    {
        return self::todos()[$id] ?? null;
    }
}
