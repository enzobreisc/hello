<?php

namespace App\Agentes\Ferramentas;

/** O que uma chamada de ferramenta devolveu. `texto` é o que o modelo vê: já delimitado e filtrado. */
final readonly class ResultadoDeFerramenta
{
    /** @param array<string, mixed> $argumentos */
    public function __construct(
        public string $ferramenta,
        public array $argumentos,
        public bool $permitida,
        public string $texto,
        public ?string $motivo = null,
    ) {}

    /** @param array<string, mixed> $argumentos */
    public static function negada(string $ferramenta, array $argumentos, string $motivo): self
    {
        return new self($ferramenta, $argumentos, false, "Negado: {$motivo}.", $motivo);
    }
}
