<?php

use App\Jornada\ArquivoDeTarefasInvalido;
use App\Jornada\CatalogoDeTarefas;

it('carrega as seis fases e 30 tarefas do arquivo configurado (docs/tarefas.v2.json)', function () {
    $catalogo = app(CatalogoDeTarefas::class);

    expect($catalogo->fases())->toHaveCount(6)
        ->and(collect($catalogo->fases())->sum(fn ($f) => count($f->tarefas)))->toBe(30)
        ->and($catalogo->tarefa('asm-1')?->fase)->toBe(1)
        ->and($catalogo->tarefa('nao-existe'))->toBeNull();
});

it('o padrão é docs/tarefas.v2.json, no código e no .env.example', function () {
    expect(file_get_contents(base_path('config/hello.php')))->toContain("env('HELLO_TAREFAS_ARQUIVO', 'docs/tarefas.v2.json')")
        ->and(file_get_contents(base_path('.env.example')))->toContain('HELLO_TAREFAS_ARQUIVO=docs/tarefas.v2.json');
});

it('guarda solução, etapas e testes no servidor', function () {
    $tarefa = app(CatalogoDeTarefas::class)->tarefa('asm-1');

    expect($tarefa->extras)->toHaveKeys(['solucao', 'testes_arquivo', 'pistas'])
        ->and($tarefa->etapas)->toHaveCount(3)
        ->and($tarefa->etapas[0]['testes'][0])->toBe(['id' => 'asm-1-e1-t1', 'nome' => 'soma da lista de exemplo'])
        ->and($tarefa->fimDaEtapa(2)['code'])->toContain('AX=0000')
        ->and($tarefa->fimDaEtapa(9))->toBeNull();
});

it('conta as etapas concluídas na ordem', function () {
    $tarefa = app(CatalogoDeTarefas::class)->tarefa('asm-1');

    expect($tarefa->etapasConcluidas([]))->toBe(0)
        ->and($tarefa->etapasConcluidas([true, true, true]))->toBe(1)
        ->and($tarefa->etapasConcluidas([true, true, true, true, false, true]))->toBe(1)
        ->and($tarefa->etapasConcluidas([true, true, false, true, true, true]))->toBe(0)
        ->and($tarefa->etapasConcluidas([true, true, true, true, true, true]))->toBe(2)
        ->and($tarefa->etapasConcluidas(array_fill(0, 9, true)))->toBe(3);
});

it('lê o caminho de config hello.tarefas_arquivo', function () {
    config(['hello.tarefas_arquivo' => base_path('tests/Fixtures/tarefas-tolerante.json')]);
    app()->forgetInstance(CatalogoDeTarefas::class);

    expect(app(CatalogoDeTarefas::class)->fases())->toHaveCount(1);
});

it('tolera campos novos e ausentes, e não os manda ao navegador', function () {
    $catalogo = new CatalogoDeTarefas(base_path('tests/Fixtures/tarefas-tolerante.json'));

    $fase = $catalogo->fase(1);
    $tarefa = $catalogo->tarefa('asm-1');

    expect($fase->extras)->toHaveKey('campo_novo_da_fase')
        ->and($tarefa->extras)->toHaveKeys(['testes_escondidos', 'dificuldade'])
        ->and($catalogo->tarefa('asm-2')->nome)->toBe('')
        ->and($tarefa->paraNavegador())->not->toHaveKey('testes_escondidos')
        ->and(json_encode($fase->paraNavegador()))->not->toContain('segredo');
});

it('falha com mensagem clara quando o arquivo não existe', function () {
    (new CatalogoDeTarefas('/nao/existe.json'))->fases();
})->throws(ArquivoDeTarefasInvalido::class, 'não encontrado');
