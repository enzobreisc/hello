<?php

namespace App\Correcao;

use App\Jornada\Tarefa;

/**
 * Corretor que também sabe devolver o exemplo visível (o código do jogador rodando nos dados
 * dele, como o traço do Assembly). O exemplo não é um teste escondido: não revela nada que o
 * jogador já não tenha escrito.
 */
interface CorretorComExemplo extends Corretor
{
    /**
     * @return array<string, mixed>|null
     */
    public function exemplo(Tentativa $tentativa, Tarefa $tarefa): ?array;
}
