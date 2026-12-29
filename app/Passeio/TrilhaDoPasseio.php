<?php

namespace App\Passeio;

use App\Contas\Jogador;
use App\Jornada\CatalogoDeTarefas;
use App\Jornada\Fase;
use App\Jornada\RotaDaJornada;
use App\Jornada\Tarefa;

/**
 * A ordem do Passeio: uma tarefa por fase ativa (`ListaDoPasseio`), época a época, e para onde ir depois de cada uma.
 * Só decide o caminho; nunca grava progresso do jogo.
 */
class TrilhaDoPasseio
{
    public function __construct(
        private readonly CatalogoDeTarefas $catalogo,
        private readonly RotaDaJornada $rota,
        private readonly ListaDoPasseio $lista,
    ) {}

    /** A tarefa, se for da trilha e a fase dela estiver ativa. Fora da trilha é null (404 no controller). */
    public function tarefa(string $id): ?Tarefa
    {
        if (! $this->lista->contem($id)) {
            return null;
        }
        $tarefa = $this->catalogo->tarefa($id);

        return $tarefa !== null && $this->rota->ativa($tarefa->fase) ? $tarefa : null;
    }

    public function fase(Tarefa $tarefa): ?Fase
    {
        return $this->catalogo->fase($tarefa->fase);
    }

    /**
     * Os ids da trilha nas fases ativas, na ordem das épocas.
     *
     * @return list<string>
     */
    public function ids(): array
    {
        $ids = array_values(array_filter($this->lista->ids(), fn (string $id) => $this->tarefa($id) !== null));
        usort($ids, fn (string $a, string $b) => $this->catalogo->tarefa($a)->fase <=> $this->catalogo->tarefa($b)->fase);

        return $ids;
    }

    /** @return array{n: int, total: int} a posição (1-based) da tarefa na trilha */
    public function posicao(Tarefa $tarefa): array
    {
        $ids = $this->ids();
        $i = array_search($tarefa->id, $ids, true);

        return ['n' => $i === false ? 1 : $i + 1, 'total' => max(1, count($ids))];
    }

    /** O id da tarefa anterior da trilha (a época anterior), ou null na primeira. */
    public function anterior(Tarefa $tarefa): ?string
    {
        $ids = $this->ids();
        $i = array_search($tarefa->id, $ids, true);

        return is_int($i) && $i > 0 ? $ids[$i - 1] : null;
    }

    /** A primeira tarefa da trilha que o jogador ainda não leu até o fim, ou null se leu todas. */
    public function primeiraPendente(int $jogadorId): ?string
    {
        $feitas = PasseioConcluido::where('jogador_id', $jogadorId)->pluck('tarefa')->all();
        foreach ($this->ids() as $id) {
            if (! in_array($id, $feitas, true)) {
                return $id;
            }
        }

        return null;
    }

    /**
     * Para onde levar quem acabou de concluir esta tarefa. Cada tarefa da trilha fecha a época dela: a viagem
     * para a próxima época ou, na última época, a tela final. Se ainda falta alguma da trilha (quem pulou) e
     * não há próxima época, a primeira que falta.
     *
     * @return array{tipo: 'tarefa'|'viagem'|'final', destino: string}
     */
    public function depoisDe(Tarefa $tarefa, ?Jogador $jogador): array
    {
        if ($this->rota->proximaDe($tarefa->fase) !== null) {
            return ['tipo' => 'viagem', 'destino' => "/viagem/{$tarefa->fase}?passeio=1"];
        }

        $pendente = $jogador === null ? null : $this->primeiraPendente($jogador->id);
        if ($pendente !== null) {
            return ['tipo' => 'tarefa', 'destino' => '/passeio/'.$pendente];
        }

        return ['tipo' => 'final', 'destino' => '/final?passeio=1'];
    }
}
