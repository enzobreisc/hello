<?php

namespace App\Http\Middleware;

use App\Contas\Jogador;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $jogador = $request->user();

        return [
            ...parent::share($request),
            // Sem o id do jogador: nenhuma página precisa dele no navegador (a página de status o veria em claro).
            'jogador' => $jogador instanceof Jogador ? [
                'nome' => $jogador->nome,
                'visitante' => $jogador->ehVisitante(),
                'modo' => $jogador->modo->value,
            ] : null,
            // Se a camada do escritório está ligada (o menu só mostra "Conquistas" com ela). Só um booleano.
            'escritorio_ligado' => config('hello.escritorio') === true,
            // Aviso de uma vez só (por exemplo "Conta criada"), vindo da sessão.
            'aviso' => fn () => $request->session()->get('aviso'),
        ];
    }
}
