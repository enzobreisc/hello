<?php

namespace App\Escritorio;

use App\Contas\Jogador;

/**
 * A prop `escritorio.estado` que o front lê. Lista fixa de campos, sem id de linha nem de jogador. Só lê (GET nunca
 * grava): as conquistas aparecem quando o POST de marcos as concede. Sem jogador, o estado vem vazio.
 */
final class EstadoDoEscritorio
{
    public function __construct(private readonly Lembrancas $lembrancas) {}

    /**
     * @return array{fase: int, marcos: list<array{objeto: string, visitas: int}>, conquistas: list<array{codigo: string, titulo: string}>, lembrancas: list<array{fase: int, codigo: string, titulo: string}>}
     */
    public function paraFase(int $fase, ?Jogador $jogador): array
    {
        if ($jogador === null) {
            return ['fase' => $fase, 'marcos' => [], 'conquistas' => [], 'lembrancas' => []];
        }

        return [
            'fase' => $fase,
            'marcos' => MarcoDoEscritorio::where('jogador_id', $jogador->id)->where('fase', $fase)->orderBy('id')->get(['objeto', 'visitas'])
                ->map(fn (MarcoDoEscritorio $m) => ['objeto' => $m->objeto, 'visitas' => $m->visitas])->all(),
            'conquistas' => Conquista::where('jogador_id', $jogador->id)->orderBy('id')->pluck('codigo')
                ->map(fn (string $codigo) => ['codigo' => $codigo, 'titulo' => Conquistas::titulo($codigo)])->all(),
            'lembrancas' => $this->lembrancas->de($jogador),
        ];
    }
}
