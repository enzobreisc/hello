<?php

require_once __DIR__.'/../Seguranca/Ajudas.php';

use App\Escritorio\Catalogo;
use App\Escritorio\Conquista;
use App\Escritorio\Conquistas;
use App\Jornada\CatalogoDeTarefas;
use App\Jornada\Progresso;
use Illuminate\Support\Facades\DB;

beforeEach(fn () => config(['hello.escritorio' => true]));

function visitar(int $fase, string $objeto, int $vezes): void
{
    for ($i = 0; $i < $vezes; $i++) {
        test()->postJson("/escritorio/{$fase}/marcos", ['objetos' => [$objeto]])->assertOk();
    }
}

it('a conquista é concedida uma vez, com a data da primeira', function () {
    $jogador = segJogador();
    segComo($jogador);

    $r = test()->postJson('/escritorio/1/marcos', ['objetos' => ['matricial']])->assertOk();
    expect($r->json('conquistas_novas'))->toBe([['codigo' => 'primeira-listagem', 'titulo' => 'Primeira listagem']]);
    $primeira = Conquista::where('codigo', 'primeira-listagem')->value('concedida_em');

    $this->travelTo(now()->addDay());
    $r = test()->postJson('/escritorio/1/marcos', ['objetos' => ['matricial']])->assertOk();

    expect($r->json('conquistas_novas'))->toBe([])
        ->and(Conquista::where('jogador_id', $jogador->id)->count())->toBe(1)
        ->and(Conquista::first()->concedida_em->equalTo($primeira))->toBeTrue();
});

it('a conquista de dez visitas só sai na décima', function () {
    segComo(segJogador());

    visitar(1, 'balde', 9);
    expect(Conquista::where('codigo', 'mesa-do-fundo')->exists())->toBeFalse();

    visitar(1, 'balde', 1);
    expect(Conquista::where('codigo', 'mesa-do-fundo')->exists())->toBeTrue();
});

it('o cliente não escolhe a conquista: campo no corpo não concede nada', function () {
    segComo(segJogador());

    test()->postJson('/escritorio/1/marcos', ['objetos' => ['xt'], 'conquistas' => ['mesa-do-fundo'], 'codigo' => 'mesa-do-fundo', 'visitas' => 99, 'concedida_em' => '2000-01-01'])->assertOk();
    test()->postJson('/escritorio/1/marcos', ['objetos' => ['mesa-do-fundo']])->assertStatus(422);

    expect(Conquista::count())->toBe(0);
});

it('a conquista de uma época não nasce de marcos de outra fase', function () {
    segComo(segJogador());

    visitar(6, 'planta', 1);

    expect(Conquista::pluck('codigo')->all())->toBe(['planta']);
});

it('conquista derivada de progresso vem do servidor, só depois da tarefa concluída', function () {
    $jogador = segJogador();
    segComo($jogador);

    test()->postJson('/escritorio/6/marcos', ['objetos' => []])->assertOk();
    expect(Conquista::where('codigo', 'eu-nao-vou')->exists())->toBeFalse();

    Progresso::create(['jogador_id' => $jogador->id, 'tarefa' => 'md-4', 'concluida_em' => now(), 'pontos' => 100]);
    $r = test()->postJson('/escritorio/6/marcos', ['objetos' => []])->assertOk();

    expect(collect($r->json('conquistas_novas'))->pluck('codigo')->all())->toBe(['eu-nao-vou']);
});

it('conquista que pede marco e tarefa precisa dos dois', function () {
    $jogador = segJogador();
    segComo($jogador);

    visitar(4, 'armario', 1);
    expect(Conquista::where('codigo', 'cabo-de-rede')->exists())->toBeFalse();

    Progresso::create(['jogador_id' => $jogador->id, 'tarefa' => 'sql-4', 'concluida_em' => now(), 'pontos' => 100]);
    visitar(4, 'armario', 1);

    expect(Conquista::pluck('codigo')->sort()->values()->all())->toBe(['cabo-de-rede', 'zero-nao-menos-1']);
});

it('sem achado inventado exige md-2 concluída sem nenhuma pista', function () {
    $jogador = segJogador();
    segComo($jogador);
    Progresso::create(['jogador_id' => $jogador->id, 'tarefa' => 'md-2', 'concluida_em' => now(), 'pontos' => 10]);
    DB::table('usos_pista')->insert(['jogador_id' => $jogador->id, 'tarefa' => 'md-2', 'nivel' => 1, 'etapa' => 1, 'modo' => 'normal', 'custo' => 5]);

    test()->postJson('/escritorio/6/marcos', ['objetos' => []])->assertOk();
    expect(Conquista::where('codigo', 'sem-achado-inventado')->exists())->toBeFalse();

    DB::table('usos_pista')->delete();
    test()->postJson('/escritorio/6/marcos', ['objetos' => []])->assertOk();
    expect(Conquista::where('codigo', 'sem-achado-inventado')->exists())->toBeTrue();
});

it('conquista nunca dá ponto nem mexe em progresso, ranking, tentativas ou cota de IA', function () {
    $jogador = segJogador();
    segComo($jogador);
    Progresso::create(['jogador_id' => $jogador->id, 'tarefa' => 'md-4', 'concluida_em' => now(), 'pontos' => 40]);
    $antes = [Progresso::count(), (int) Progresso::sum('pontos'), DB::table('tentativas')->count(), DB::table('resultados')->count(), DB::table('usos_ia')->count()];

    visitar(6, 'planta', 1);
    test()->postJson('/escritorio/6/marcos', ['objetos' => []])->assertOk();

    expect(Conquista::count())->toBe(2)
        ->and([Progresso::count(), (int) Progresso::sum('pontos'), DB::table('tentativas')->count(), DB::table('resultados')->count(), DB::table('usos_ia')->count()])->toBe($antes);
});

it('toda regra aponta para objetos e tarefas que existem', function () {
    foreach (Conquistas::REGRAS as $codigo => $regra) {
        foreach (array_keys($regra['marcos'] ?? []) as $objeto) {
            expect(Catalogo::contem($regra['fase'], $objeto))->toBeTrue("{$codigo}: objeto {$objeto} fora do catálogo da fase {$regra['fase']}");
        }
        $ids = collect(app(CatalogoDeTarefas::class)->fase($regra['fase'])->tarefas)->map(fn ($t) => $t->id)->all();
        foreach (array_merge($regra['tarefas'] ?? [], $regra['sem_pista'] ?? []) as $tarefa) {
            expect($ids)->toContain($tarefa);
        }
        expect($codigo)->toMatch('/^[a-z0-9-]{1,40}$/');
    }
});
