<?php

namespace App\Agentes\Http;

use App\Agentes\Partida\PartidaDoAgente;
use App\Dificuldade\CalculadoraDoEstado;
use App\Dificuldade\CarregadorDeDificuldade;
use App\Dificuldade\Modo;
use App\Jornada\CatalogoDeTarefas;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** Partida do agente em streaming (SSE). O formato dos eventos está em docs/agentes.md. */
class PartidaController
{
    public function store(Request $request, PartidaDoAgente $partida, CatalogoDeTarefas $catalogo, CalculadoraDoEstado $estados, CarregadorDeDificuldade $conteudos): StreamedResponse
    {
        $dados = $request->validate([
            'cenario' => ['sometimes', 'string', 'regex:/^[a-z0-9][a-z0-9-]{0,60}$/'],
            'pedido' => ['sometimes', 'nullable', 'string', 'max:500'],
            // A tarefa em que o jogador está: no Difícil, ela aperta os passos da partida (nunca os afrouxa).
            'tarefa' => ['sometimes', 'nullable', 'string', 'regex:/^md-\d$/'],
        ]);

        $jogador = $request->user();
        abort_if($jogador === null, 401);

        $cenario = (string) ($dados['cenario'] ?? PartidaDoAgente::CENARIO_PADRAO);
        $pedido = trim((string) ($dados['pedido'] ?? '')) ?: 'Corrija o login: a senha com espaço no fim falha. Rode os testes e faça o relato.';
        $jogadorId = (int) $jogador->getAuthIdentifier();
        $ip = $request->ip();

        $passosMax = null;
        $definicao = isset($dados['tarefa']) ? $catalogo->tarefa((string) $dados['tarefa']) : null;
        if ($definicao !== null) {
            $estado = $estados->de($jogadorId, $definicao, $jogador->modo);
            if ($estado->modo === Modo::Dificil) {
                $passosMax = ($conteudos->tarefa($definicao->id)?->restricoes())?->passosDoAgente(6);
            }
        }

        return response()->stream(function () use ($partida, $cenario, $pedido, $jogadorId, $ip, $passosMax): void {
            foreach ($partida->executar($cenario, $pedido, $jogadorId, $ip, null, $passosMax) as $evento) {
                echo $evento->paraSse();
                if (ob_get_level() > 0) {
                    ob_flush();
                }
                flush();
            }
        }, 200, [
            'Content-Type' => 'text/event-stream',
            'Cache-Control' => 'no-cache, no-transform',
            'X-Accel-Buffering' => 'no',
        ]);
    }
}
