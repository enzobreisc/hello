<?php

use App\Contas\Jogador;
use App\Jornada\Dialogos\ProgressoDoRoteiro;
use App\Jornada\RotaDaJornada;

it('versão 1: Assembly leva à ponte para SQL e SQL à ponte para os agentes', function () {
    entrarComTudoFechado();
    $this->get('/viagem/1')->assertOk()->assertInertia(fn ($page) => $page
        ->component('Viagem')
        ->where('roteiro.id', 'ponte_asm_sql')
        ->where('roteiro.tipo', 'ponte')
        ->where('roteiro.de_ano', 1985)
        ->where('roteiro.para_ano', 2005)
        ->where('numero', 1)
        ->where('proxima.fase', 4)
        ->where('proxima.linguagem', 'SQL'));

    $this->get('/viagem/4')->assertInertia(fn ($page) => $page
        ->where('roteiro.id', 'ponte_sql_md')
        ->where('proxima.fase', 6)
        ->where('proxima.linguagem', 'Agentes de IA'));
});

it('versão 1: o fim de cada fase aponta para a viagem certa, e a última para o final', function () {
    $this->get('/fase/1')->assertInertia(fn ($page) => $page->where('proxima', '/viagem/1'));
    $this->get('/fase/4')->assertInertia(fn ($page) => $page->where('proxima', '/viagem/4'));
    $this->get('/fase/6')->assertInertia(fn ($page) => $page->where('proxima', '/final'));
});

it('versão 1: a abertura leva à primeira fase ativa e o início só lista as ativas', function () {
    $this->get('/abertura')->assertInertia(fn ($page) => $page->where('primeiraFase', 1));
    $this->get('/')->assertInertia(fn ($page) => $page->where('fasesAtivas', [1, 4, 6]));
});

it('versão 2: com todas as fases ativas, valem as viagens 1 a 5', function () {
    entrarComTudoFechado();
    config(['hello.fases_ativas' => [1, 2, 3, 4, 5, 6]]);

    foreach (range(1, 5) as $n) {
        $this->get("/viagem/{$n}")->assertOk()->assertInertia(fn ($page) => $page
            ->where('roteiro.id', "viagem{$n}")
            ->where('proxima.fase', $n + 1));
    }
    $this->get('/fase/2')->assertOk();
});

it('configurável: outra lista de fases muda a rota sem mexer no código', function () {
    config(['hello.fases_ativas' => [1, 2, 4, 6]]);
    $rota = RotaDaJornada::daConfig();

    expect($rota->roteiroDaViagem(1))->toBe('viagem1')       // 1 → 2: vizinhas
        ->and($rota->roteiroDaViagem(2))->toBeNull()         // 2 → 4: sem ponte configurada
        ->and($rota->roteiroDaViagem(4))->toBe('ponte_sql_md')
        ->and($rota->roteiroDaViagem(6))->toBeNull()
        ->and($rota->proximaDe(6))->toBeNull();

    $this->get('/viagem/2')->assertNotFound();
});

it('lista de fases malformada cai em todas as fases, sem quebrar', function () {
    $rota = new RotaDaJornada(['x', 9, 0], []);

    expect($rota->ativas())->toBe([1, 2, 3, 4, 5, 6]);
});

it('guarda o progresso da ponte separado do da viagem normal', function () {
    $jogador = fecharFases(Jogador::create());
    $this->actingAs($jogador);

    $this->postJson('/roteiros/ponte_asm_sql/progresso', ['no' => 'c24', 'escolhas' => []])->assertOk();

    expect(ProgressoDoRoteiro::sole()->roteiro)->toBe('ponte_asm_sql');
    $this->get('/viagem/1')->assertInertia(fn ($page) => $page->where('progresso.no', 'c24'));
});

it('o roteiro das pontes só chega validado: nós, personagens e tipo', function () {
    entrarComTudoFechado();
    $this->get('/viagem/4')->assertInertia(fn ($page) => $page
        ->where('roteiro.versao_esquema', 2)
        ->has('roteiro.pula')
        ->missing('roteiro.anotacoes_historicas'));
});
