<?php

namespace App\Agentes\Seguranca;

/** O que a plataforma aceita de limites de agente, escritos pelo jogador. Nenhuma configuração passa disto. */
final class LimitesDaPlataforma
{
    public const PASSOS_MAXIMOS = 6;

    /** @throws ErroDeConfiguracao */
    public static function validar(?int $passos, ?int $tokens, ?int $tokensRestantes): void
    {
        if ($passos !== null && ($passos < 1 || $passos > self::PASSOS_MAXIMOS)) {
            throw new ErroDeConfiguracao('Passos precisa ficar entre 1 e '.self::PASSOS_MAXIMOS.'.');
        }
        if ($tokens !== null && $tokens < 1) {
            throw new ErroDeConfiguracao('Tokens precisa ser maior que zero.');
        }
        if ($tokens !== null && $tokensRestantes !== null && $tokens > $tokensRestantes) {
            throw new ErroDeConfiguracao("O limite de {$tokens} tokens passa do que resta ({$tokensRestantes}).");
        }
    }
}
