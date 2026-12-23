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
            'jogador' => $jogador instanceof Jogador ? [
                'id' => $jogador->id,
                'nome' => $jogador->nome,
                'visitante' => $jogador->ehVisitante(),
                'modo' => $jogador->modo->value,
            ] : null,
            // Aviso de uma vez só (por exemplo "Conta criada"), vindo da sessão.
            'aviso' => fn () => $request->session()->get('aviso'),
        ];
    }
}
