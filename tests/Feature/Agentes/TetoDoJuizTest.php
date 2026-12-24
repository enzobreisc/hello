<?php

use App\Agentes\Avaliacao\Juiz\AgenteJuiz;
use App\Agentes\Avaliacao\Juiz\JuizDeRubrica;
use App\Agentes\Cota\ControleDeCota;
use App\Agentes\Cota\RegistroDeUso;

/** Uma tentativa reprovada da fase 6 (md-1), com chave do Groq de mentira: o juiz quer rodar. */
function tentativaReprovadaDaFase6(): array
{
    test()->post('/visitante');

    return test()->postJson('/tarefas/md-1/tentativas', ['codigo' => 'Agente 1 · a.ts', 'chave' => 'k-'.bin2hex(random_bytes(4))])
        ->assertCreated()
        ->json();
}

beforeEach(function () {
    config(['ai.providers.groq.key' => 'chave-de-teste-12345678', 'hello.agentes.modelo' => 'modelo-x']);
});

it('o teto do juiz vem de config/hello.php e o padrão é 20 pedidos por dia', function () {
    expect(config('hello.agentes.cotas.juiz'))->toBe(20);
});

it('o juiz para no teto diário, a correção segue sem 500 e a mensagem avisa', function () {
    config(['hello.agentes.cotas.juiz' => 2, 'hello.agentes.cotas.global' => 100]);
    AgenteJuiz::fake([['comentario' => 'Primeiro.'], ['comentario' => 'Segundo.']])->preventStrayPrompts();

    $r1 = tentativaReprovadaDaFase6();
    $r2 = tentativaReprovadaDaFase6();
    $r3 = tentativaReprovadaDaFase6();

    expect($r1['situacao'])->toBe('reprovada')->and($r2['situacao'])->toBe('reprovada')->and($r3['situacao'])->toBe('reprovada');
    expect(collect($r3['resultados'])->pluck('mensagem')->implode(' '))->toContain(JuizDeRubrica::AVISO_SEM_COTA);
    expect(RegistroDeUso::where('origem', RegistroDeUso::JUIZ)->count())->toBe(2)
        ->and(RegistroDeUso::where('origem', RegistroDeUso::JUIZ)->sum('passos'))->toBe(2);
});

it('teto do juiz zero desliga o juiz sem erro', function () {
    config(['hello.agentes.cotas.juiz' => 0]);
    AgenteJuiz::fake()->preventStrayPrompts();

    $r = tentativaReprovadaDaFase6();

    expect($r['situacao'])->toBe('reprovada');
    AgenteJuiz::assertNeverPrompted();
    expect(RegistroDeUso::where('origem', RegistroDeUso::JUIZ)->count())->toBe(0);
});

it('o juiz nunca passa do que sobra da cota global, e as partidas ficam com o resto', function () {
    config(['hello.agentes.cotas' => ['global' => 10, 'jogador' => 100, 'ip' => 100, 'juiz' => 50]]);
    RegistroDeUso::create(['modelo' => 'm', 'passos' => 6, 'origem' => RegistroDeUso::AO_VIVO, 'custo' => 0]);
    $cota = app(ControleDeCota::class);

    $liberadas = 0;
    for ($i = 0; $i < 5; $i++) {
        if ($cota->autorizar('m', 1, null, RegistroDeUso::JUIZ, passos: 1)->permitida) {
            $liberadas++;
        }
    }

    expect($liberadas)->toBe(4)
        ->and($cota->usadoHoje('m'))->toBe(10)
        ->and($cota->autorizar('m', 1, null, RegistroDeUso::AO_VIVO, passos: 6)->permitida)->toBeFalse();
});

it('o juiz não come a cota por jogador nem por IP das partidas', function () {
    config(['hello.agentes.cotas' => ['global' => 100, 'jogador' => 6, 'ip' => 6, 'juiz' => 20]]);
    $cota = app(ControleDeCota::class);

    for ($i = 0; $i < 3; $i++) {
        expect($cota->autorizar('m', 1, '10.0.0.1', RegistroDeUso::JUIZ, passos: 1)->permitida)->toBeTrue();
    }

    $partida = $cota->autorizar('m', 1, '10.0.0.1', RegistroDeUso::AO_VIVO, passos: 6);
    // Só a própria partida (6) conta para o jogador; os 3 do juiz ficam de fora (somariam 9).
    expect($partida->permitida)->toBeTrue()
        ->and($cota->resumo('m', 1)['usados'])->toBe(6)
        ->and($cota->usadoHojeDaOrigem('m', RegistroDeUso::JUIZ))->toBe(3);
});

it('o consumo do juiz fica registrado como as partidas, com origem juiz e um pedido', function () {
    AgenteJuiz::fake([['comentario' => 'Revise o plano.']])->preventStrayPrompts();

    tentativaReprovadaDaFase6();

    $uso = RegistroDeUso::where('origem', RegistroDeUso::JUIZ)->sole();
    expect($uso->modelo)->toBe('modelo-x')->and($uso->passos)->toBe(1)->and($uso->jogador_id)->not->toBeNull();
});

it('se a cota falhar de vez, a tentativa responde sem 500 e usa só as regras fixas', function () {
    $this->mock(ControleDeCota::class, fn ($mock) => $mock->shouldReceive('autorizar')->andThrow(new RuntimeException('banco fora')));
    AgenteJuiz::fake()->preventStrayPrompts();

    $r = tentativaReprovadaDaFase6();

    expect($r['situacao'])->toBe('reprovada');
    AgenteJuiz::assertNeverPrompted();
});
