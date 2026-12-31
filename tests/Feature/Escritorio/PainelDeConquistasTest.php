<?php

require_once __DIR__.'/../Seguranca/Ajudas.php';

use App\Escritorio\Conquista;
use App\Escritorio\Conquistas;
use App\Escritorio\Lembrancas;
use App\Jornada\Progresso;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;

function painel(): array
{
    return test()->get('/conquistas')->assertOk()->viewData('page')['props'];
}

it('com o escritório desligado a página não existe e o menu não ganha o link', function () {
    config(['hello.escritorio' => false]);
    segComo(segJogador());

    test()->get('/conquistas')->assertNotFound();
    test()->get('/')->assertOk()->assertInertia(fn (Assert $p) => $p->where('escritorio_ligado', false));
});

it('ligado, traz o catálogo inteiro, com ganha só para o que o servidor concedeu', function () {
    config(['hello.escritorio' => true]);
    $jogador = segJogador();
    segComo($jogador);
    Conquista::create(['jogador_id' => $jogador->id, 'codigo' => 'mesa-do-fundo', 'concedida_em' => now()]);
    foreach (['asm-1', 'asm-2', 'asm-3', 'asm-4', 'asm-5'] as $t) {
        Progresso::create(['jogador_id' => $jogador->id, 'tarefa' => $t, 'concluida_em' => now(), 'pontos' => 1]);
    }

    $props = painel();

    expect($props['selos'])->toHaveCount(count(Conquistas::REGRAS))
        ->and($props['lembrancas'])->toHaveCount(count(Lembrancas::DA_FASE));
    $mesa = collect($props['selos'])->firstWhere('codigo', 'mesa-do-fundo');
    expect($mesa)->toBe(['codigo' => 'mesa-do-fundo', 'titulo' => 'Mesa do fundo', 'fase' => 1, 'ano' => 1985, 'ganha' => true])
        ->and(collect($props['selos'])->where('ganha', true)->pluck('codigo')->all())->toBe(['mesa-do-fundo'])
        ->and(collect($props['lembrancas'])->where('ganha', true)->pluck('codigo')->all())->toBe(['folha-dalva']);
});

it('as regras ficam no servidor: nenhum campo além da lista fixa chega ao navegador', function () {
    config(['hello.escritorio' => true]);
    segComo(segJogador());

    $props = painel();

    // Além das props compartilhadas de sempre, só `selos` e `lembrancas`.
    expect(array_values(array_diff(array_keys($props), ['aviso', 'errors', 'escritorio_ligado', 'jogador'])))->toEqualCanonicalizing(['selos', 'lembrancas'])
        ->and(array_keys($props['selos'][0]))->toBe(['codigo', 'titulo', 'fase', 'ano', 'ganha']);
    $texto = json_encode(['selos' => $props['selos'], 'lembrancas' => $props['lembrancas']]);
    foreach (['marcos', 'tarefas', 'sem_pista', 'jogador_id', 'concedida_em', 'sql-4', 'md-2'] as $segredo) {
        expect($texto)->not->toContain($segredo);
    }
});

it('sem jogador nada está ganho, e abrir a página nunca grava', function () {
    config(['hello.escritorio' => true]);
    $jogador = segJogador();
    Progresso::create(['jogador_id' => $jogador->id, 'tarefa' => 'md-4', 'concluida_em' => now(), 'pontos' => 1]);

    $props = painel();

    expect(collect($props['selos'])->where('ganha', true))->toBeEmpty()
        ->and(collect($props['lembrancas'])->where('ganha', true))->toBeEmpty();

    segComo($jogador);
    painel();
    expect(Conquista::count())->toBe(0);
});

it('a conquista de A nunca aparece para B', function () {
    config(['hello.escritorio' => true]);
    $a = segJogador('a');
    Conquista::create(['jogador_id' => $a->id, 'codigo' => 'planta', 'concedida_em' => now()]);
    segComo(segJogador('b'));

    expect(collect(painel()['selos'])->where('ganha', true))->toBeEmpty();
});

it('ler a página não concede nem soma nada, mesmo com tudo que daria a conquista', function () {
    config(['hello.escritorio' => true]);
    $jogador = segJogador();
    segComo($jogador);
    DB::table('marcos_escritorio')->insert(['jogador_id' => $jogador->id, 'fase' => 1, 'objeto' => 'matricial', 'visitas' => 1, 'primeira_em' => now()]);

    expect(collect(painel()['selos'])->firstWhere('codigo', 'primeira-listagem')['ganha'])->toBeFalse()
        ->and(Conquista::count())->toBe(0);
});
