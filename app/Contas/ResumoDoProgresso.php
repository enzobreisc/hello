<?php

namespace App\Contas;

use App\Correcao\Tentativa;
use App\Jornada\Dialogos\ProgressoDoRoteiro;
use App\Jornada\Progresso;

/** O que um jogador já fez: serve para decidir se há algo a perder e para a tela de escolha. */
class ResumoDoProgresso
{
    /** @return array{tarefas: int, tentativas: int, cenas: int} */
    public function de(Jogador $jogador): array
    {
        return [
            'tarefas' => Progresso::where('jogador_id', $jogador->id)->whereNotNull('concluida_em')->count(),
            'tentativas' => Tentativa::where('jogador_id', $jogador->id)->count(),
            'cenas' => ProgressoDoRoteiro::where('jogador_id', $jogador->id)->count(),
        ];
    }

    public function temProgresso(Jogador $jogador): bool
    {
        return array_sum($this->de($jogador)) > 0;
    }
}
