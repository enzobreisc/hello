<?php

namespace App\Correcao\Http;

use App\Correcao\CorretorComExemplo;
use App\Correcao\CorrigirTentativa;
use App\Correcao\RegistroDeCorretores;
use App\Correcao\SituacaoDaTentativa;
use App\Correcao\Tentativa;
use App\Jornada\CatalogoDeTarefas;
use App\Jornada\ProgressoDaFase;
use App\Jornada\RotaDaJornada;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

class TentativaController
{
    public function store(Request $request, string $tarefa, CatalogoDeTarefas $catalogo, RegistroDeCorretores $corretores, RotaDaJornada $rota, ProgressoDaFase $progresso): JsonResponse
    {
        $dados = $request->validate([
            'codigo' => ['required', 'string', 'max:20000'],
            'chave' => ['required', 'string', 'max:100'],
        ]);

        $definicao = $catalogo->tarefa($tarefa);
        abort_if($definicao === null || ! $rota->ativa($definicao->fase), 404);

        $jogador = $request->user();
        abort_if($jogador === null, 401);

        // Fase sem corretor (SQL e IA, por enquanto): nada é gravado e a tela mostra um aviso,
        // em vez de contar uma tentativa que ninguém corrigiu.
        if ($corretores->paraFase($definicao->fase) === null) {
            return response()->json([
                'situacao' => 'indisponivel',
                'mensagem' => 'A correção desta fase ainda não está disponível. Seu código não foi enviado e nada foi perdido.',
            ], 503);
        }

        // Reenvio com a mesma chave (clique duplo, ou duas requisições ao mesmo tempo) devolve a tentativa já criada.
        $tentativa = Tentativa::createOrFirst(
            ['chave' => $dados['chave']],
            [
                'jogador_id' => $jogador->getAuthIdentifier(),
                'tarefa' => $definicao->id,
                'tarefa_versao' => $definicao->versao,
                'codigo' => $dados['codigo'],
                'situacao' => SituacaoDaTentativa::Pendente,
            ],
        );

        // Chave de outro jogador ou de outra tarefa: não revela nem reaproveita.
        abort_if(
            $tentativa->jogador_id !== $jogador->getAuthIdentifier() || $tentativa->tarefa !== $definicao->id,
            409,
            'Chave de envio já usada.',
        );

        if ($tentativa->wasRecentlyCreated) {
            CorrigirTentativa::dispatchSync($tentativa);
            $tentativa->refresh();
        }

        $resultados = $tentativa->resultados()->orderBy('id')->get();

        $etapa = $definicao->etapasConcluidas($resultados->pluck('passou')->map(fn ($p) => (bool) $p)->all());

        // O exemplo visível é o código do próprio jogador rodando nos dados dele; não vai nenhum teste escondido.
        $corretor = $corretores->paraFase($definicao->fase);
        $exemplo = null;
        if ($corretor instanceof CorretorComExemplo) {
            try {
                $exemplo = $corretor->exemplo($tentativa, $definicao);
            } catch (Throwable $e) {
                report($e);
            }
        }

        $fase = $catalogo->fase($definicao->fase);
        $total = count($definicao->etapas);
        $proximaEtapa = $definicao->etapas[$etapa] ?? null;
        $aprovada = $tentativa->situacao === SituacaoDaTentativa::Aprovada;

        return response()->json([
            'tarefa' => $definicao->id,
            'situacao' => $tentativa->situacao->value,
            'concluida' => $aprovada,
            'etapas_total' => $total,
            // A etapa que vem agora: só título e objetivo, que a página já mostra.
            'proxima_etapa' => $aprovada || $proximaEtapa === null ? null : [
                'n' => (int) ($proximaEtapa['n'] ?? $etapa + 1),
                'titulo' => (string) ($proximaEtapa['titulo'] ?? ''),
                'objetivo' => (string) ($proximaEtapa['objetivo'] ?? ''),
            ],
            'fase_concluida' => $aprovada && $fase !== null && $progresso->faseConcluida((int) $jogador->getAuthIdentifier(), $fase),
            'duracao_ms' => $tentativa->duracao_ms,
            'resultados' => $resultados->map(fn ($r) => [
                'nome' => $r->nome,
                'passou' => $r->passou,
                'mensagem' => $r->mensagem,
            ])->all(),
            'etapas_concluidas' => $etapa,
            'exemplo' => $exemplo,
        ], $tentativa->wasRecentlyCreated ? 201 : 200);
    }
}
