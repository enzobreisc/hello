<?php

namespace App\Montador;

/**
 * Um item da lista de uma diretiva DB/DW.
 *
 * tipo: 'expr' (expressão em `tokens`), 'texto' (`texto`), 'indef' (?),
 * 'dup' (`tokens` = contagem, `itens` = o que repetir) ou
 * 'lit' (`numeros` já prontos, usado ao trocar os dados de um teste).
 */
final readonly class ValorDeDados
{
    /**
     * @param  list<Token>  $tokens
     * @param  list<ValorDeDados>  $itens
     * @param  list<int>  $numeros
     */
    public function __construct(
        public string $tipo,
        public array $tokens = [],
        public string $texto = '',
        public array $itens = [],
        public array $numeros = [],
    ) {}
}
