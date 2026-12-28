<?php

use App\Correcao\CodigoIncompleto;
use App\Correcao\Corretor;
use App\Correcao\ResultadoDeTeste;
use App\Correcao\Tentativa;
use App\Dificuldade\CarregadorDeDificuldade;
use App\Dificuldade\Modo;
use App\Jornada\CatalogoDeTarefas;

/**
 * O jogador joga, não assiste: nenhum código inicial, em nenhum modo, pode aprovar uma tarefa sem ele escrever
 * nada, e a solução de referência continua aprovando. Cobre as fases corrigidas no servidor (Assembly, SQL e
 * Agentes de IA); as fases de navegador têm o mesmo teste nos arquivos `corretor.test.ts` e `casos.test.ts`.
 */
function aprovou(string $id, string $codigo): bool
{
    $tarefa = app(CatalogoDeTarefas::class)->tarefa($id);
    $corretor = app(config('hello.corretores.'.$tarefa->fase));
    assert($corretor instanceof Corretor);
    try {
        $resultados = $corretor->corrigir(new Tentativa(['codigo' => $codigo, 'jogador_id' => 1]), $tarefa);
    } catch (CodigoIncompleto) {
        return false; // lacuna ____ sem preencher: nenhum teste roda, então não aprova
    }

    return $resultados !== [] && collect($resultados)->every(fn (ResultadoDeTeste $r) => $r->passou);
}

/** @return array<string, string> "id modo etapa N" => código inicial que o jogador recebe */
function codigosIniciais(string $id): array
{
    $tarefa = app(CatalogoDeTarefas::class)->tarefa($id);
    $conteudo = app(CarregadorDeDificuldade::class)->tarefa($id);
    $casos = ['normal' => $tarefa->code];

    foreach ([Modo::Facil, Modo::Dificil] as $modo) {
        for ($etapa = 1; $etapa <= 3; $etapa++) {
            $codigo = $conteudo?->codigoInicial($modo, $etapa);
            if ($codigo !== null) {
                $casos["{$modo->value} etapa {$etapa}"] = $codigo;
            }
        }
    }

    return $casos;
}

/** @return list<string> os códigos iniciais (modo e etapa) que aprovam sem o jogador escrever nada */
function iniciaisQueAprovam(string $id): array
{
    return array_keys(array_filter(codigosIniciais($id), fn (string $codigo) => aprovou($id, $codigo)));
}

it('o código inicial de Assembly não aprova sozinho, em nenhum modo', function (string $id) {
    expect(iniciaisQueAprovam($id))->toBe([]);
})->with(['asm-1', 'asm-2', 'asm-3', 'asm-4', 'asm-5']);

it('o texto inicial de Agentes de IA não aprova sozinho, em nenhum modo', function (string $id) {
    expect(iniciaisQueAprovam($id))->toBe([]);
})->with(['md-1', 'md-2', 'md-3', 'md-4', 'md-5']);

it('o código inicial de SQL não aprova sozinho, em nenhum modo', function (string $id) {
    exigirBancoDescartavel();
    expect(iniciaisQueAprovam($id))->toBe([]);
})->with(['sql-1', 'sql-2', 'sql-3', 'sql-4', 'sql-5']);

it('a solução de referência de Assembly e de Agentes de IA aprova', function (string $id) {
    expect(aprovou($id, solucao($id)))->toBeTrue();
})->with(['asm-1', 'asm-2', 'asm-3', 'asm-4', 'asm-5', 'md-1', 'md-2', 'md-3', 'md-4', 'md-5']);

it('a solução de referência de SQL aprova', function (string $id) {
    exigirBancoDescartavel();
    expect(aprovou($id, solucao($id)))->toBeTrue();
})->with(['sql-1', 'sql-2', 'sql-3', 'sql-4', 'sql-5']);
