<?php

namespace App\Status;

use App\Agentes\Cota\ControleDeCota;
use App\Agentes\Partida\ProvedorEmUso;
use App\Correcao\MedicaoDeCorrecao;
use App\Escritorio\Catalogo;
use App\Escritorio\MarcoDoEscritorio;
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

    /** Com menos jogadores que isto, a época não mostra número: contagem pequena demais quase aponta uma pessoa. */
    public const MINIMO_DE_JOGADORES = 5;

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
            $escritorio = $this->escritorio();
            $bancoDoJogo = true;
        } catch (Throwable $e) {
            report($e);
            $correcao = null;
            $ia = null;
            $escritorio = null;
            $bancoDoJogo = false;
        }

        return [
            'janela_dias' => self::JANELA_DIAS,
            'gerado_em' => $agora->toIso8601String(),
            'correcao' => $correcao,
            'ia' => $ia,
            // Só com o escritório ligado: com o flag desligado a chave é nula e a página é a da versão 1.
            'escritorio' => $escritorio,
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

    /**
     * Visitas ao escritório por fase, somadas de `marcos_escritorio` (um marco por jogador, fase e objeto). Só entram
     * a soma de visitas e a contagem de jogadores distintos: nunca o id do jogador nem o id do objeto. A tabela guarda
     * só a primeira visita e o total, então o número é desde o início, e não dos últimos dias.
     *
     * @return array{fases: list<array{numero: int, ano: int, visitas: int|null, jogadores: int|null}>}|null
     */
    private function escritorio(): ?array
    {
        if (! config('hello.escritorio')) {
            return null;
        }

        $porFase = MarcoDoEscritorio::query()
            ->selectRaw('fase, SUM(visitas) as visitas, COUNT(DISTINCT jogador_id) as jogadores')
            ->groupBy('fase')
            ->get()
            ->keyBy('fase');

        $fases = [];
        foreach (Catalogo::ANO_DA_FASE as $numero => $ano) {
            if (! in_array($numero, array_map('intval', (array) config('hello.fases_ativas', [])), true)) {
                continue;
            }

            $linha = $porFase->get($numero);
            $jogadores = $linha === null ? 0 : (int) $linha->getAttribute('jogadores');
            $visivel = $linha !== null && $jogadores >= self::MINIMO_DE_JOGADORES;
            $fases[] = [
                'numero' => $numero,
                'ano' => $ano,
                'visitas' => $visivel ? (int) $linha->getAttribute('visitas') : null,
                'jogadores' => $visivel ? $jogadores : null,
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
