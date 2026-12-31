<?php

namespace App\Passeio\Http;

use App\Contas\Jogador;
use App\Jornada\Tarefa;
use App\Passeio\CarregadorDePasseio;
use App\Passeio\ConteudoDoPasseio;
use App\Passeio\PasseioConcluido;
use App\Passeio\PasseioVisto;
use App\Passeio\TrilhaDoPasseio;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * O Passeio (docs/passeio.md): a trilha de leitura. Serve só o que está em docs/passeio/<id>.json, nunca a
 * solução comentada nem coisa de docs/dificuldade ou docs/testes. Não grava tentativa, progresso do jogo nem
 * ponto. Abrir o Passeio de uma tarefa a deixa `com_ajuda` (SolucaoVista::tarefaComAjuda).
 */
class PasseioController
{
    /** Leva à primeira tarefa que o jogador ainda não leu até o fim (ou ao final, se leu todas). */
    public function inicio(Request $request, TrilhaDoPasseio $trilha): RedirectResponse
    {
        $jogador = $this->jogador($request);
        $id = $trilha->primeiraPendente($jogador->id);

        return redirect($id === null ? '/final?passeio=1' : "/passeio/{$id}");
    }

    public function mostrar(Request $request, string $tarefa, TrilhaDoPasseio $trilha, CarregadorDePasseio $passeios): Response|JsonResponse
    {
        $jogador = $this->jogador($request);
        [$definicao, $conteudo] = $this->achar($tarefa, $trilha, $passeios);

        // O Passeio guiado dentro do escritório (E11) pede o mesmo conteúdo em JSON; só com a camada ligada, e sem gravar nada antes.
        $emJson = $request->expectsJson() && ! $request->header('X-Inertia');
        abort_if($emJson && config('hello.escritorio') !== true, 404);

        // O código pronto sai aqui: a tarefa passa a valer 0 ponto se for resolvida depois.
        PasseioVisto::firstOrCreate(['jogador_id' => $jogador->id, 'tarefa' => $definicao->id], ['visto_em' => now()]);

        $fase = $trilha->fase($definicao);

        if ($emJson) {
            return response()->json([
                'passeio' => $conteudo->paraNavegador(),
                'posicao' => $trilha->posicao($definicao),
                'concluido' => PasseioConcluido::where('jogador_id', $jogador->id)->where('tarefa', $definicao->id)->exists(),
            ]);
        }

        return Inertia::render('Passeio', [
            'passeio' => $conteudo->paraNavegador(),
            'fase' => ['numero' => $definicao->fase, 'ano' => $fase->ano ?? 0, 'linguagem' => $fase->linguagem ?? '', 'arquivo' => $fase->arquivo ?? ''],
            'posicao' => $trilha->posicao($definicao),
            'anterior' => $trilha->anterior($definicao),
            'concluido' => PasseioConcluido::where('jogador_id', $jogador->id)->where('tarefa', $definicao->id)->exists(),
        ]);
    }

    public function concluir(Request $request, string $tarefa, TrilhaDoPasseio $trilha, CarregadorDePasseio $passeios): JsonResponse
    {
        $jogador = $this->jogador($request);
        [$definicao] = $this->achar($tarefa, $trilha, $passeios);

        // A única escrita do Passeio: a leitura terminada. Nada de tentativa, progresso ou pontos.
        PasseioConcluido::firstOrCreate(['jogador_id' => $jogador->id, 'tarefa' => $definicao->id], ['concluido_em' => now()]);

        return response()->json($trilha->depoisDe($definicao, $jogador));
    }

    private function jogador(Request $request): Jogador
    {
        $jogador = $request->user();
        abort_unless($jogador instanceof Jogador, 401);

        return $jogador;
    }

    /**
     * 404 quando a tarefa não existe, a fase não está ativa ou o arquivo do Passeio falta ou está fora do contrato.
     * A resposta é a mesma nos três casos: nada diz onde o arquivo mora.
     *
     * @return array{0: Tarefa, 1: ConteudoDoPasseio}
     */
    private function achar(string $id, TrilhaDoPasseio $trilha, CarregadorDePasseio $passeios): array
    {
        $definicao = $trilha->tarefa($id);
        $conteudo = $definicao === null ? null : $passeios->tarefa($definicao->id);
        abort_if($definicao === null || $conteudo === null, 404);

        return [$definicao, $conteudo];
    }
}
