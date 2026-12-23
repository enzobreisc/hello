<?php

namespace App\Contas\Http;

use App\Contas\Cadastro;
use App\Contas\Jogador;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ContaController
{
    public function criar(Request $request): Response|RedirectResponse
    {
        if ($this->jaTemConta($request)) {
            return redirect()->route('inicio');
        }

        return Inertia::render('conta/Criar', [
            'visitante' => $request->user() instanceof Jogador,
        ]);
    }

    public function guardar(CriarContaRequest $request, Cadastro $cadastro): RedirectResponse
    {
        $atual = $request->user();
        $cadastro->criar(
            $atual instanceof Jogador ? $atual : null,
            (string) $request->validated('nome'),
            (string) $request->validated('email'),
            (string) $request->validated('password'),
        );

        // A conta nasce com outro nível de acesso: o identificador da sessão muda (fixação de sessão).
        $request->session()->regenerate();

        return redirect()->route('inicio')->with('aviso', 'Conta criada. Seu progresso fica guardado.');
    }

    private function jaTemConta(Request $request): bool
    {
        $atual = $request->user();

        return $atual instanceof Jogador && ! $atual->ehVisitante();
    }
}
