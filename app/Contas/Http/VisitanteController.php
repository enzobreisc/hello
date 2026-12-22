<?php

namespace App\Contas\Http;

use App\Contas\Visitante;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class VisitanteController
{
    public function entrar(Request $request, Visitante $visitante): RedirectResponse
    {
        $visitante->entrar();
        $request->session()->regenerate();

        return redirect()->route('abertura');
    }

    public function sair(Request $request): RedirectResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('inicio');
    }
}
