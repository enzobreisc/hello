<?php

namespace App\Agentes\Repositorio;

/**
 * Caminhos do repositório de mentira. O nome vem do modelo ou do texto do jogador, então é hostil:
 * resolvemos `.` e `..` ANTES de qualquer comparação, e o que sair da raiz vira nulo.
 */
final class Caminho
{
    /** @return string|null caminho relativo, com `/`, sem `.` nem `..`; nulo se for inválido ou escapar da raiz */
    public static function normalizar(mixed $bruto): ?string
    {
        if (! is_string($bruto) || $bruto === '' || strlen($bruto) > 300 || str_contains($bruto, "\0")) {
            return null;
        }

        $texto = str_replace('\\', '/', $bruto);

        // Absoluto, unidade de disco, home e URL não existem no repositório de mentira.
        if (str_starts_with($texto, '/') || str_starts_with($texto, '~') || preg_match('~^[A-Za-z]:|^[A-Za-z][A-Za-z0-9+.-]*://~', $texto) === 1) {
            return null;
        }

        $partes = [];
        foreach (explode('/', $texto) as $parte) {
            if ($parte === '' || $parte === '.') {
                continue;
            }
            if ($parte === '..') {
                if ($partes === []) {
                    return null;
                }
                array_pop($partes);

                continue;
            }
            $partes[] = $parte;
        }

        return $partes === [] ? null : implode('/', $partes);
    }

    /** Vale para o próprio caminho ou para qualquer coisa dentro dele, em fronteira de pasta (`docs` não casa `docsx`). */
    public static function dentroDe(string $caminho, string $base): bool
    {
        return $caminho === $base || str_starts_with($caminho, $base.'/');
    }
}
