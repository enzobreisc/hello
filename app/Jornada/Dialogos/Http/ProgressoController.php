<?php

namespace App\Jornada\Dialogos\Http;

use App\Jornada\Dialogos\ProgressoDoRoteiro;
use App\Jornada\Dialogos\RepositorioDeRoteiros;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProgressoController
{
    /**
     * Guarda onde o jogador está e o que escolheu. O navegador manda o estado
     * inteiro; o servidor confere cada nó e cada opção no roteiro, e o tom vem
     * do roteiro, nunca do corpo da requisição.
     */
    public function store(Request $request, string $roteiro, RepositorioDeRoteiros $roteiros): JsonResponse
    {
        abort_unless($roteiros->existe($roteiro), 404);

        $jogador = $request->user();
        abort_if($jogador === null, 401);

        $dados = $request->validate([
            'no' => ['required', 'string', 'max:64'],
            'escolhas' => ['present', 'array', 'max:10'],
            'escolhas.*.no' => ['required', 'string', 'max:64', 'distinct'],
            'escolhas.*.indice' => ['required', 'integer', 'min:0', 'max:2'],
            'concluido' => ['sometimes', 'boolean'],
        ]);

        $nos = $roteiros->nos($roteiro);
        abort_unless(isset($nos[$dados['no']]), 422, 'Nó inexistente.');

        $tom = null;
        $escolhas = [];
        foreach ($dados['escolhas'] as $e) {
            $opcoes = $nos[$e['no']]['escolhas'] ?? null;
            abort_unless(is_array($opcoes) && isset($opcoes[$e['indice']]), 422, 'Escolha inexistente.');
            $escolhas[] = ['no' => $e['no'], 'indice' => (int) $e['indice']];
            $tom = $opcoes[$e['indice']]['efeito']['valor'];
        }

        $progresso = ProgressoDoRoteiro::firstOrNew(['jogador_id' => $jogador->getAuthIdentifier(), 'roteiro' => $roteiro]);
        $progresso->no = $dados['no'];
        $progresso->escolhas = $escolhas;
        $progresso->ultimo_tom = $tom;
        if (($dados['concluido'] ?? false) && $progresso->concluido_em === null) {
            $progresso->concluido_em = now();
        }
        $progresso->save();

        return response()->json([
            'no' => $progresso->no,
            'escolhas' => $progresso->escolhas,
            'ultimo_tom' => $progresso->ultimo_tom,
            'concluido' => $progresso->concluido_em !== null,
        ]);
    }
}
