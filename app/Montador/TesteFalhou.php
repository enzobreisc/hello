<?php

namespace App\Montador;

use RuntimeException;

/**
 * Um teste escondido reprovou. A mensagem vai ao jogador: nunca cita entradas nem saídas esperadas.
 *
 * `exemplo` é o "obtido x esperado" da conferência. Só o corretor decide se ele sai: apenas no teste que
 * roda o exemplo do enunciado (o que o jogador já vê), nunca nos escondidos.
 */
final class TesteFalhou extends RuntimeException
{
    public ?string $exemplo = null;

    public static function comExemplo(string $mensagem, string $exemplo): self
    {
        $falha = new self($mensagem);
        $falha->exemplo = $exemplo;

        return $falha;
    }
}
