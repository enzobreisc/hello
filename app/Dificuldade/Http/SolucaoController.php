<?php

namespace App\Dificuldade\Http;

use App\Contas\Jogador;
use App\Dificuldade\CalculadoraDoEstado;
use App\Dificuldade\CarregadorDeDificuldade;
use App\Dificuldade\Modo;
use App\Dificuldade\SolucaoVista;
use App\Jornada\CatalogoDeTarefas;
use App\Jornada\RotaDaJornada;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * "Ver solução comentada": só no Fácil, só depois de 5 falhas na etapa, só por pedido explícito (POST),
 * e só a solução da etapa em que o jogador está. O pedido fica registrado e a tarefa passa a valer 0 pontos.
 * Esta é a única resposta do servidor que carrega a solução comentada.
 */
class SolucaoController
{
    public function store(Request $request, string $tarefa, CatalogoDeTarefas $catalogo, RotaDaJornada $rota, CalculadoraDoEstado $estados, CarregadorDeDificuldade $conteudos): JsonResponse
    {
        $definicao = $catalogo->tarefa($tarefa);
        abort_if($definicao === null || ! $rota->ativa($definicao->fase), 404);

        $jogador = $request->user();
        abort_if($jogador === null, 401);
        $id = (int) $jogador->getAuthIdentifier();

        $estado = $estados->de($id, $definicao, $jogador instanceof Jogador ? $jogador->modo : Modo::Normal);

        if ($estado->modo !== Modo::Facil) {
            return response()->json(['erro' => 'indisponivel_no_modo', 'mensagem' => 'A solução comentada só existe no modo Fácil.'], 403);
        }
        if ($estado->concluida) {
            return response()->json(['erro' => 'ja_concluida', 'mensagem' => 'Esta tarefa já está concluída.'], 409);
        }

        $minimo = (int) config('hello.dificuldade.falhas_para_solucao', 5);
        if (! $estado->solucaoDisponivel) {
            $faltam = max(1, $minimo - $estado->falhasNaEtapa);

            return response()->json([
                'erro' => 'ainda_nao',
                'mensagem' => $faltam === 1
                    ? 'A solução comentada abre depois de mais 1 tentativa que não passe nesta etapa.'
                    : "A solução comentada abre depois de mais {$faltam} tentativas que não passem nesta etapa.",
                'falhas' => $estado->falhasNaEtapa,
                'minimo' => $minimo,
            ], 409);
        }

        $codigo = $conteudos->tarefa($definicao->id)?->solucaoDaEtapa($estado->etapa);
        if ($codigo === null) {
            return response()->json(['erro' => 'sem_solucao', 'mensagem' => 'Esta etapa ainda não tem solução comentada. Use as pistas, que são grátis.'], 404);
        }

        // Fica registrado (uma linha por etapa): quem pediu, qual etapa e com quantas falhas.
        SolucaoVista::firstOrCreate(
            ['jogador_id' => $id, 'tarefa' => $definicao->id, 'etapa' => $estado->etapa],
            ['falhas' => $estado->falhasNaEtapa],
        );

        return response()->json([
            'etapa' => $estado->etapa,
            'solucao' => $codigo,
            'com_ajuda' => true,
            'aviso' => 'Esta tarefa conta como feita com ajuda: ela não rende pontos nem entra no ranking.',
        ]);
    }
}
