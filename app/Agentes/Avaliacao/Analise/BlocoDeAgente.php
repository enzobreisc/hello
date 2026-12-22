<?php

namespace App\Agentes\Avaliacao\Analise;

/** Um bloco "Agente N · arquivos" do plano do jogador. */
final class BlocoDeAgente
{
    /**
     * @param  list<string>  $arquivos
     * @param  list<int>  $depende
     */
    public function __construct(
        public int $n,
        public array $arquivos = [],
        public bool $soLeitura = false,
        public string $pronto = '',
        public ?int $tempo = null,
        public array $depende = [],
        public string $seFalhar = '',
    ) {}
}
