<?php

namespace App\Correcao\Http;

use App\Correcao\Navegador\CorretorDoNavegador;
use App\Correcao\Navegador\PacoteDeCasos;
use App\Correcao\Navegador\SeloDoNavegador;
use App\Correcao\RegistroDeCorretores;
use App\Dificuldade\CalculadoraDoEstado;
use App\Dificuldade\Modo;
use App\Jornada\CatalogoDeTarefas;
use App\Jornada\RotaDaJornada;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Entrega ao navegador os casos executáveis de uma tarefa da versão 2 (JavaScript), as restrições do Difícil e o selo.
 * Só existe para fase ATIVA com corretor do navegador: nas fases da versão 1 (e com HELLO_FASES_ATIVAS padrão) é 404,
 * então nenhum teste escondido sai por aqui.
 */
class CasosController
{
    public function show(Request $request, string $tarefa, CatalogoDeTarefas $catalogo, RotaDaJornada $rota, RegistroDeCorretores $corretores, CalculadoraDoEstado $estados, SeloDoNavegador $selos): JsonResponse
    {
        $definicao = $catalogo->tarefa($tarefa);
        abort_if($definicao === null || ! $rota->ativa($definicao->fase) || ! ($corretores->paraFase($definicao->fase) instanceof CorretorDoNavegador), 404);

        $pacote = PacoteDeCasos::daConfig();
        // C e PHP trazem os testes no pacote do navegador: o texto dos casos vai vazio.
        $casos = $pacote->casos($definicao->id) ?? (PacoteDeCasos::casosNoPacote($definicao->fase) ? '' : null);
        abort_if($casos === null, 404);

        $jogador = $request->user();
        abort_if($jogador === null, 401);
        $jogadorId = (int) $jogador->getAuthIdentifier();

        // O modo é o que o SERVIDOR calcula para esta etapa; só no Difícil as restrições são entregues.
        $modo = $estados->de($jogadorId, $definicao, $jogador->modo)->modo;

        return response()->json([
            'tarefa' => $definicao->id,
            'versao' => $definicao->versao,
            'modo' => $modo->value,
            'tempo_ms' => 2000,
            'casos' => $casos,
            'testes' => array_merge(...array_map(fn (array $e): array => array_values((array) $e['testes']), $definicao->etapasParaNavegador())),
            'restricoes' => $modo === Modo::Dificil ? $pacote->restricoes($definicao->id, PacoteDeCasos::LINGUAGEM_DA_FASE[$definicao->fase] ?? 'js') : null,
            'selo' => $selos->emitir($jogadorId, $definicao->id, $definicao->versao, $modo->value),
            // Corrigida no navegador: conta como progresso, não como ranking.
            'conta_no_ranking' => false,
        ])->header('Cache-Control', 'no-store');
    }
}
