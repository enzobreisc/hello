<?php

require_once __DIR__.'/../Seguranca/Ajudas.php';

use App\Contas\Jogador;
use App\Correcao\Tentativa;
use App\Escritorio\MarcoDoEscritorio;
use App\Jornada\Http\LimitesDeUso;
use App\Jornada\Progresso;
use Illuminate\Support\Facades\DB;

beforeEach(fn () => config(['hello.escritorio' => true]));

function marcos(array $objetos, int $fase = 1)
{
    return test()->postJson("/escritorio/{$fase}/marcos", ['objetos' => $objetos]);
}

it('grava os objetos visitados e soma uma visita por lote', function () {
    segComo(segJogador());

    marcos(['xt', 'balde'])->assertOk();
    marcos(['balde'])->assertOk();

    $linhas = MarcoDoEscritorio::orderBy('objeto')->get();
    expect($linhas->pluck('visitas', 'objeto')->all())->toBe(['balde' => 2, 'xt' => 1])
        ->and($linhas->first()->primeira_em)->not->toBeNull()
        ->and($linhas->every(fn ($m) => $m->fase === 1))->toBeTrue();
});

it('um id repetido no lote conta uma visita só', function () {
    segComo(segJogador());

    marcos(array_fill(0, 10, 'balde'))->assertOk();

    expect(MarcoDoEscritorio::where('objeto', 'balde')->value('visitas'))->toBe(1);
});

it('com o escritório desligado a rota é 404 e nada é gravado', function () {
    config(['hello.escritorio' => false]);
    segComo(segJogador());

    marcos(['xt'])->assertNotFound();

    expect(MarcoDoEscritorio::count())->toBe(0);
});

it('fase inativa ou inexistente é 404', function () {
    segComo(segJogador());
    config(['hello.fases_ativas' => [1, 4, 6]]);

    marcos(['pc'], 2)->assertNotFound();
    marcos(['xt'], 99)->assertNotFound();
});

it('quem não entrou não grava nada', function () {
    marcos(['xt'])->assertUnauthorized();

    expect(MarcoDoEscritorio::count())->toBe(0);
});

it('objeto fora do catálogo, com barra, ponto, nulo ou 10 mil caracteres, é recusado', function (mixed $objeto) {
    segComo(segJogador());

    $r = marcos(['xt', $objeto])->assertStatus(422);

    expect(MarcoDoEscritorio::count())->toBe(0)
        ->and($r->getContent())->not->toContain('docs/')->not->toContain(base_path());
})->with([
    'fora do catálogo' => ['cofre-secreto'],
    'de outra fase' => ['pizza'],
    'com barra' => ['../../.env'],
    'com ponto' => ['xt.json'],
    'com nulo' => ["x\0t"],
    'maiúscula' => ['XT'],
    'gigante' => [str_repeat('a', 10000)],
    'número' => [7],
    'lista' => [['xt']],
]);

it('lote com mais de 20 ids ou sem a lista é recusado', function () {
    segComo(segJogador());

    marcos(array_map(fn ($i) => "x{$i}", range(1, 21)))->assertStatus(422);
    test()->postJson('/escritorio/1/marcos', [])->assertStatus(422);
    test()->postJson('/escritorio/1/marcos', ['objetos' => 'xt'])->assertStatus(422);
    expect(MarcoDoEscritorio::count())->toBe(0);
});

it('um lote vazio vale: só reavalia as conquistas', function () {
    segComo(segJogador());

    marcos([])->assertOk()->assertJson(['conquistas_novas' => []]);
});

it('marcos do escritório: 429 depois do teto, e lote grande é recusado', function () {
    [$porJogador] = LimitesDeUso::VALORES[LimitesDeUso::MARCOS];
    segComo(segJogador());

    $codigos = [];
    for ($i = 0; $i < $porJogador; $i++) {
        $codigos[] = marcos(['xt'])->getStatusCode();
    }
    expect($codigos)->not->toContain(429);

    $r = marcos(['xt'])->assertStatus(429);
    expect($r->headers->get('Retry-After'))->not->toBeNull();
    marcos(array_map(fn ($i) => "x{$i}", range(1, 21)))->assertStatus(429);
});

it('marcos do escritório: o teto por IP vale mesmo trocando de jogador', function () {
    [, $porIp] = LimitesDeUso::VALORES[LimitesDeUso::MARCOS];
    $codigos = [];
    for ($i = 0; $i < $porIp + 1; $i++) {
        segComo(Jogador::create(['apelido' => "jogador{$i}"]));
        $codigos[] = test()->withServerVariables(['REMOTE_ADDR' => '198.51.100.9'])->postJson('/escritorio/1/marcos', ['objetos' => ['xt']])->getStatusCode();
    }

    expect($codigos[$porIp])->toBe(429)->and(array_slice($codigos, 0, $porIp))->not->toContain(429);
});

it('marcos do escritório sem token dão 419', function () {
    segLigarCsrf();
    segComo(segJogador());

    test()->call('POST', '/escritorio/1/marcos', ['objetos' => ['xt']])->assertStatus(419);

    expect(MarcoDoEscritorio::count())->toBe(0);
});

it('marcos e conquistas de A nunca aparecem para B', function () {
    $a = Jogador::create(['apelido' => 'ana-a']);
    $b = Jogador::create(['apelido' => 'bia-b']);
    segComo($a);
    DB::table('marcos_escritorio')->insert(['jogador_id' => $a->id, 'fase' => 1, 'objeto' => 'balde', 'visitas' => 9, 'primeira_em' => now()]);
    marcos(['balde'])->assertOk();
    expect(DB::table('conquistas')->where('jogador_id', $a->id)->count())->toBe(1);

    segComo($b);
    $props = test()->get('/fase/1')->viewData('page')['props'];

    expect($props['escritorio']['estado']['marcos'])->toBe([])
        ->and($props['escritorio']['estado']['conquistas'])->toBe([]);
    // jogador_id no corpo é ignorado: o registro é sempre de quem está logado.
    test()->postJson('/escritorio/1/marcos', ['objetos' => ['xt'], 'jogador_id' => $a->id])->assertOk();
    expect(MarcoDoEscritorio::where('jogador_id', $b->id)->count())->toBe(1)
        ->and(MarcoDoEscritorio::where('jogador_id', $a->id)->where('objeto', 'xt')->exists())->toBeFalse();
});

it('marco nunca altera progresso, pontos, ranking nem libera tarefa', function () {
    $jogador = segJogador();
    segComo($jogador);
    Progresso::create(['jogador_id' => $jogador->id, 'tarefa' => 'asm-1', 'concluida_em' => now(), 'pontos' => 50]);
    $antes = [Progresso::count(), Progresso::sum('pontos'), Tentativa::count(), DB::table('resultados')->count(), DB::table('usos_ia')->count(), DB::table('passeios_vistos')->count()];

    marcos(['xt', 'matricial', 'passeio'])->assertOk();
    test()->postJson('/escritorio/1/marcos', ['objetos' => ['balde'], 'pontos' => 999, 'tarefa' => 'asm-5', 'concluida' => true, 'progresso' => ['asm-2' => true]])->assertOk();

    expect([Progresso::count(), Progresso::sum('pontos'), Tentativa::count(), DB::table('resultados')->count(), DB::table('usos_ia')->count(), DB::table('passeios_vistos')->count()])->toBe($antes)
        ->and(Progresso::first()->pontos)->toBe(50);
    expect(test()->get('/ranking')->getContent())->not->toContain('primeira-listagem');
});

it('Nova jornada zera marcos e conquistas, e só os do jogador', function () {
    $a = Jogador::create(['apelido' => 'ana-a']);
    $b = Jogador::create(['apelido' => 'bia-b']);
    foreach ([$a, $b] as $j) {
        DB::table('marcos_escritorio')->insert(['jogador_id' => $j->id, 'fase' => 1, 'objeto' => 'matricial', 'visitas' => 1, 'primeira_em' => now()]);
        DB::table('conquistas')->insert(['jogador_id' => $j->id, 'codigo' => 'primeira-listagem', 'concedida_em' => now()]);
    }

    segComo($a);
    test()->post('/jornada/nova', ['confirmar' => true])->assertRedirect();

    expect(DB::table('marcos_escritorio')->where('jogador_id', $a->id)->count())->toBe(0)
        ->and(DB::table('conquistas')->where('jogador_id', $a->id)->count())->toBe(0)
        ->and(DB::table('marcos_escritorio')->where('jogador_id', $b->id)->count())->toBe(1)
        ->and(DB::table('conquistas')->where('jogador_id', $b->id)->count())->toBe(1);
});

it('excluir a conta apaga marcos e conquistas', function () {
    $jogador = segJogador();
    DB::table('marcos_escritorio')->insert(['jogador_id' => $jogador->id, 'fase' => 1, 'objeto' => 'xt', 'visitas' => 1, 'primeira_em' => now()]);
    DB::table('conquistas')->insert(['jogador_id' => $jogador->id, 'codigo' => 'primeira-listagem', 'concedida_em' => now()]);

    $jogador->delete();

    expect(DB::table('marcos_escritorio')->count())->toBe(0)->and(DB::table('conquistas')->count())->toBe(0);
});
