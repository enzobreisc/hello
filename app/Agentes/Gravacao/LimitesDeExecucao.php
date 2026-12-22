<?php

namespace App\Agentes\Gravacao;

/** Limites de uma execução simulada. Nada passa do teto da plataforma (6 passos). */
final readonly class LimitesDeExecucao
{
    public const TETO_DE_PASSOS = 6;

    public int $passos;

    public function __construct(
        int $passos = self::TETO_DE_PASSOS,
        public ?int $tokens = null,
        public bool $pararAoRepetir = false,
    ) {
        $this->passos = max(1, min($passos, self::TETO_DE_PASSOS));
    }
}
