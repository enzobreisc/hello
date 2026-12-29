<?php

use App\Contas\Jogador;
use App\Jornada\Dialogos\ProgressoDoRoteiro;
use App\Jornada\Progresso;

describe('viagens e final por URL', function () {
    beforeEach(fn () => config(['hello.fases_ativas' => [1, 2, 3, 4, 5, 6]]));

    it('sem jogador, a viagem e o final mandam para o início', function (string $url) {
        $this->get($url)->assertRedirect('/');
    })->with(['/viagem/1', '/viagem/5', '/final']);

    it('jornada nova: a viagem e o final voltam para a abertura, sem spoiler', function (string $url) {
        $this->actingAs(Jogador::create())->get($url)->assertRedirect('/introducao');
    })->with(['/viagem/1', '/viagem/3', '/final']);

    it('com a fase 1 fechada, abre a viagem 1 e continua fechada a viagem 2', function () {
        $jogador = fecharFases(Jogador::create(), [1]);

        $this->actingAs($jogador)->get('/viagem/1')->assertOk();
        $this->actingAs($jogador)->get('/viagem/2')->assertRedirect('/viagem/1');
    });

    it('fase só começada não libera a viagem', function () {
        $jogador = Jogador::create();
        ProgressoDoRoteiro::create(['jogador_id' => $jogador->id, 'roteiro' => 'abertura', 'no' => 'fim', 'escolhas' => [], 'concluido_em' => now()]);
        Progresso::create(['jogador_id' => $jogador->id, 'tarefa' => 'asm-1', 'concluida_em' => now()]);

        $this->actingAs($jogador)->get('/viagem/1')->assertRedirect('/fase/1');
    });

    it('quem já viu a cena pode abrir de novo, mesmo recomeçando', function () {
        $jogador = Jogador::create();
        ProgressoDoRoteiro::create(['jogador_id' => $jogador->id, 'roteiro' => 'viagem2', 'no' => 's01', 'escolhas' => []]);

        $this->actingAs($jogador)->get('/viagem/2')->assertOk();
    });

    it('o final só abre com as seis fases fechadas', function () {
        $jogador = fecharFases(Jogador::create(), [1, 2, 3, 4, 5]);
        $this->actingAs($jogador)->get('/final')->assertRedirect();

        fecharFases($jogador, [6]);
        $this->actingAs($jogador)->get('/final')->assertOk();
    });

    it('as fases e a abertura seguem abertas por URL (Ir direto para uma época)', function () {
        $this->get('/fase/5')->assertOk();
        $this->get('/abertura')->assertOk();
    });
});
