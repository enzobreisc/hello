<?php

namespace App\Montador;

/**
 * Resultado de uma expressão em tempo de montagem.
 *
 * tipo: 'num' (constante), 'mem' (endereço de uma variável, `tam` = 1 ou 2 se vier de DB/DW)
 * ou 'seg' (valor de segmento, como em MOV AX, DADOS).
 */
final readonly class Valor
{
    public function __construct(
        public int $v,
        public string $tipo = 'num',
        public ?int $tam = null,
    ) {}
}
