<?php

namespace App\Status\Http;

use App\Status\PainelDeStatus;
use Illuminate\Support\Facades\Cache;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Página pública de status (`/status`). Os números ficam em cache por um minuto no servidor: uma visita não
 * consulta o banco, e a página não manda cabeçalho de cache público (o Inertia põe os dados do visitante).
 */
final class StatusController
{
    public const CHAVE = 'status:painel';

    public const CACHE_SEGUNDOS = 60;

    public function __invoke(PainelDeStatus $painel): Response
    {
        $dados = Cache::remember(self::CHAVE, self::CACHE_SEGUNDOS, fn () => $painel->gerar());

        return Inertia::render('Status', $dados);
    }
}
