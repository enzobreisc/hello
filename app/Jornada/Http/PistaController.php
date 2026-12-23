<?php

namespace App\Jornada\Http;

use App\Dificuldade\CalculadoraDoEstado;
use App\Dificuldade\Modo;
use App\Jornada\CatalogoDeTarefas;
use App\Jornada\Pistas\RegistroDePistas;
use App\Jornada\Progresso;
use App\Jornada\RotaDaJornada;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PistaController
{
    /** Libera a próxima pista da tarefa (uma por vez) e registra o uso. O modo manda: Fácil livre, Normal com custo, Difícil sem pista. */
    public function store(Request $request, string $tarefa, CatalogoDeTarefas $catalogo, RotaDaJornada $rota, RegistroDePistas $pistas, CalculadoraDoEstado $estados): JsonResponse
    {
        $definicao = $catalogo->tarefa($tarefa);
        abort_if($definicao === null || ! $rota->ativa($definicao->fase), 404);

        $jogador = $request->user();
        abort_if($jogador === null, 401);
        $id = (int) $jogador->getAuthIdentifier();

        $estado = $estados->de($id, $definicao, $jogador->modo);

        if ($estado->modo === Modo::Dificil) {
            return response()->json([
                'erro' => 'bloqueada',
                'mensagem' => 'No modo Difícil não há pistas. Dá para trocar de modo entre uma etapa e outra.',
                'dicas' => $pistas->resumo($id, $definicao, $estado->modo),
            ], 403);
        }

        if (Progresso::where('jogador_id', $id)->where('tarefa', $definicao->id)->whereNotNull('concluida_em')->exists()) {
            return response()->json([
                'erro' => 'concluida',
                'mensagem' => 'Esta tarefa já está concluída: as pistas ficaram para quem ainda está nela.',
                'dicas' => $pistas->resumo($id, $definicao, $estado->modo),
            ], 422);
        }

        $resultado = $pistas->liberar($id, $definicao, $estado->modo, $estado->etapa);

        if (isset($resultado['erro'])) {
            $mensagem = match ($resultado['erro']) {
                'sem_pistas' => 'Esta tarefa não tem pistas.',
                'todas_liberadas' => 'Você já liberou as três pistas desta tarefa.',
                default => $resultado['faltam'] === 1
                    ? 'Envie mais uma tentativa antes de pedir esta pista.'
                    : "Envie mais {$resultado['faltam']} tentativas antes de pedir esta pista.",
            };

            return response()->json([
                'erro' => $resultado['erro'],
                'mensagem' => $mensagem,
                'dicas' => $pistas->resumo($id, $definicao, $estado->modo),
            ], $resultado['erro'] === 'tente_antes' ? 409 : ($resultado['erro'] === 'sem_pistas' ? 404 : 422));
        }

        return response()->json([
            'nivel' => $resultado['nivel'],
            'dicas' => $pistas->resumo($id, $definicao, $estado->modo),
        ], 201);
    }
}
