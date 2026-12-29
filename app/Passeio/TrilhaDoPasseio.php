<?php

namespace App\Passeio;

use App\Contas\Jogador;
use App\Jornada\CatalogoDeTarefas;
use App\Jornada\Fase;
use App\Jornada\PortaDasCenas;
use App\Jornada\RotaDaJornada;
use App\Jornada\Tarefa;

/**
 * A ordem do Passeio: as tarefas das fases ativas, fase a fase, e para onde ir depois de cada uma.
 * Só decide o caminho; nunca grava progresso do jogo.
 */
class TrilhaDoPasseio
{
    public function __construct(
        private readonly CatalogoDeTarefas $catalogo,
        private readonly RotaDaJornada $rota,
        private readonly PortaDasCenas $porta,
    ) {}

    /** A tarefa, se existir e a fase dela estiver ativa. */
    public function tarefa(string $id): ?Tarefa
    {
        $tarefa = $this->catalogo->tarefa($id);

        return $tarefa !== null && $this->rota->ativa($tarefa->fase) ? $tarefa : null;
    }

    public function fase(Tarefa $tarefa): ?Fase
    {
        return $this->catalogo->fase($tarefa->fase);
    }

    /** @return array{n: int, total: int} a posição (1-based) da tarefa na fase dela */
    public function posicao(Tarefa $tarefa): array
    {
        $ids = array_map(fn (Tarefa $t) => $t->id, $this->fase($tarefa)->tarefas ?? []);
        $i = array_search($tarefa->id, $ids, true);

        return ['n' => $i === false ? 1 : $i + 1, 'total' => max(1, count($ids))];
    }

    /** O id da tarefa anterior na mesma fase, ou null na primeira. */
    public function anterior(Tarefa $tarefa): ?string
    {
        $i = $this->indice($tarefa);

        return $i > 0 ? $this->fase($tarefa)->tarefas[$i - 1]->id : null;
    }

    /** A primeira tarefa das fases ativas que o jogador ainda não leu até o fim, ou null se leu todas. */
    public function primeiraPendente(int $jogadorId): ?string
    {
        $feitas = PasseioConcluido::where('jogador_id', $jogadorId)->pluck('tarefa')->all();
        foreach ($this->rota->ativas() as $n) {
            foreach ($this->catalogo->fase($n)->tarefas ?? [] as $t) {
                if (! in_array($t->id, $feitas, true)) {
                    return $t->id;
                }
            }
        }

        return null;
    }

    /**
     * Para onde levar quem acabou de concluir esta tarefa: a próxima da fase; ao fechar a fase, a viagem
     * (ou a ponte) e, na última, a tela final. Se ainda falta alguma da fase (quem pulou), a primeira que falta.
     *
     * @return array{tipo: 'tarefa'|'viagem'|'final', destino: string}
     */
    public function depoisDe(Tarefa $tarefa, ?Jogador $jogador): array
    {
        $tarefas = $this->fase($tarefa)->tarefas ?? [];
        $i = $this->indice($tarefa);
        if ($i >= 0 && $i < count($tarefas) - 1) {
            return ['tipo' => 'tarefa', 'destino' => '/passeio/'.$tarefas[$i + 1]->id];
        }

        if ($jogador !== null && ! $this->porta->faseFechada($jogador, $tarefa->fase)) {
            $feitas = PasseioConcluido::where('jogador_id', $jogador->id)->pluck('tarefa')->all();
            foreach ($tarefas as $t) {
                if (! in_array($t->id, $feitas, true)) {
                    return ['tipo' => 'tarefa', 'destino' => '/passeio/'.$t->id];
                }
            }
        }

        return $this->rota->proximaDe($tarefa->fase) === null
            ? ['tipo' => 'final', 'destino' => '/final?passeio=1']
            : ['tipo' => 'viagem', 'destino' => "/viagem/{$tarefa->fase}?passeio=1"];
    }

    private function indice(Tarefa $tarefa): int
    {
        foreach ($this->fase($tarefa)->tarefas ?? [] as $i => $t) {
            if ($t->id === $tarefa->id) {
                return $i;
            }
        }

        return -1;
    }
}
