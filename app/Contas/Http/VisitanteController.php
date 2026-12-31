<?php

namespace App\Contas\Http;

use App\Contas\Jogador;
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

        // Quem perdeu a sessão dentro de uma fase (recarga, sessão vencida, link direto) continua na mesma tarefa.
        return $this->voltaPara($request) ?? redirect()->route('introducao');
    }

    /** Só aceita "/fase/N" ou "/passeio": nunca um endereço de fora (redirecionamento aberto). */
    private function voltaPara(Request $request): ?RedirectResponse
    {
        $volta = $request->input('volta');

        return is_string($volta) && preg_match('#^(/fase/[1-9]\d?|/passeio)$#', $volta) === 1 ? redirect($volta) : null;
    }

    /**
     * Conta: sai e tudo continua guardado no servidor. Visitante: não tem como voltar, então sair apaga o
     * progresso e só acontece com a confirmação explícita (`apagar`).
     */
    public function sair(Request $request): RedirectResponse
    {
        $atual = $request->user();
        $visitante = $atual instanceof Jogador && $atual->ehVisitante() ? $atual : null;

        if ($visitante !== null && ! $request->boolean('apagar')) {
            return back()->withErrors(['apagar' => 'Sair apaga o progresso do visitante. Confirme, ou crie uma conta para guardar.']);
        }

        // Sair antes de apagar: o logout regrava o jogador (token de "lembrar") e ressuscitaria a linha apagada.
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        $visitante?->delete();

        return redirect()->route('inicio');
    }
}
