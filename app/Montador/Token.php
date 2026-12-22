<?php

namespace App\Montador;

/**
 * Uma peça de uma linha de Assembly.
 *
 * tipo: 'id' (valor em maiúsculas), 'num' (valor inteiro), 'str' (conteúdo do texto)
 * ou 'op' (pontuação: , : [ ] ( ) + - * / $ ?).
 */
final readonly class Token
{
    public function __construct(
        public string $tipo,
        public string|int $valor,
        public int $pos,
    ) {}

    public function ehOp(string $op): bool
    {
        return $this->tipo === 'op' && $this->valor === $op;
    }

    public function ehId(?string $nome = null): bool
    {
        return $this->tipo === 'id' && ($nome === null || $this->valor === $nome);
    }
}
