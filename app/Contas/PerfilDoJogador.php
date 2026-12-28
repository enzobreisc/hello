<?php

namespace App\Contas;

use App\Correcao\Tentativa;
use App\Dificuldade\Modo;
use App\Jornada\CatalogoDeTarefas;
use App\Jornada\Progresso;
use App\Jornada\RotaDaJornada;
use App\Jornada\Tarefa;
use Illuminate\Support\Carbon;

/**
 * O que o perfil de um jogador mostra: números e nomes de tarefa, nada mais. Nunca e-mail, nome, código enviado,
 * mensagens, pistas lidas nem tentativas. Quem monta a resposta escolhe a lista de campos aqui, um por um.
 *
 * Tempo de uma tarefa = do primeiro envio dela até a aprovação (relógio de parede, com pausas). Não é o tempo
 * de correção do servidor.
 */
class PerfilDoJogador
{
    public function __construct(private readonly Ranking $ranking, private readonly CatalogoDeTarefas $catalogo, private readonly RotaDaJornada $rota) {}

    /**
     * @return array{
     *   jogador: string,
     *   ranking: array{posicao: int, pontos: int, tarefas: int}|null,
     *   resumo: array{tarefas: int, de: int, total_do_jogo: int, pontos: int, com_ajuda: int, tempo_s: int},
     *   por_modo: array<string, array{rotulo: string, multiplicador: float, tarefas: int, pontos: int}>,
     *   fases: list<array{numero: int, ano: int, arquivo: string, linguagem: string, total: int, feitas: int, tarefas: list<array{id: string, nome: string, modo: string, pontos: int, com_ajuda: bool, tempo_s: int|null}>}>,
     *   navegador: list<array{numero: int, ano: int, arquivo: string, linguagem: string, total: int, feitas: int, pontos: int}>
     * }
     */
    public function montar(Jogador $jogador): array
    {
        $contam = $this->ranking->tarefasQueContam();
        $feitas = Progresso::where('jogador_id', $jogador->id)->whereIn('tarefa', $contam)->whereNotNull('concluida_em')->get()->keyBy('tarefa');

        $primeiroEnvio = Tentativa::where('jogador_id', $jogador->id)->whereIn('tarefa', $contam)
            ->selectRaw('tarefa, MIN(criado_em) as primeiro')->groupBy('tarefa')->pluck('primeiro', 'tarefa');

        $porModo = [];
        foreach (Modo::cases() as $modo) {
            $porModo[$modo->value] = ['rotulo' => $modo->rotulo(), 'multiplicador' => $modo->multiplicador(), 'tarefas' => 0, 'pontos' => 0];
        }

        $resumo = ['tarefas' => 0, 'de' => count($contam), 'total_do_jogo' => $this->totalDoJogo(), 'pontos' => 0, 'com_ajuda' => 0, 'tempo_s' => 0];
        $fases = [];
        // Na ordem das épocas: o mapa de corretores não promete ordem nenhuma.
        $numeros = array_map('intval', array_keys((array) config('hello.corretores')));
        sort($numeros);
        foreach ($numeros as $numero) {
            $fase = $this->catalogo->fase($numero);
            if ($fase === null) {
                continue;
            }
            $linhas = [];
            foreach ($fase->tarefas as $tarefa) {
                $p = $feitas->get($tarefa->id);
                if ($p === null) {
                    continue;
                }
                $inicio = $primeiroEnvio->get($tarefa->id);
                $tempo = $inicio === null || $p->concluida_em === null ? null : max(0, (int) Carbon::parse($inicio)->diffInSeconds($p->concluida_em, true));
                $linhas[] = [
                    'id' => $tarefa->id,
                    'nome' => $tarefa->nome,
                    'modo' => $p->modo->value,
                    'pontos' => $p->com_ajuda ? 0 : $p->pontos,
                    'com_ajuda' => $p->com_ajuda,
                    'tempo_s' => $tempo,
                ];
                if ($p->com_ajuda) {
                    $resumo['com_ajuda']++;

                    continue;
                }
                $resumo['tarefas']++;
                $resumo['pontos'] += $p->pontos;
                $resumo['tempo_s'] += $tempo ?? 0;
                $porModo[$p->modo->value]['tarefas']++;
                $porModo[$p->modo->value]['pontos'] += $p->pontos;
            }
            $fases[] = [
                'numero' => $fase->numero,
                'ano' => $fase->ano,
                'arquivo' => $fase->arquivo,
                'linguagem' => $fase->linguagem,
                'total' => count($fase->tarefas),
                'feitas' => count($linhas),
                'tarefas' => $linhas,
            ];
        }

        return [
            'jogador' => $jogador->nomePublico(),
            'ranking' => $this->ranking->situacaoDe($jogador->id),
            'resumo' => $resumo,
            'por_modo' => $porModo,
            'fases' => $fases,
            'navegador' => $this->doNavegador($jogador),
        ];
    }

    /** Todas as tarefas das fases ativas, as do servidor e as do navegador: o total que o jogo promete (5 por fase). */
    private function totalDoJogo(): int
    {
        $total = 0;
        foreach ($this->rota->ativas() as $numero) {
            $total += count($this->catalogo->fase($numero)->tarefas ?? []);
        }

        return $total;
    }

    /**
     * O progresso nas fases corrigidas no navegador (C, PHP, JavaScript): aparece à parte, porque o servidor não confirma
     * esses resultados e eles nunca entram no ranking nem nos totais acima.
     *
     * @return list<array{numero: int, ano: int, arquivo: string, linguagem: string, total: int, feitas: int, pontos: int}>
     */
    private function doNavegador(Jogador $jogador): array
    {
        $numeros = array_values(array_filter(
            array_map('intval', array_keys((array) config('hello.corretores_navegador'))),
            fn (int $n) => $this->rota->ativa($n),
        ));
        sort($numeros);

        $saida = [];
        foreach ($numeros as $numero) {
            $fase = $this->catalogo->fase($numero);
            if ($fase === null) {
                continue;
            }
            $ids = array_map(fn (Tarefa $t) => $t->id, $fase->tarefas);
            $feitas = Progresso::where('jogador_id', $jogador->id)->whereIn('tarefa', $ids)->whereNotNull('concluida_em')->get();
            $saida[] = [
                'numero' => $fase->numero,
                'ano' => $fase->ano,
                'arquivo' => $fase->arquivo,
                'linguagem' => $fase->linguagem,
                'total' => count($ids),
                'feitas' => $feitas->count(),
                'pontos' => (int) $feitas->where('com_ajuda', false)->sum('pontos'),
            ];
        }

        return $saida;
    }
}
