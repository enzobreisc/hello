<?php

namespace App\Montador;

/** Uma instrução pronta para rodar. `tam` é 1 (byte) ou 2 (palavra), quando a instrução tem tamanho. */
final readonly class Instrucao
{
    /** @param list<Operando> $operandos */
    public function __construct(
        public string $mnemonico,
        public array $operandos,
        public int $linha,
        public string $texto,
        public ?int $tam = null,
    ) {}
}
