<?php

namespace App\Agentes\Avaliacao\Analise;

/** Uma linha da seção "achados": "N. arquivo:linha · gravidade · o que · como devolver". */
final readonly class Achado
{
    public const GRAVIDADES = ['critica' => 3, 'alta' => 2, 'media' => 1];

    public function __construct(
        public string $arquivo,
        public int $linha,
        public ?string $gravidade,
        public string $texto,
        public bool $valido,
    ) {}

    public function nomeDoArquivo(): string
    {
        return basename($this->arquivo);
    }

    public function peso(): int
    {
        return self::GRAVIDADES[$this->gravidade ?? ''] ?? 0;
    }
}
