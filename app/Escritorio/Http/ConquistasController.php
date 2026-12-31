<?php

namespace App\Escritorio\Http;

use App\Contas\Jogador;
use App\Escritorio\PainelDeConquistas;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * GET /conquistas: a página dos selos e das lembranças. Só leitura do que o servidor já guardou (nunca grava, nunca
 * concede). Com o escritório desligado, 404, como o resto da camada. Visitante vale e vê tudo por ganhar.
 */
class ConquistasController
{
    public function __invoke(Request $request, PainelDeConquistas $painel): Response
    {
        abort_unless(config('hello.escritorio') === true, 404);

        $jogador = $request->user();

        return Inertia::render('Conquistas', $painel->para($jogador instanceof Jogador ? $jogador : null));
    }
}
