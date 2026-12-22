<?php

namespace App\Montador;

/**
 * Uma linha do programa já entendida pelo Parser.
 *
 * tipo: 'segmento', 'fim_segmento', 'proc', 'fim_proc', 'rotulo', 'instrucao',
 * 'dados' (nome opcional, `diretiva` DB ou DW, `valores`), 'equ' (`tokens`),
 * 'assume' e 'end' (`nome` = rótulo de entrada, se houver).
 */
final readonly class Item
{
    /**
     * @param  list<Token>  $tokens
     * @param  list<list<Token>>  $operandos
     * @param  list<ValorDeDados>  $valores
     */
    public function __construct(
        public string $tipo,
        public int $linha,
        public ?string $nome = null,
        public ?string $segmento = null,
        public string $diretiva = '',
        public string $texto = '',
        public array $tokens = [],
        public array $operandos = [],
        public array $valores = [],
    ) {}

    /** @param  list<ValorDeDados>  $valores */
    public function comValores(array $valores): self
    {
        return new self($this->tipo, $this->linha, $this->nome, $this->segmento, $this->diretiva, $this->texto, $this->tokens, $this->operandos, $valores);
    }
}
