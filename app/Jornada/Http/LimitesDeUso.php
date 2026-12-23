<?php

namespace App\Jornada\Http;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;

/**
 * Limites das rotas que gastam o servidor ou a cota de IA. Cada rota tem dois: um por jogador e outro por IP.
 * O do IP existe porque o visitante é grátis: sem ele, quem cria um visitante novo a cada pedido ganharia
 * um limite novo a cada vez.
 *
 * Nome => [por jogador/minuto, por IP/minuto].
 */
final class LimitesDeUso
{
    public const TENTATIVAS = 'tentativas';

    public const PISTAS = 'pistas';

    public const AGENTES = 'agentes';

    public const VISITANTES = 'visitantes';

    /** @var array<string, array{0: int, 1: int}> */
    public const VALORES = [
        self::TENTATIVAS => [30, 120],
        self::PISTAS => [20, 60],
        self::AGENTES => [6, 20],
        self::VISITANTES => [20, 30],
    ];

    public static function registrar(): void
    {
        foreach (self::VALORES as $nome => [$porJogador, $porIp]) {
            RateLimiter::for($nome, fn (Request $r) => [
                Limit::perMinute($porIp)->by("{$nome}:ip:{$r->ip()}"),
                Limit::perMinute($porJogador)->by("{$nome}:jogador:".($r->user()?->getAuthIdentifier() ?? 'anonimo')),
            ]);
        }
    }
}
