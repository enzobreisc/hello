<?php

namespace App\Agentes\Avaliacao\Analise;

/** A configuração de um agente escrita pelo jogador (md-3): ferramentas e limites. */
final class ConfigDeAgente
{
    /**
     * @param  list<string>  $ler  como o jogador escreveu, ainda sem validar
     * @param  list<string>  $escrever
     */
    public function __construct(
        public int $n,
        public array $ler = [],
        public array $escrever = [],
        public bool $terminal = false,
        public ?int $tokens = null,
        public ?int $passos = null,
        public string $aoRepetir = '',
    ) {}

    public function paraEAvisa(): bool
    {
        $texto = Texto::simples($this->aoRepetir);

        return str_contains($texto, 'parar') && str_contains($texto, 'avisar');
    }
}
