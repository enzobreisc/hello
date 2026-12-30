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
