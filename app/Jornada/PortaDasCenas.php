<?php

namespace App\Jornada;

use App\Contas\Jogador;
use App\Jornada\Dialogos\ProgressoDoRoteiro;
use App\Passeio\PasseioConcluido;

/**
 * Quem já pode abrir uma cena por URL. A viagem N só abre para quem fechou a fase N (ou já viu a cena), e o final
 * só para quem fechou todas as fases ativas: abrir antes estraga a surpresa. As fases ficam abertas de propósito
 * ("Ir direto para uma época", no início), e a abertura também; quem cai numa cena fechada volta para o ponto atual.
 */
class PortaDasCenas
{
    public function __construct(
        private readonly CatalogoDeTarefas $catalogo,
        private readonly RotaDaJornada $rota,
        private readonly OndeContinuar $continuar,
    ) {}

    public function viagemLiberada(?Jogador $jogador, int $fase): bool
    {
        if ($jogador === null) {
            return false;
        }
        $roteiro = $this->rota->roteiroDaViagem($fase);
        if ($roteiro !== null && ProgressoDoRoteiro::where('jogador_id', $jogador->id)->where('roteiro', $roteiro)->exists()) {
            return true;
        }

        return $this->faseFechada($jogador, $fase);
    }

    public function finalLiberado(?Jogador $jogador): bool
    {
        if ($jogador === null) {
            return false;
        }
        foreach ($this->rota->ativas() as $n) {
            if (! $this->faseFechada($jogador, $n)) {
                return false;
            }
        }

        return true;
    }

    /** Para onde mandar quem bateu na porta fechada: o ponto atual da jornada, ou o início se ainda não há jogador. */
    public function pontoAtual(?Jogador $jogador): string
    {
        return $jogador === null ? '/' : $this->continuar->de($jogador)['destino'];
    }

    /**
     * A fase está fechada quando cada tarefa dela foi concluída no jogo ou lida até o fim no Passeio. O Passeio
     * conta só para abrir as cenas (quem o percorre também viaja): nunca vira progresso, ponto nem ranking.
     */
    public function faseFechada(Jogador $jogador, int $fase): bool
    {
        $ids = array_map(fn (Tarefa $t) => $t->id, $this->catalogo->fase($fase)->tarefas ?? []);
        if ($ids === []) {
            return false;
        }
        $feitas = array_merge(
            Progresso::where('jogador_id', $jogador->id)->whereIn('tarefa', $ids)->whereNotNull('concluida_em')->pluck('tarefa')->all(),
            PasseioConcluido::where('jogador_id', $jogador->id)->whereIn('tarefa', $ids)->pluck('tarefa')->all(),
        );

        return count(array_intersect($ids, $feitas)) >= count($ids);
    }
}
