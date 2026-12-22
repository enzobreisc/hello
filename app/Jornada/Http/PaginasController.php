<?php

namespace App\Jornada\Http;

use App\Jornada\CatalogoDeTarefas;
use App\Jornada\Dialogos\ProgressoDoRoteiro;
use App\Jornada\Dialogos\RepositorioDeRoteiros;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PaginasController
{
    public function inicio(): Response
    {
        return Inertia::render('Inicio');
    }

    public function abertura(Request $request, RepositorioDeRoteiros $roteiros): Response
    {
        return Inertia::render('Abertura', $this->roteiro($request, $roteiros, 'abertura'));
    }

    public function fase(int $n, CatalogoDeTarefas $catalogo): Response
    {
        $fase = $catalogo->fase($n);
        abort_if($fase === null, 404);

        return Inertia::render('Fase', [
            'fase' => $fase->paraNavegador(),
            'total' => count($catalogo->fases()),
        ]);
    }

    public function viagem(Request $request, int $n, RepositorioDeRoteiros $roteiros): Response
    {
        abort_unless($n >= 1 && $n <= (int) config('hello.viagens'), 404);

        return Inertia::render('Viagem', ['numero' => $n, ...$this->roteiro($request, $roteiros, "viagem{$n}")]);
    }

    public function final(Request $request, RepositorioDeRoteiros $roteiros): Response
    {
        return Inertia::render('Final', $this->roteiro($request, $roteiros, 'final'));
    }

    /**
     * O roteiro validado no servidor e, se houver jogador e o nó salvo ainda
     * existir neste roteiro, onde ele parou.
     *
     * @return array{roteiro: array<string, mixed>, progresso: array<string, mixed>|null}
     */
    private function roteiro(Request $request, RepositorioDeRoteiros $roteiros, string $id): array
    {
        $roteiro = $roteiros->paraNavegador($id);
        $progresso = null;

        $jogador = $request->user();
        if ($jogador !== null) {
            $salvo = ProgressoDoRoteiro::where('jogador_id', $jogador->getAuthIdentifier())->where('roteiro', $id)->first();
            $nos = $roteiros->nos($id);
            if ($salvo !== null && isset($nos[$salvo->no])) {
                $validas = array_values(array_filter(
                    $salvo->escolhas,
                    fn (array $e) => isset($nos[$e['no']]['escolhas'][$e['indice']]),
                ));
                $progresso = [
                    'no' => $salvo->no,
                    'escolhas' => $validas,
                    'concluido' => $salvo->concluido_em !== null,
                ];
            }
        }

        return ['roteiro' => $roteiro, 'progresso' => $progresso];
    }
}
