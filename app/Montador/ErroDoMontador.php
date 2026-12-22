<?php

namespace App\Montador;

use RuntimeException;

/** Erro do programa do jogador, com a linha (como o jogador a vê) quando se sabe qual é. */
abstract class ErroDoMontador extends RuntimeException
{
    public function __construct(string $mensagem, public readonly ?int $linha = null)
    {
        parent::__construct($mensagem);
    }

    /** Mensagem pronta para o jogador, com a linha na frente. */
    public function textoParaJogador(): string
    {
        return $this->linha === null ? $this->getMessage() : "Linha {$this->linha}: {$this->getMessage()}";
    }
}
