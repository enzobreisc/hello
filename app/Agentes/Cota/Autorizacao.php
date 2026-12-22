<?php

namespace App\Agentes\Cota;

/** Resposta do controle de cota: pode rodar ao vivo ou não, e por quê. */
final readonly class Autorizacao
{
    private function __construct(
        public bool $permitida,
        public ?string $motivo = null,
        public ?RegistroDeUso $reserva = null,
    ) {}

    public static function liberada(RegistroDeUso $reserva): self
    {
        return new self(true, null, $reserva);
    }

    public static function negada(string $motivo): self
    {
        return new self(false, $motivo);
    }
}
