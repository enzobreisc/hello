<?php

namespace App\Correcao;

/** O que um corretor devolve por teste. O navegador só vê nome, se passou e a mensagem. */
final readonly class ResultadoDeTeste
{
    public function __construct(
        public string $nome,
        public bool $passou,
        public ?string $mensagem = null,
    ) {}
}
