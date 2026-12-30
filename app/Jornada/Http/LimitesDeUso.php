<?php

namespace App\Jornada\Http;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;

/**
 * Limites das rotas que gastam o servidor ou a cota de IA. Cada rota tem um limite por IP e, nas rotas com
 * jogador logado, outro por jogador. O do IP existe porque o visitante é grátis: sem ele, quem cria um
 * visitante novo a cada pedido ganharia um limite novo a cada vez.
 *
 * Criar visitante não tem jogador ainda (a sessão está vazia), então só vale o limite por IP. Sem isso, todo
 * visitante cairia na mesma chave de jogador e o jogo inteiro dividiria um balde só.
 *
 * Nome => [por jogador/minuto (0 quando não se aplica), por IP/minuto].
 */
final class LimitesDeUso
{
    public const TENTATIVAS = 'tentativas';

    public const PISTAS = 'pistas';

    public const AGENTES = 'agentes';

    public const VISITANTES = 'visitantes';

    public const STATUS = 'status';

    public const NOVA_JORNADA = 'nova_jornada';

    public const PASSEIO = 'passeio';

    public const CSP = 'csp';

    public const MARCOS = 'marcos';

    /** Rotas sem jogador: o limite é só por IP. */
    public const SO_POR_IP = [self::VISITANTES, self::STATUS, self::CSP];

    /** @var array<string, array{0: int, 1: int}> */
    public const VALORES = [
        self::TENTATIVAS => [30, 120],
        self::PISTAS => [20, 60],
        self::AGENTES => [6, 20],
        self::VISITANTES => [0, 30],
        self::STATUS => [0, 30],
        // Zerar a jornada apaga o avanço: poucos por minuto, por jogador, e um teto por IP (vários visitantes no mesmo IP).
        self::NOVA_JORNADA => [3, 10],
        // O Passeio só lê arquivos pequenos e grava uma linha por tarefa: folgado para ler, curto o bastante para não virar raspagem.
        self::PASSEIO => [60, 180],
        // Relatório de violação da CSP: quem manda é o navegador, sem jogador. Poucos por minuto por IP: uma página quebrada não vira enchente.
        self::CSP => [0, 20],
        // Marcos do escritório: o front manda um lote a cada 20 s, no máximo; o teto protege o banco contra inundação.
        self::MARCOS => [60, 180],
    ];

    public static function registrar(): void
    {
        foreach (self::VALORES as $nome => [$porJogador, $porIp]) {
            RateLimiter::for($nome, function (Request $r) use ($nome, $porJogador, $porIp) {
                $limites = [Limit::perMinute($porIp)->by("{$nome}:ip:{$r->ip()}")];

                if (! in_array($nome, self::SO_POR_IP, true)) {
                    $limites[] = Limit::perMinute($porJogador)->by("{$nome}:jogador:".($r->user()?->getAuthIdentifier() ?? 'anonimo'));
                }

                return $limites;
            });
        }
    }
}
