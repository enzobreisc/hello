<?php

namespace App\Jornada\Http;

use App\Jornada\CatalogoDeTarefas;
use Inertia\Inertia;
use Inertia\Response;

class PaginasController
{
    public function inicio(): Response
    {
        return Inertia::render('Inicio');
    }

    public function abertura(): Response
    {
        return Inertia::render('Abertura');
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

    public function viagem(int $n): Response
    {
        abort_unless($n >= 1 && $n <= (int) config('hello.viagens'), 404);

        return Inertia::render('Viagem', ['numero' => $n]);
    }

    public function final(): Response
    {
        return Inertia::render('Final');
    }
}
