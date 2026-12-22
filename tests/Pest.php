<?php

use App\Jornada\CatalogoDeTarefas;
use App\Jornada\Tarefa;
use App\Montador\Execucao;
use App\Montador\Maquina;
use App\Montador\Montador;
use App\Montador\Parser;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

pest()->extend(TestCase::class)
    ->use(RefreshDatabase::class)
    ->in('Feature');

pest()->extend(TestCase::class)->in('Unit');

// Nenhum teste fala com a rede: um pedido HTTP sem simulação explode em vez de chegar ao Groq.
pest()->beforeEach(fn () => Http::preventStrayRequests())->in('Feature', 'Unit');

/**
 * Monta e roda um programa pequeno. `$corpo` vai depois de `INICIO:`; `$dados` dentro de DADOS.
 *
 * @param  array<string, int>  $registradores
 */
function asm(string $corpo, string $dados = '', array $registradores = [], int $limite = Maquina::LIMITE_PADRAO): Execucao
{
    return (new Maquina(Montador::montar(Parser::analisar(asmFonte($corpo, $dados))), $registradores, $limite))->executar();
}

function asmFonte(string $corpo, string $dados = ''): string
{
    return "DADOS SEGMENT\n{$dados}\nDADOS ENDS\nCODIGO SEGMENT\n  ASSUME CS:CODIGO, DS:DADOS\nINICIO:\n{$corpo}\nCODIGO ENDS\n  END INICIO\n";
}

/** @return list<Tarefa> */
function tarefasDeAssembly(): array
{
    return array_values(array_filter(
        app(CatalogoDeTarefas::class)->fase(1)->tarefas,
        fn ($t) => str_starts_with($t->id, 'asm-'),
    ));
}

function solucao(string $id): string
{
    return (string) app(CatalogoDeTarefas::class)->tarefa($id)->extras['solucao'];
}
