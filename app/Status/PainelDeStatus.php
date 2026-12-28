<?php

namespace App\Status;

use App\Agentes\Cota\ControleDeCota;
use App\Agentes\Partida\ProvedorEmUso;
use App\Correcao\MedicaoDeCorrecao;
use App\Jornada\CatalogoDeTarefas;
use App\Jornada\Fase;
use Illuminate\Support\Carbon;
use Throwable;

/**
 * Os números da página de status: tempo de correção por fase, falhas, cota de IA do dia e serviços.
 *
 * Só sai contagem e tempo. Nada aqui traz jogador, IP, código, mensagem de resultado ou id de tentativa.
 */
final class PainelDeStatus
{
    /** Janela dos tempos de correção, em dias. A página mostra o mesmo número. */
    public const JANELA_DIAS = 7;

    /** Nome da linguagem como a fase aparece nas telas. */
    public const NOMES = [
        'asm' => 'Assembly',
        'c' => 'C',
        'php' => 'PHP',
        'sql' => 'SQL',
        'js' => 'JavaScript',
        'md' => 'Agentes de IA',
    ];

    public function __construct(
        private readonly CatalogoDeTarefas $catalogo,
        private readonly ControleDeCota $cota,
        private readonly ProvedorEmUso $provedor,
        private readonly ServicosDoStatus $servicos,
    ) {}

    /** @return array<string, mixed> */
    public function gerar(): array
    {
        $agora = now();

        // Se o banco do jogo cair, a página ainda sai: sem números, e o serviço aparece como fora do ar.
        try {
            $correcao = $this->correcao($agora);
            $ia = $this->ia();
            $bancoDoJogo = true;
        } catch (Throwable $e) {
            report($e);
            $correcao = null;
            $ia = null;
            $bancoDoJogo = false;
        }

        return [
            'janela_dias' => self::JANELA_DIAS,
            'gerado_em' => $agora->toIso8601String(),
            'correcao' => $correcao,
            'ia' => $ia,
            'servicos' => $this->servicos->verificar($bancoDoJogo),
        ];
    }

    /** @return array{fases: list<array<string, mixed>>} */
    private function correcao(Carbon $agora): array
    {
        $porFase = MedicaoDeCorrecao::query()
            ->where('criado_em', '>=', $agora->copy()->subDays(self::JANELA_DIAS))
            ->whereNotNull('fase')
            ->get(['fase', 'desfecho', 'duracao_ms'])
            ->groupBy('fase');

        $fases = [];
        foreach ($this->fasesComCorretor() as $fase) {
            $medicoes = $porFase->get($fase->numero, collect());

            // Tempo só de correção que terminou. Erro e banco fora contam como falha, não como tempo.
            $tempos = $medicoes
                ->whereIn('desfecho', [MedicaoDeCorrecao::APROVADA, MedicaoDeCorrecao::REPROVADA])
                ->pluck('duracao_ms')
                ->map(fn ($ms) => (int) $ms)
                ->values()
                ->all();

            $fases[] = [
                'numero' => $fase->numero,
                'ano' => $fase->ano,
                'nome' => self::NOMES[$fase->linguagem] ?? $fase->linguagem,
                'correcoes' => $medicoes->count(),
                'mediana_ms' => Estatistica::mediana($tempos),
                'p95_ms' => Estatistica::percentil($tempos, 95),
                'falhas' => $medicoes->whereIn('desfecho', [MedicaoDeCorrecao::ERRO, MedicaoDeCorrecao::INDISPONIVEL])->count(),
            ];
        }

        return ['fases' => $fases];
    }

    /** @return array{usados: int, limite: int, ao_vivo: bool} */
    private function ia(): array
    {
        // A mesma conta da cota que as partidas respeitam: dia em UTC e sem as gravadas.
        $resumo = $this->cota->resumo($this->provedor->modelo(), null);

        return ['usados' => $resumo['global_usados'], 'limite' => $resumo['global_limite'], 'ao_vivo' => $this->provedor->temChave()];
    }

    /**
     * As fases ativas que têm corretor no servidor, na ordem do jogo. Fase da versão 2 (navegador) não entra.
     *
     * @return list<Fase>
     */
    private function fasesComCorretor(): array
    {
        $corrigidas = array_keys((array) config('hello.corretores', []));
        $fases = [];

        foreach ((array) config('hello.fases_ativas', []) as $numero) {
            if (! in_array($numero, $corrigidas, true)) {
                continue;
            }

            $fase = $this->catalogo->fase((int) $numero);
            if ($fase instanceof Fase) {
                $fases[] = $fase;
            }
        }

        return $fases;
    }
}
