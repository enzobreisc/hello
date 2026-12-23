<?php

namespace App\Jornada\Http;

use App\Contas\Jogador;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** O nome do jogador nas mensagens ({jogador}). Vale para visitante e para conta. */
class NomeController
{
    public function atualizar(Request $request): JsonResponse
    {
        $jogador = $request->user();
        abort_unless($jogador instanceof Jogador, 401);

        $dados = $request->validate(['nome' => ['required', 'string', 'max:40']]);
        // Sem espaços sobrando nem caracteres de controle; o React já mostra tudo como texto.
        $nome = trim((string) preg_replace('/[\p{C}\s]+/u', ' ', $dados['nome']));
        abort_if($nome === '', 422, 'Escreva um nome.');

        $jogador->forceFill(['nome' => $nome])->save();

        return response()->json(['nome' => $nome]);
    }
}
