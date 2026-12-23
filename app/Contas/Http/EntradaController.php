<?php

namespace App\Contas\Http;

use App\Contas\Entrada;
use App\Contas\Jogador;
use App\Contas\ResumoDoProgresso;
use App\Contas\TrocaDeProgresso;
use Illuminate\Contracts\Auth\Guard;
use Illuminate\Contracts\Auth\StatefulGuard;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class EntradaController
{
    /** Quanto tempo a escolha de progresso espera depois de a senha ser conferida. */
    private const VALIDADE_DA_ESCOLHA = 600;

    public function formulario(Request $request): Response|RedirectResponse
    {
        if ($this->logadoEmConta($request)) {
            return redirect()->route('inicio');
        }

        return Inertia::render('conta/Entrar', ['visitante' => $request->user() instanceof Jogador]);
    }

    public function entrar(EntrarRequest $request, Entrada $entrada, ResumoDoProgresso $resumo, TrocaDeProgresso $troca): RedirectResponse
    {
        if ($this->logadoEmConta($request)) {
            return redirect()->route('inicio');
        }

        $conta = $entrada->autenticar(
            (string) $request->validated('email'),
            (string) $request->validated('password'),
            (string) $request->ip(),
        );
        $lembrar = $request->boolean('lembrar', true);

        $atual = $request->user();
        $visitante = $atual instanceof Jogador && $atual->ehVisitante() ? $atual : null;

        if ($visitante !== null && $resumo->temProgresso($visitante)) {
            // A senha já foi conferida. Nada muda ainda: a pessoa escolhe qual progresso fica.
            $request->session()->regenerate();
            $request->session()->put('conta.escolha', [
                'conta' => $conta->id,
                'visitante' => $visitante->id,
                'lembrar' => $lembrar,
                'ate' => now()->getTimestamp() + self::VALIDADE_DA_ESCOLHA,
            ]);

            return redirect()->route('entrar.escolha');
        }

        if ($visitante !== null) {
            $troca->manterConta($visitante, $conta);
        }
        $this->abrirSessao($request, $conta, $lembrar);

        return redirect()->route('inicio');
    }

    public function escolha(Request $request, ResumoDoProgresso $resumo): Response|RedirectResponse
    {
        $par = $this->parDaEscolha($request);
        if ($par === null) {
            return redirect()->route('entrar');
        }
        [$visitante, $conta] = $par;

        return Inertia::render('conta/Escolher', [
            'visitante' => $resumo->de($visitante),
            'conta' => [...$resumo->de($conta), 'nome' => $conta->nome, 'email' => $conta->email],
        ]);
    }

    public function decidir(Request $request, TrocaDeProgresso $troca): RedirectResponse
    {
        $manter = $request->validate(['manter' => ['required', 'in:conta,visitante']], [
            'manter.required' => 'Escolha qual progresso manter.',
            'manter.in' => 'Escolha qual progresso manter.',
        ])['manter'];

        $par = $this->parDaEscolha($request);
        if ($par === null) {
            return redirect()->route('entrar');
        }
        [$visitante, $conta] = $par;
        /** @var array{lembrar: bool} $escolha */
        $escolha = $request->session()->pull('conta.escolha');

        $jogador = $manter === 'conta'
            ? $troca->manterConta($visitante, $conta)
            : $troca->manterVisitante($visitante, $conta);
        $this->abrirSessao($request, $jogador, $escolha['lembrar']);

        return redirect()->route('inicio');
    }

    private function abrirSessao(Request $request, Jogador $jogador, bool $lembrar): void
    {
        /** @var Guard&StatefulGuard $guard */
        $guard = Auth::guard();
        $guard->login($jogador, $lembrar);

        // Entrar muda o nível de acesso: um identificador de sessão novo impede a fixação de sessão.
        $request->session()->regenerate();
        $request->session()->regenerateToken();
    }

    /**
     * O visitante e a conta da escolha pendente, lidos da sessão (nunca do pedido). Vale só enquanto o
     * mesmo visitante segue logado e o prazo não acabou; senão a escolha é descartada.
     *
     * @return array{0: Jogador, 1: Jogador}|null
     */
    private function parDaEscolha(Request $request): ?array
    {
        $escolha = $request->session()->get('conta.escolha');
        $atual = $request->user();

        if (is_array($escolha) && $atual instanceof Jogador && $atual->ehVisitante()
            && $escolha['visitante'] === $atual->id && $escolha['ate'] >= now()->getTimestamp()) {
            $conta = Jogador::find($escolha['conta']);
            if ($conta !== null && ! $conta->ehVisitante()) {
                return [$atual, $conta];
            }
        }

        $request->session()->forget('conta.escolha');

        return null;
    }

    private function logadoEmConta(Request $request): bool
    {
        $atual = $request->user();

        return $atual instanceof Jogador && ! $atual->ehVisitante();
    }
}
