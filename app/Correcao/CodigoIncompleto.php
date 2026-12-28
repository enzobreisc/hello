<?php

namespace App\Correcao;

use RuntimeException;

/**
 * O código ainda tem lacuna (`____`) sem preencher. Não é erro do jogador nem teste reprovado: o corretor nem
 * roda os testes, e quem chamou desfaz a tentativa (não conta como falha, nem no limite do Difícil).
 */
final class CodigoIncompleto extends RuntimeException
{
    /** @param list<int> $linhas as linhas (como o jogador as vê) que ainda têm a lacuna */
    public static function nasLinhas(array $linhas): self
    {
        $linhas = array_values(array_unique($linhas));
        $mensagem = match (count($linhas)) {
            1 => "Linha {$linhas[0]}: falta preencher ____.",
            default => 'Linhas '.self::lista($linhas).': faltam preencher os ____.',
        };

        return new self($mensagem);
    }

    /** @param list<int> $linhas */
    private static function lista(array $linhas): string
    {
        $ultima = array_pop($linhas);

        return $linhas === [] ? (string) $ultima : implode(', ', $linhas).' e '.$ultima;
    }
}
