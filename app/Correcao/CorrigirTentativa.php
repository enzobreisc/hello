<?php

namespace App\Correcao;

use App\BancoDescartavel\BancoDescartavelIndisponivel;
use App\Dificuldade\CarregadorDeDificuldade;
use App\Dificuldade\Modo;
use App\Dificuldade\Pontuacao;
use App\Jornada\CatalogoDeTarefas;
use App\Jornada\Progresso;
use App\Jornada\Tarefa;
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

    public function handle(CatalogoDeTarefas $catalogo, RegistroDeCorretores $corretores, CarregadorDeDificuldade $conteudos, Pontuacao $pontuacao): void
    {
        $tentativa = $this->tentativa;
        $inicio = hrtime(true);
        $tarefa = null;

        try {
            $tarefa = $catalogo->tarefa($tentativa->tarefa);
            // O Difícil repassa as restrições da tarefa ao corretor; elas só apertam os limites da fase.
            $restricoes = $tentativa->modo === Modo::Dificil && $tarefa !== null ? $conteudos->tarefa($tarefa->id)?->restricoes() : null;
            $corretor = $tarefa === null ? null : $corretores->paraFase($tarefa->fase, $restricoes);

            if ($tarefa === null || $corretor === null) {
                $this->registrar($tentativa, SituacaoDaTentativa::Erro, [
                    new ResultadoDeTeste('correção', false, 'Esta tarefa ainda não tem corretor.'),
                ], $inicio, null, $pontuacao);
                $this->medir($tarefa, MedicaoDeCorrecao::ERRO, $inicio);

                return;
            }

            $resultados = $corretor->corrigir($tentativa, $tarefa);
            $aprovada = $resultados !== [] && collect($resultados)->every(fn (ResultadoDeTeste $r) => $r->passou);

            $this->registrar(
                $tentativa,
                $aprovada ? SituacaoDaTentativa::Aprovada : SituacaoDaTentativa::Reprovada,
                $resultados,
                $inicio,
                $tarefa,
                $pontuacao,
            );
            $this->medir($tarefa, $aprovada ? MedicaoDeCorrecao::APROVADA : MedicaoDeCorrecao::REPROVADA, $inicio);
        } catch (CodigoIncompleto $e) {
            // Lacuna sem preencher: nem erro nem reprovação. Quem chamou apaga a tentativa e mostra a mensagem.
            throw $e;
        } catch (BancoDescartavelIndisponivel $e) {
            // Sem o banco de correção a tentativa não é corrigida nem contada: quem chamou decide (503, sem registrar erro).
            // A medição fica só como contagem de falha da página de status; a tentativa em si é apagada por quem chamou.
            $this->medir($tarefa, MedicaoDeCorrecao::INDISPONIVEL, $inicio);

            throw $e;
        } catch (Throwable $e) {
            report($e);
            $this->registrar($tentativa, SituacaoDaTentativa::Erro, [
                new ResultadoDeTeste('correção', false, 'A correção falhou. Tente de novo.'),
            ], $inicio, null, $pontuacao);
            $this->medir($tarefa, MedicaoDeCorrecao::ERRO, $inicio);
        }
    }

    /**
     * Mede a correção para a página de status. Roda depois de a tentativa ser gravada e nunca a desfaz: se a
     * medição falhar, o jogador recebe o resultado normalmente e o erro vai só para o log.
     */
    private function medir(?Tarefa $tarefa, string $desfecho, int|float $inicio): void
    {
        // Tentativa do navegador (v2) não passa pela correção do servidor: não entra na medição.
        if ($this->tentativa->origem === 'navegador') {
            return;
        }

        try {
            MedicaoDeCorrecao::create([
                'fase' => $tarefa?->fase,
                'tarefa' => $tarefa?->id,
                'desfecho' => $desfecho,
                'duracao_ms' => (int) ((hrtime(true) - $inicio) / 1_000_000),
                'criado_em' => now(),
            ]);
        } catch (Throwable $e) {
            report($e);
        }
    }

    /** @param list<ResultadoDeTeste> $resultados */
    private function registrar(Tentativa $tentativa, SituacaoDaTentativa $situacao, array $resultados, int|float $inicio, ?Tarefa $tarefa, Pontuacao $pontuacao): void
    {
        DB::transaction(function () use ($tentativa, $situacao, $resultados, $inicio, $tarefa, $pontuacao) {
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
                // Quantas etapas, em ordem, este envio venceu: é o que fixa a etapa atual do jogador.
                'etapas_ok' => $tarefa === null ? 0 : $tarefa->etapasConcluidas(array_map(fn (ResultadoDeTeste $r) => $r->passou, $resultados)),
            ]);

            if ($situacao === SituacaoDaTentativa::Aprovada) {
                // Modo, ajuda e pontos valem a partir do primeiro envio aprovado (a tarefa conta uma vez só).
                $ganho = $tarefa === null ? null : $pontuacao->calcular((int) $tentativa->jogador_id, $tarefa);
                Progresso::firstOrCreate(
                    ['jogador_id' => $tentativa->jogador_id, 'tarefa' => $tentativa->tarefa],
                    [
                        'melhor_tentativa_id' => $tentativa->id,
                        'concluida_em' => now(),
                        'modo' => $ganho['modo'] ?? $tentativa->modo,
                        'com_ajuda' => $ganho['com_ajuda'] ?? false,
                        'pontos' => $ganho['pontos'] ?? 0,
                        // Corrigida no navegador: conta como progresso, não como ranking.
                        'conta_no_ranking' => $tentativa->origem !== 'navegador',
                    ],
                );
            }
        });
    }
}
