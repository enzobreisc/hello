<?php

namespace App\Dificuldade;

use App\Correcao\Tentativa;
use App\Jornada\Progresso;
use App\Jornada\Tarefa;

/**
 * Monta o EstadoDaTarefa a partir do banco. Regra central dos modos:
 *
 * - A "etapa atual" é a melhor etapa já vencida mais um.
 * - Se há tentativa, pista ou solução nessa etapa, o modo da etapa fica preso ao do último desses registros:
 *   trocar de modo no meio de uma etapa não vale (nem para ganhar mais pontos, nem para fugir do limite).
 * - Única saída: no Difícil, ao esgotar as tentativas da etapa, o jogador pode descer de modo e continuar.
 */
class CalculadoraDoEstado
{
    public function __construct(private readonly CarregadorDeDificuldade $conteudos) {}

    public function de(int $jogadorId, Tarefa $tarefa, Modo $preferencia): EstadoDaTarefa
    {
        $progresso = Progresso::where('jogador_id', $jogadorId)->where('tarefa', $tarefa->id)->first();
        $concluida = $progresso !== null && $progresso->concluida_em !== null;

        $tentativas = Tentativa::where('jogador_id', $jogadorId)->where('tarefa', $tarefa->id)
            ->get(['id', 'modo', 'etapa', 'etapas_ok', 'criado_em']);
        $pistas = UsoDePista::where('jogador_id', $jogadorId)->where('tarefa', $tarefa->id)->get(['id', 'modo', 'etapa', 'custo', 'criado_em']);
        $solucoes = SolucaoVista::where('jogador_id', $jogadorId)->where('tarefa', $tarefa->id)->get(['id', 'etapa', 'criado_em']);

        $total = max(1, count($tarefa->etapas));
        $etapasOk = $concluida ? $total : min($total, (int) $tentativas->max('etapas_ok'));
        $etapa = min($total, $etapasOk + 1);

        $naEtapa = $tentativas->where('etapa', $etapa);
        $pistasNaEtapa = $pistas->where('etapa', $etapa);
        $solucoesNaEtapa = $solucoes->where('etapa', $etapa);

        // O registro mais recente da etapa decide o modo preso (empate no mesmo segundo: pista depois de tentativa,
        // solução por último, e dentro de cada grupo o de maior id).
        $registros = [];
        foreach ($naEtapa as $r) {
            $registros[] = [$r->criado_em?->getTimestamp() ?? 0, 0, (int) $r->id, $r->modo];
        }
        foreach ($pistasNaEtapa as $r) {
            $registros[] = [$r->criado_em?->getTimestamp() ?? 0, 1, (int) $r->id, $r->modo];
        }
        foreach ($solucoesNaEtapa as $r) {
            $registros[] = [$r->criado_em?->getTimestamp() ?? 0, 2, (int) $r->id, Modo::Facil];
        }
        usort($registros, fn (array $x, array $y) => [$x[0], $x[1], $x[2]] <=> [$y[0], $y[1], $y[2]]);
        $ultimo = $this->modoDoUltimo($registros);
        $iniciada = ! $concluida && $ultimo !== null;

        $limite = $this->limiteDe($tarefa);
        $usadasNoDificil = $naEtapa->where('modo', Modo::Dificil)->count();
        $esgotada = $iniciada && $ultimo === Modo::Dificil && $usadasNoDificil >= $limite;

        // Com a etapa iniciada (e as tentativas do Difícil ainda sobrando), o modo fica preso ao do último registro.
        $fixado = $iniciada && ! $esgotada ? $ultimo : null;
        $travado = $fixado !== null;
        $modo = $fixado ?? $preferencia;

        $conteudo = $this->conteudos->tarefa($tarefa->id);
        $falhas = $concluida ? 0 : $naEtapa->filter(fn ($t) => (int) $t->etapas_ok < $etapa)->count();
        $minimo = (int) config('hello.dificuldade.falhas_para_solucao', 5);

        return new EstadoDaTarefa(
            modo: $modo,
            preferencia: $preferencia,
            concluida: $concluida,
            etapa: $etapa,
            etapasTotal: $total,
            etapasOk: $etapasOk,
            travado: $travado,
            tentativasNaEtapa: $usadasNoDificil,
            limiteDeTentativas: $modo === Modo::Dificil ? $limite : null,
            esgotada: $esgotada,
            falhasNaEtapa: $falhas,
            // O botão só abre quando há o que entregar: sem a solução da etapa no arquivo, o jogador fica com as pistas.
            solucaoDisponivel: ! $concluida && $modo === Modo::Facil && $falhas >= $minimo && $conteudo !== null && $conteudo->temSolucao($etapa),
            // Só a solução comentada trava o modo da etapa (tem etapa); o Passeio não, mas vale com_ajuda do mesmo jeito.
            comAjuda: $solucoes->isNotEmpty() || SolucaoVista::tarefaComAjuda($jogadorId, $tarefa->id),
            custoDePistas: (int) $pistas->sum('custo'),
        );
    }

    public function limiteDe(Tarefa $tarefa): int
    {
        $doArquivo = $this->conteudos->tarefa($tarefa->id)?->restricoes()->maxTentativasPorEtapa ?? 0;

        return $doArquivo > 0 ? $doArquivo : max(1, (int) config('hello.dificuldade.max_tentativas_padrao', 10));
    }

    /**
     * @param  list<array{int, int, int, Modo}>  $registros  já em ordem: o último é o mais recente
     */
    private function modoDoUltimo(array $registros): ?Modo
    {
        return $registros === [] ? null : $registros[count($registros) - 1][3];
    }
}
