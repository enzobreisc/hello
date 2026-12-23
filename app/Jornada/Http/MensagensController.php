<?php

namespace App\Jornada\Http;

use App\Jornada\CatalogoDeTarefas;
use App\Jornada\Mensagens\CarregadorDeMensagens;
use App\Jornada\Mensagens\EntregaDeMensagens;
use App\Jornada\Mensagens\EstadoDeMensagem;
use App\Jornada\ProgressoDaFase;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Grava o que o jogador fez na mesa: que papéis abriu e a resposta (opcional) que escolheu. */
class MensagensController
{
    public function lidas(Request $request, CarregadorDeMensagens $mensagens): JsonResponse
    {
        $dados = $request->validate([
            'conversa' => ['required', 'string', 'max:40'],
            'ids' => ['required', 'array', 'min:1', 'max:30'],
            'ids.*' => ['string', 'max:80'],
        ]);
        $jogador = $request->user();
        abort_if($jogador === null, 401);

        $conhecidas = array_column($mensagens->conversa($dados['conversa']) ?? [], 'id');
        abort_if($conhecidas === [], 404);

        $gravadas = [];
        foreach (array_unique($dados['ids']) as $id) {
            // Só ids que existem naquela conversa: nada de lixo no banco.
            if (! in_array($id, $conhecidas, true)) {
                continue;
            }
            $linha = EstadoDeMensagem::firstOrCreate(
                ['jogador_id' => $jogador->getAuthIdentifier(), 'mensagem' => $id],
                ['conversa' => $dados['conversa']],
            );
            if ($linha->lida_em === null) {
                $linha->update(['lida_em' => now()]);
            }
            $gravadas[] = $id;
        }

        return response()->json(['lidas' => $gravadas]);
    }

    public function responder(Request $request, string $mensagem, CarregadorDeMensagens $mensagens, EntregaDeMensagens $entrega, CatalogoDeTarefas $catalogo, ProgressoDaFase $progresso): JsonResponse
    {
        $dados = $request->validate([
            'conversa' => ['required', 'string', 'max:40'],
            'resposta' => ['required', 'string', 'max:100'],
        ]);
        $jogador = $request->user();
        abort_if($jogador === null, 401);
        $jogadorId = (int) $jogador->getAuthIdentifier();

        $da = null;
        foreach ($mensagens->conversa($dados['conversa']) ?? [] as $m) {
            if ($m['id'] === $mensagem) {
                $da = $m;
            }
        }
        abort_if($da === null, 404);
        abort_unless(in_array($dados['resposta'], array_column($da['respostas'] ?? [], 'id'), true), 422, 'Essa resposta não existe nesta mensagem.');

        // Em tarefa, a mensagem precisa já ter chegado: não dá para responder ao que o servidor ainda não entregou.
        $tarefa = $catalogo->tarefa($dados['conversa']);
        $estado = $tarefa === null ? null : $progresso->daTarefa($jogadorId, $tarefa, $jogador->modo);
        $etapas = (int) ($estado['etapas'] ?? 0);
        $concluida = (bool) ($estado['concluida'] ?? false);
        if ($tarefa !== null) {
            abort_unless($entrega->podeResponder($tarefa, $mensagem, $dados['resposta'], $etapas, $concluida), 403);
        }

        // A primeira escolha vale: responder de novo devolve a que já existe.
        $linha = EstadoDeMensagem::firstOrCreate(
            ['jogador_id' => $jogadorId, 'mensagem' => $mensagem],
            ['conversa' => $dados['conversa']],
        );
        if ($linha->resposta === null) {
            $linha->update(['resposta' => $dados['resposta'], 'lida_em' => $linha->lida_em ?? now()]);
        }

        // A réplica do remetente, se houver, chega junto: devolve a conversa como ela está agora.
        $respostas = EstadoDeMensagem::where('jogador_id', $jogadorId)->whereNotNull('resposta')->pluck('resposta', 'mensagem')->all();

        return response()->json([
            'mensagem' => $mensagem,
            'resposta' => $linha->resposta,
            'mensagens' => $entrega->daConversa($dados['conversa'], $etapas, $concluida, $respostas),
        ]);
    }
}
