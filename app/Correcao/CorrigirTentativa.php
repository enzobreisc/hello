<?php

namespace App\Correcao;

use App\Jornada\CatalogoDeTarefas;
use App\Jornada\Progresso;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * Corrige uma tentativa. É um job para que, no futuro, ir para uma fila de
 * verdade seja só trocar a configuração; por ora (plano gratuito, sem worker)
 * é sempre chamado com dispatchSync, na própria requisição.
 */
class CorrigirTentativa
{
    use Dispatchable;
    use SerializesModels;

    public function __construct(public Tentativa $tentativa) {}

    public function handle(CatalogoDeTarefas $catalogo, RegistroDeCorretores $corretores): void
    {
        $tentativa = $this->tentativa;
        $inicio = hrtime(true);

        try {
            $tarefa = $catalogo->tarefa($tentativa->tarefa);
            $corretor = $tarefa === null ? null : $corretores->paraFase($tarefa->fase);

            if ($tarefa === null || $corretor === null) {
                $this->registrar($tentativa, SituacaoDaTentativa::Erro, [
                    new ResultadoDeTeste('correção', false, 'Esta tarefa ainda não tem corretor.'),
                ], $inicio);

                return;
            }

            $resultados = $corretor->corrigir($tentativa, $tarefa);
            $aprovada = $resultados !== [] && collect($resultados)->every(fn (ResultadoDeTeste $r) => $r->passou);

            $this->registrar(
                $tentativa,
                $aprovada ? SituacaoDaTentativa::Aprovada : SituacaoDaTentativa::Reprovada,
                $resultados,
                $inicio,
            );
        } catch (Throwable $e) {
            report($e);
            $this->registrar($tentativa, SituacaoDaTentativa::Erro, [
                new ResultadoDeTeste('correção', false, 'A correção falhou. Tente de novo.'),
            ], $inicio);
        }
    }

    /** @param list<ResultadoDeTeste> $resultados */
    private function registrar(Tentativa $tentativa, SituacaoDaTentativa $situacao, array $resultados, int|float $inicio): void
    {
        DB::transaction(function () use ($tentativa, $situacao, $resultados, $inicio) {
            $tentativa->resultados()->delete();
            foreach ($resultados as $r) {
                $tentativa->resultados()->create([
                    'nome' => $r->nome,
                    'passou' => $r->passou,
                    'mensagem' => $r->mensagem,
                ]);
            }

            $tentativa->update([
                'situacao' => $situacao,
                'duracao_ms' => (int) ((hrtime(true) - $inicio) / 1_000_000),
            ]);

            if ($situacao === SituacaoDaTentativa::Aprovada) {
                Progresso::firstOrCreate(
                    ['jogador_id' => $tentativa->jogador_id, 'tarefa' => $tentativa->tarefa],
                    ['melhor_tentativa_id' => $tentativa->id, 'concluida_em' => now()],
                );
            }
        });
    }
}
