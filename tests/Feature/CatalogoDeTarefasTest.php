<?php

use App\Jornada\ArquivoDeTarefasInvalido;
use App\Jornada\CatalogoDeTarefas;

it('carrega as seis fases e 24 tarefas do arquivo configurado', function () {
    $catalogo = app(CatalogoDeTarefas::class);

    expect($catalogo->fases())->toHaveCount(6)
        ->and(collect($catalogo->fases())->sum(fn ($f) => count($f->tarefas)))->toBe(24)
        ->and($catalogo->tarefa('asm-1')?->fase)->toBe(1)
        ->and($catalogo->tarefa('nao-existe'))->toBeNull();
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
