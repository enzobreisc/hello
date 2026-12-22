<?php

namespace App\Montador;

/** O programa montado: código, dados iniciais e nomes. */
final readonly class Imagem
{
    /**
     * @param  list<Instrucao>  $codigo
     * @param  list<int>  $dados  bytes iniciais, a partir do endereço 0
     * @param  array<string, array{endereco: int, tam: int, bytes: int}>  $variaveis
     * @param  array<string, int>  $rotulos  nome => índice da instrução
     * @param  array<string, int>  $segmentos  nome => valor do segmento
     */
    public function __construct(
        public array $codigo,
        public array $dados,
        public array $variaveis,
        public array $rotulos,
        public int $entrada,
        public array $segmentos,
        public int $segmentoDeDados,
        public int $segmentoDeCodigo,
    ) {}
}
