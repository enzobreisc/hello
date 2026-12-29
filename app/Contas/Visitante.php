<?php

namespace App\Contas;

use App\Dificuldade\Modo;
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

        // O modo escolhido na tela de escolha antes de o visitante existir fica na sessão.
        $jogador = Jogador::create([
            'modo' => Modo::daTexto(session('modo_escolhido')),
            'modo_escolhido_em' => session()->has('modo_escolhido') ? now() : null,
        ]);
        $guard->login($jogador, remember: true);

        return $jogador;
    }
}
