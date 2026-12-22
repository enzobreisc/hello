<?php

namespace App\Dificuldade\Http;

use App\Contas\Jogador;
use App\Dificuldade\CalculadoraDoEstado;
use App\Dificuldade\CarregadorDeDificuldade;
use App\Dificuldade\Modo;
use App\Jornada\CatalogoDeTarefas;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * O guia da linguagem. Fácil abre por padrão e Normal deixa fechado, mas os dois podem pedi-lo; no Difícil
 * ele não existe (404). Com `?tarefa=asm-1` vale o modo daquela tarefa (que pode estar presa a um modo).
 */
class GuiaController
{
    public function show(Request $request, string $linguagem, CarregadorDeDificuldade $conteudos, CatalogoDeTarefas $catalogo, CalculadoraDoEstado $estados): JsonResponse
    {
        // Só as seis linguagens conhecidas viram nome de arquivo (o carregador confere de novo).
        abort_unless(in_array($linguagem, CarregadorDeDificuldade::LINGUAGENS, true), 404);

        $jogador = $request->user();
        abort_if($jogador === null, 401);

        $modo = $jogador instanceof Jogador ? $jogador->modo : Modo::Normal;
        $id = $request->query('tarefa');
        if (is_string($id) && ($tarefa = $catalogo->tarefa($id)) !== null && CarregadorDeDificuldade::linguagemDe($id) === $linguagem) {
            $modo = $estados->de((int) $jogador->getAuthIdentifier(), $tarefa, $modo)->modo;
        }

        abort_if($modo === Modo::Dificil, 404);

        $guia = $conteudos->guia($linguagem);
        abort_if($guia === null, 404);

        return response()->json(['modo' => $modo->value, 'guia' => $guia]);
    }
}
