<?php

namespace App\Jornada;

use App\Contas\Jogador;
use App\Correcao\Tentativa;
use App\Dificuldade\CalculadoraDoEstado;
use App\Dificuldade\Modo;
use App\Jornada\Pistas\RegistroDePistas;

/**
 * O que a página da fase sabe do jogador: tarefas concluídas, etapas já vencidas em cada
 * uma (a melhor tentativa), as pistas que ele mesmo liberou e o estado do modo de dificuldade
 * (modo da tarefa, se está travado, tentativas, pontos). Nada de teste escondido, solução nem restrição.
 */
class ProgressoDaFase
{
    public function __construct(
        private readonly RegistroDePistas $pistas,
        private readonly CalculadoraDoEstado $estados,
    ) {}

    /**
     * @return array{tarefas: array<string, array<string, mixed>>, concluida: bool, pontos_da_fase: int, pontos_total: int}
     */
    public function de(int $jogadorId, Fase $fase, ?Modo $preferencia = null): array
    {
        $preferencia ??= $this->preferenciaDe($jogadorId);

        $ids = array_map(fn (Tarefa $t) => $t->id, $fase->tarefas);
        $pontosPor = Progresso::where('jogador_id', $jogadorId)->whereIn('tarefa', $ids)->whereNotNull('concluida_em')->pluck('pontos', 'tarefa')->all();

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
        $total = 0;
        foreach ($fase->tarefas as $t) {
            $tarefas[$t->id] = $this->daTarefa($jogadorId, $t, $preferencia, $melhor[$t->id] ?? 0, $pontosPor);
            $total += (int) ($pontosPor[$t->id] ?? 0);
        }

        return [
            'tarefas' => $tarefas,
            'concluida' => $fase->tarefas !== [] && count(array_filter($tarefas, fn ($t) => $t['concluida'])) === count($fase->tarefas),
            // Os pontos desta fase e o total do jogador em todas as fases (tarefa com ajuda soma 0): o ranking lê daqui.
            'pontos_da_fase' => $total,
            'pontos_total' => (int) Progresso::where('jogador_id', $jogadorId)->whereNotNull('concluida_em')->sum('pontos'),
        ];
    }

    /**
     * O estado de uma tarefa para a tela. O servidor decide tudo: o navegador só mostra.
     *
     * @param  array<string, int>|null  $pontosPor  pontos já ganhos por tarefa (evita uma consulta por tarefa)
     * @return array<string, mixed>
     */
    public function daTarefa(int $jogadorId, Tarefa $t, Modo $preferencia, ?int $melhor = null, ?array $pontosPor = null): array
    {
        $estado = $this->estados->de($jogadorId, $t, $preferencia);
        $pontos = $pontosPor !== null
            ? (int) ($pontosPor[$t->id] ?? 0)
            : (int) Progresso::where('jogador_id', $jogadorId)->where('tarefa', $t->id)->whereNotNull('concluida_em')->value('pontos');

        return [
            'concluida' => $estado->concluida,
            'etapas' => $estado->concluida ? count($t->etapas) : max($melhor ?? 0, $estado->etapasOk),
            'dicas' => $this->pistas->resumo($jogadorId, $t, $estado->modo),
            'modo' => $estado->modo->value,
            'etapa' => $estado->etapa,
            'travado' => $estado->travado,
            'tentativas' => $estado->limiteDeTentativas === null ? null : [
                'usadas' => $estado->tentativasNaEtapa,
                'limite' => $estado->limiteDeTentativas,
                'restantes' => $estado->tentativasRestantes(),
            ],
            'falhas_na_etapa' => $estado->falhasNaEtapa,
            'ajuda_final_disponivel' => $estado->solucaoDisponivel,
            'com_ajuda' => $estado->comAjuda,
            'pontos' => $pontos,
        ];
    }

    /** Todas as tarefas da fase concluídas por este jogador. */
    public function faseConcluida(int $jogadorId, Fase $fase): bool
    {
        return $this->de($jogadorId, $fase)['concluida'];
    }

    private function preferenciaDe(int $jogadorId): Modo
    {
        $modo = Jogador::whereKey($jogadorId)->value('modo');

        return $modo instanceof Modo ? $modo : Modo::daTexto($modo);
    }
}
