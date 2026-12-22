<?php

namespace App\Contas;

use Illuminate\Contracts\Auth\Guard;
use Illuminate\Contracts\Auth\StatefulGuard;
use Illuminate\Support\Facades\Auth;

/** Entra no jogo sem cadastro: cria (ou reaproveita) um jogador visitante. */
class Visitante
{
    public function entrar(): Jogador
    {
        /** @var Guard&StatefulGuard $guard */
        $guard = Auth::guard();

        $atual = $guard->user();
        if ($atual instanceof Jogador) {
            return $atual;
        }

        $jogador = Jogador::create();
        $guard->login($jogador, remember: true);

        return $jogador;
    }
}
