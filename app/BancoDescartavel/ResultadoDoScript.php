<?php

namespace App\BancoDescartavel;

/** O script do jogador rodou (ou parou num erro, e então nada foi gravado). */
final readonly class ResultadoDoScript
{
    /** @param list<ResultadoDeComando> $comandos */
    public function __construct(
        public array $comandos,
        public int $duracaoMs,
        public ?string $erro = null,
        public ?string $sqlstate = null,
        public bool $estourouTempo = false,
    ) {}

    public function ok(): bool
    {
        return $this->erro === null;
    }

    public function ultimaConsulta(): ?ResultadoDeComando
    {
        for ($i = count($this->comandos) - 1; $i >= 0; $i--) {
            if ($this->comandos[$i]->devolveLinhas()) {
                return $this->comandos[$i];
            }
        }

        return null;
    }
}
