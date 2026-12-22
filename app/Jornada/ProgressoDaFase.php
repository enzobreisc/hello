<?php

namespace App\Jornada;

use App\Correcao\Tentativa;
use App\Jornada\Pistas\RegistroDePistas;

/**
 * O que a página da fase sabe do jogador: tarefas concluídas, etapas já vencidas em cada
 * uma (a melhor tentativa) e as pistas que ele mesmo liberou. Nada de teste escondido.
 */
class ProgressoDaFase
{
    public function __construct(private readonly RegistroDePistas $pistas) {}

    /**
     * @return array{tarefas: array<string, array{concluida: bool, etapas: int, dicas: array<string, mixed>}>, concluida: bool}
     */
    public function de(int $jogadorId, Fase $fase): array
    {
        $ids = array_map(fn (Tarefa $t) => $t->id, $fase->tarefas);
        $feitas = Progresso::where('jogador_id', $jogadorId)->whereIn('tarefa', $ids)->whereNotNull('concluida_em')->pluck('tarefa')->all();

        $melhor = [];
        $tentativas = Tentativa::where('jogador_id', $jogadorId)->whereIn('tarefa', $ids)->with('resultados')->get();
        $porTarefa = [];
        foreach ($fase->tarefas as $t) {
            $porTarefa[$t->id] = $t;
        }
        foreach ($tentativas as $tentativa) {
            $tarefa = $porTarefa[$tentativa->tarefa] ?? null;
            if ($tarefa === null) {
                continue;
            }
            $passou = $tentativa->resultados->sortBy('id')->pluck('passou')->map(fn ($p) => (bool) $p)->values()->all();
            $melhor[$tarefa->id] = max($melhor[$tarefa->id] ?? 0, $tarefa->etapasConcluidas($passou));
        }

        $tarefas = [];
        foreach ($fase->tarefas as $t) {
            $concluida = in_array($t->id, $feitas, true);
            $tarefas[$t->id] = [
                'concluida' => $concluida,
                'etapas' => $concluida ? count($t->etapas) : ($melhor[$t->id] ?? 0),
                'dicas' => $this->pistas->resumo($jogadorId, $t),
            ];
        }

        return [
            'tarefas' => $tarefas,
            'concluida' => $fase->tarefas !== [] && count(array_filter($tarefas, fn ($t) => $t['concluida'])) === count($fase->tarefas),
        ];
    }

    /** Todas as tarefas da fase concluídas por este jogador. */
    public function faseConcluida(int $jogadorId, Fase $fase): bool
    {
        return $this->de($jogadorId, $fase)['concluida'];
    }
}
