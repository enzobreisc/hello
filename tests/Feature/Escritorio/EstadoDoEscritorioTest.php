<?php

require_once __DIR__.'/../Seguranca/Ajudas.php';

use App\Escritorio\Conquista;
use App\Jornada\Progresso;
use Illuminate\Support\Facades\DB;

function propsDaFase(int $n): array
{
    return test()->get("/fase/{$n}")->viewData('page')['props'];
}

it('com o escritório desligado a página da fase não tem a chave escritorio', function () {
    config(['hello.escritorio' => false]);
    segComo(segJogador());

    expect(propsDaFase(1))->not->toHaveKey('escritorio');
});

it('o padrão do escritório é desligado', function () {
    expect(config('hello.escritorio'))->toBeFalse();
});

it('ligado, a prop traz o estado da fase: marcos desta fase, conquistas e lembranças', function () {
    config(['hello.escritorio' => true]);
    $jogador = segJogador();
    segComo($jogador);
    DB::table('marcos_escritorio')->insert([
        ['jogador_id' => $jogador->id, 'fase' => 1, 'objeto' => 'xt', 'visitas' => 3, 'primeira_em' => now()],
        ['jogador_id' => $jogador->id, 'fase' => 2, 'objeto' => 'fax', 'visitas' => 1, 'primeira_em' => now()],
    ]);
    Conquista::create(['jogador_id' => $jogador->id, 'codigo' => 'primeira-listagem', 'concedida_em' => now()]);

    expect(propsDaFase(1)['escritorio'])->toBe(['estado' => [
        'fase' => 1,
        'marcos' => [['objeto' => 'xt', 'visitas' => 3]],
        'conquistas' => [['codigo' => 'primeira-listagem', 'titulo' => 'Primeira listagem']],
        'lembrancas' => [],
    ]]);
});

it('sem jogador o estado vem vazio, e ler a página nunca grava', function () {
    config(['hello.escritorio' => true]);
    $jogador = segJogador();
    Progresso::create(['jogador_id' => $jogador->id, 'tarefa' => 'md-4', 'concluida_em' => now(), 'pontos' => 1]);

    expect(propsDaFase(6)['escritorio']['estado'])->toBe(['fase' => 6, 'marcos' => [], 'conquistas' => [], 'lembrancas' => []]);

    segComo($jogador);
    propsDaFase(6);
    expect(Conquista::count())->toBe(0)->and(DB::table('marcos_escritorio')->count())->toBe(0);
});

it('a prop do escritório não carrega nada escondido', function () {
    config(['hello.escritorio' => true]);
    $jogador = segJogador();
    segComo($jogador);
    DB::table('marcos_escritorio')->insert(['jogador_id' => $jogador->id, 'fase' => 1, 'objeto' => 'xt', 'visitas' => 1, 'primeira_em' => now()]);

    $estado = propsDaFase(1)['escritorio']['estado'];
    $json = json_encode($estado);

    expect(array_keys($estado))->toBe(['fase', 'marcos', 'conquistas', 'lembrancas'])
        ->and(array_keys($estado['marcos'][0]))->toBe(['objeto', 'visitas'])
        ->and($json)->not->toContain('jogador_id')->not->toContain('solucao')->not->toContain('teste')->not->toContain('restricoes')->not->toContain('"fim"');
});

it('a página da fase com o escritório faz no máximo uma consulta a mais por conta do estado (4)', function () {
    $jogador = segJogador();
    segComo($jogador);

    config(['hello.escritorio' => false]);
    DB::flushQueryLog();
    DB::enableQueryLog();
    propsDaFase(1);
    $sem = count(DB::getQueryLog());

    config(['hello.escritorio' => true]);
    DB::flushQueryLog();
    propsDaFase(1);
    $com = count(DB::getQueryLog());
    DB::disableQueryLog();

    // marcos, conquistas, progressos (lembranças) e o que já existia.
    expect($com - $sem)->toBeLessThanOrEqual(3);
});
