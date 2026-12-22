<?php

namespace App\Correcao;

use App\Jornada\Tarefa;

/** Cada fase tem um corretor atrás desta interface. */
interface Corretor
{
    /**
     * Roda o exemplo e os testes escondidos da tarefa contra o código da tentativa.
     *
     * @return list<ResultadoDeTeste>
     */
    public function corrigir(Tentativa $tentativa, Tarefa $tarefa): array;
}
