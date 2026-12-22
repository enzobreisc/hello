<?php

namespace App\BancoDescartavel;

use RuntimeException;

/** Erro com texto próprio para o jogador (nunca traz dado do servidor nem de teste escondido). */
final class ErroDoBanco extends RuntimeException
{
    public function __construct(string $mensagem, public readonly ?string $sqlstate = null)
    {
        parent::__construct($mensagem);
    }
}
