<?php

require_once __DIR__.'/../Seguranca/Ajudas.php';

use App\Contas\Jogador;
use App\Escritorio\Lembrancas;
use App\Jornada\CatalogoDeTarefas;
use App\Jornada\Progresso;
use App\Passeio\PasseioConcluido;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

beforeEach(fn () => config(['hello.escritorio' => true]));

function fecharFase(Jogador $jogador, int $fase, int $deixarDeFora = 0): void
{
    $ids = collect(app(CatalogoDeTarefas::class)->fase($fase)->tarefas)->map(fn ($t) => $t->id)->all();
    foreach (array_slice($ids, 0, count($ids) - $deixarDeFora) as $id) {
        Progresso::create(['jogador_id' => $jogador->id, 'tarefa' => $id, 'concluida_em' => now(), 'pontos' => 10]);
    }
}

it('a lembrança existe quando a fase está fechada em progressos, e só então', function () {
    $jogador = segJogador();
    $lembrancas = app(Lembrancas::class);
    expect($lembrancas->de($jogador))->toBe([]);

    fecharFase($jogador, 1, 1);
    expect($lembrancas->de($jogador))->toBe([]);

    fecharFase($jogador, 4);
    Progresso::create(['jogador_id' => $jogador->id, 'tarefa' => 'asm-5', 'concluida_em' => now(), 'pontos' => 10]);

    expect(collect($lembrancas->de($jogador))->pluck('codigo')->all())->toBe(['folha-dalva', 'boleto-marlene']);
});

it('a lembrança não tem tabela: é só derivada de progressos', function () {
    $jogador = segJogador();
    fecharFase($jogador, 1);
    fecharFase($jogador, 2);

    expect(app(Lembrancas::class)->de($jogador))->toHaveCount(2);

    Progresso::where('jogador_id', $jogador->id)->delete();
    expect(app(Lembrancas::class)->de($jogador))->toBe([])
        ->and(collect(Schema::getTableListing())->filter(fn ($t) => str_contains($t, 'lembranca')))->toBeEmpty();
});

it('ler o Passeio até o fim não gera lembrança', function () {
    $jogador = segJogador();
    PasseioConcluido::create(['jogador_id' => $jogador->id, 'tarefa' => 'asm-1', 'concluido_em' => now()]);

    expect(app(Lembrancas::class)->de($jogador))->toBe([]);
});

it('a prop da fase traz as lembranças ganhas, e só as do jogador', function () {
    $a = segJogador('ana-a');
    $b = segJogador('bia-b');
    fecharFase($a, 3);

    segComo($a);
    $deA = test()->get('/fase/1')->viewData('page')['props']['escritorio']['estado']['lembrancas'];
    segComo($b);
    $deB = test()->get('/fase/1')->viewData('page')['props']['escritorio']['estado']['lembrancas'];

    expect($deA)->toBe([['fase' => 3, 'codigo' => 'cracha-kelly', 'titulo' => 'O crachá com o nome errado de propósito']])
        ->and($deB)->toBe([]);
    expect(DB::table('conquistas')->count())->toBe(0);
});

// ---- a parede de 2026 (E7): as cinco lembranças da fase 6 saem de `progressos`, e só de lá.

it('a parede de 2026 recebe as cinco lembranças quando as cinco fases anteriores estão fechadas, na ordem das épocas', function () {
    $jogador = segJogador();
    foreach ([1, 2, 3, 4, 5] as $fase) {
        fecharFase($jogador, $fase);
    }
    segComo($jogador);

    $props = test()->get('/fase/6')->viewData('page')['props']['escritorio'];

    expect(collect($props['estado']['lembrancas'])->pluck('fase')->all())->toBe([1, 2, 3, 4, 5])
        ->and(collect($props['estado']['lembrancas'])->pluck('codigo')->all())->toBe(['folha-dalva', 'disquete-vania', 'cracha-kelly', 'boleto-marlene', 'adesivo-bia'])
        ->and($props['fase'])->toBe(6)
        ->and($props['lembranca']['objeto'])->toBe('obj-lembrancas');
});

it('quem pulou épocas (rota reduzida) chega à parede só com o que ganhou: as outras molduras ficam vazias', function () {
    $jogador = segJogador();
    fecharFase($jogador, 1);
    fecharFase($jogador, 4);
    fecharFase($jogador, 5, 1);
    segComo($jogador);

    $fases = collect(test()->get('/fase/6')->viewData('page')['props']['escritorio']['estado']['lembrancas'])->pluck('fase')->all();

    expect($fases)->toBe([1, 4]);
});

it('fechar a própria fase 6 não cria lembrança: a parede é das cinco épocas de antes', function () {
    $jogador = segJogador();
    fecharFase($jogador, 6);

    expect(app(Lembrancas::class)->de($jogador))->toBe([]);
    expect(array_keys(Lembrancas::DA_FASE))->toBe([1, 2, 3, 4, 5]);
});

it('a parede de um jogador não vaza para outro, e a prop não traz id de jogador nem de linha', function () {
    $a = segJogador('ana-a');
    $b = segJogador('bia-b');
    foreach ([1, 2, 3, 4, 5] as $fase) {
        fecharFase($a, $fase);
    }

    segComo($b);
    $deB = test()->get('/fase/6')->viewData('page')['props']['escritorio']['estado'];
    segComo($a);
    $deA = test()->get('/fase/6')->viewData('page')['props']['escritorio']['estado'];

    expect($deB['lembrancas'])->toBe([])->and($deA['lembrancas'])->toHaveCount(5);
    expect(array_keys($deA))->toBe(['fase', 'marcos', 'conquistas', 'lembrancas'])->and(array_keys($deA['lembrancas'][0]))->toBe(['fase', 'codigo', 'titulo']);
});

it('com o flag desligado a fase 6 não traz a parede (a v1 não muda)', function () {
    config(['hello.escritorio' => false]);
    $jogador = segJogador();
    foreach ([1, 2, 3, 4, 5] as $fase) {
        fecharFase($jogador, $fase);
    }
    segComo($jogador);

    test()->get('/fase/6')->assertOk()->assertInertia(fn ($page) => $page->component('Fase')->where('escritorio', null));
});

it('abrir a página da fase 6 nunca grava lembrança nem marco: só lê', function () {
    $jogador = segJogador();
    foreach ([1, 2, 3, 4, 5] as $fase) {
        fecharFase($jogador, $fase);
    }
    segComo($jogador);
    $antes = [DB::table('progressos')->count(), DB::table('conquistas')->count(), DB::table('marcos_escritorio')->count()];

    test()->get('/fase/6')->assertOk();

    expect([DB::table('progressos')->count(), DB::table('conquistas')->count(), DB::table('marcos_escritorio')->count()])->toBe($antes);
});
