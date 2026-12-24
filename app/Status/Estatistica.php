<?php

namespace App\Status;

/**
 * Mediana e percentil sobre os tempos de correção. Feito em PHP e não no banco de propósito: o SQL do
 * projeto roda em SQLite nos testes e em PostgreSQL em produção, e `percentile_cont` só existe no segundo.
 *
 * Percentil pelo método do posto mais próximo (nearest-rank): para p% e n amostras, pega a amostra de posto
 * ceil(p·n/100) depois de ordenar. Com 5 valores, o p95 é o maior; com 20, é o 19º.
 */
final class Estatistica
{
    /**
     * Mediana em milissegundos. Com número par de amostras, é a média arredondada das duas do meio.
     *
     * @param  list<int>  $valores
     */
    public static function mediana(array $valores): ?int
    {
        if ($valores === []) {
            return null;
        }

        sort($valores);
        $n = count($valores);
        $meio = intdiv($n, 2);

        return $n % 2 === 1 ? $valores[$meio] : (int) round(($valores[$meio - 1] + $valores[$meio]) / 2);
    }

    /**
     * @param  list<int>  $valores
     * @param  int  $percentual  inteiro de 1 a 100 (evita erro de ponto flutuante no ceil)
     */
    public static function percentil(array $valores, int $percentual): ?int
    {
        if ($valores === []) {
            return null;
        }

        sort($valores);
        $posto = intdiv($percentual * count($valores) + 99, 100);

        return $valores[max(1, $posto) - 1];
    }
}
