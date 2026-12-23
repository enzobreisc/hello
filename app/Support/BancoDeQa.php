<?php

namespace App\Support;

use InvalidArgumentException;

/**
 * O banco da QA de navegador. Os scripts de QA criam contas, visitantes e tentativas de verdade; eles rodam contra
 * um servidor ligado a este banco, nunca ao banco do jogo. O nome precisa terminar em `_qa`: é a trava que impede
 * `qa:banco` (que apaga e recria tudo) de tocar no banco do jogo por engano.
 */
final class BancoDeQa
{
    public const SUFIXO = '_qa';

    /** O banco da QA a partir do banco do jogo: `hello` vira `hello_qa`. */
    public static function nome(string $bancoDoJogo): string
    {
        return str_ends_with($bancoDoJogo, self::SUFIXO) ? $bancoDoJogo : $bancoDoJogo.self::SUFIXO;
    }

    /** Recusa qualquer banco que não seja de QA. */
    public static function exigir(string $banco): string
    {
        if (preg_match('/^[a-z0-9_]+'.self::SUFIXO.'$/', $banco) !== 1) {
            throw new InvalidArgumentException("\"{$banco}\" não é um banco de QA (o nome precisa terminar em ".self::SUFIXO.').');
        }

        return $banco;
    }
}
