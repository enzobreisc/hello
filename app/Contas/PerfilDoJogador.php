<?php

namespace App\Contas;

use App\Correcao\Tentativa;
use App\Dificuldade\Modo;
use App\Jornada\CatalogoDeTarefas;
use App\Jornada\Progresso;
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
    public function __construct(private readonly Ranking $ranking, private readonly CatalogoDeTarefas $catalogo) {}

    /**
     * @return array{
     *   jogador: string,
     *   ranking: array{posicao: int, pontos: int, tarefas: int}|null,
     *   resumo: array{tarefas: int, de: int, pontos: int, com_ajuda: int, tempo_s: int},
     *   por_modo: array<string, array{rotulo: string, multiplicador: float, tarefas: int, pontos: int}>,
     *   fases: list<array{numero: int, ano: int, arquivo: string, linguagem: string, total: int, feitas: int, tarefas: list<array{id: string, nome: string, modo: string, pontos: int, com_ajuda: bool, tempo_s: int|null}>}>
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

        $resumo = ['tarefas' => 0, 'de' => count($contam), 'pontos' => 0, 'com_ajuda' => 0, 'tempo_s' => 0];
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
        ];
    }
}
