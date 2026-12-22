<?php

namespace App\Montador;

/** Uma linha do fonte já separada em tokens. `numero` é o que o jogador vê na tela. */
final readonly class LinhaLexica
{
    /** @param list<Token> $tokens */
    public function __construct(
        public int $numero,
        public string $texto,
        public array $tokens,
    ) {}
}
