<?php

namespace App\Montador;

/**
 * Um operando já resolvido.
 *
 * tipo: 'reg' (registrador de dados), 'seg' (DS, ES, SS, CS), 'imm' (constante em `valor`),
 * 'mem' (endereço efetivo = `base` + `indice` + `desloc`, tamanho `tam` ou null se ainda não se sabe)
 * ou 'rot' (alvo de salto, índice da instrução em `valor`, nome em `nome`).
 */
final class Operando
{
    public function __construct(
        public readonly string $tipo,
        public readonly ?string $nome = null,
        public ?int $tam = null,
        public readonly int $valor = 0,
        public readonly ?string $base = null,
        public readonly ?string $indice = null,
    ) {}
}
