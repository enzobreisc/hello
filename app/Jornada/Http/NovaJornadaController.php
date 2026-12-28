<?php

namespace App\Jornada\Http;

use App\Contas\Jogador;
use App\Jornada\NovaJornada;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

/** Zera o avanço do jogador logado. Só mexe nas linhas dele: o jogador vem da sessão, nunca do pedido. */
class NovaJornadaController
{
    public function __invoke(Request $request): RedirectResponse
    {
        $jogador = $request->user();
        abort_unless($jogador instanceof Jogador, 401);

        // A confirmação de verdade é a da tela (o botão só envia depois do "Sim, apagar"). Aqui ela é obrigatória
        // para que um pedido sem essa intenção (um link, um formulário alheio) não zere nada.
        $request->validate(['confirmar' => ['required', 'accepted']]);

        NovaJornada::zerar($jogador);

        return redirect()->route('inicio');
    }
}
