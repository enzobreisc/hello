<?php

namespace App\Correcao\Http;

use App\Correcao\CorretorComExemplo;
use App\Correcao\CorrigirTentativa;
use App\Correcao\RegistroDeCorretores;
use App\Correcao\SituacaoDaTentativa;
use App\Correcao\Tentativa;
use App\Jornada\CatalogoDeTarefas;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

class TentativaController
{
    public function store(Request $request, string $tarefa, CatalogoDeTarefas $catalogo, RegistroDeCorretores $corretores): JsonResponse
    {
        $dados = $request->validate([
            'codigo' => ['required', 'string', 'max:20000'],
            'chave' => ['required', 'string', 'max:100'],
        ]);

        $definicao = $catalogo->tarefa($tarefa);
        abort_if($definicao === null, 404);

        $jogador = $request->user();
        abort_if($jogador === null, 401);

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

        return response()->json([
            'situacao' => $tentativa->situacao->value,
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
