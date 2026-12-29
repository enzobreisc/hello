<?php

use App\Contas\Jogador;
use App\Correcao\Tentativa;
use App\Jornada\CatalogoDeTarefas;
use App\Jornada\Dialogos\ProgressoDoRoteiro;
use App\Jornada\Progresso;

/** Conclui todas as tarefas da fase para o jogador. */
function concluirFase(Jogador $jogador, int $fase): void
{
    foreach (app(CatalogoDeTarefas::class)->fase($fase)->tarefas as $tarefa) {
        Progresso::create(['jogador_id' => $jogador->id, 'tarefa' => $tarefa->id, 'concluida_em' => now()]);
    }
}

function cenaVista(Jogador $jogador, string $roteiro): void
{
    ProgressoDoRoteiro::create(['jogador_id' => $jogador->id, 'roteiro' => $roteiro, 'no' => 'fim', 'escolhas' => [], 'concluido_em' => now()]);
}

function jornadaNoInicio(?Jogador $jogador): mixed
{
    $resposta = $jogador ? test()->actingAs($jogador)->get('/') : test()->get('/');

    return $resposta->assertOk()->viewData('page')['props']['jornada'];
}

describe('onde "Continuar a jornada" leva', function () {
    it('sem jogador não há jornada', function () {
        expect(jornadaNoInicio(null))->toBeNull();
    });

    it('conta nova começa pela introdução, e o botão diz "Começar"', function () {
        $jogador = Jogador::create();

        expect(jornadaNoInicio($jogador))->toBe(['comecou' => false, 'destino' => '/introducao']);
    });

    it('quem já viu a abertura (que vem depois da escolha do modo) vai para a fase 1, sem rever a entrada', function () {
        $jogador = Jogador::create();
        cenaVista($jogador, 'abertura');

        expect(jornadaNoInicio($jogador))->toBe(['comecou' => true, 'destino' => '/fase/1']);
    });

    it('quem já mexeu numa tarefa da fase 1 vai direto para ela', function () {
        $jogador = Jogador::create();
        cenaVista($jogador, 'abertura');
        Progresso::create(['jogador_id' => $jogador->id, 'tarefa' => 'asm-1', 'concluida_em' => null]);

        expect(jornadaNoInicio($jogador))->toBe(['comecou' => true, 'destino' => '/fase/1']);
    });

    it('fase 1 feita e ponte não vista: a ponte', function () {
        $jogador = Jogador::create();
        cenaVista($jogador, 'abertura');
        concluirFase($jogador, 1);

        expect(jornadaNoInicio($jogador)['destino'])->toBe('/viagem/1');
    });

    it('ponte vista, ou uma tarefa da fase seguinte já feita: a fase seguinte', function () {
        $jogador = Jogador::create();
        concluirFase($jogador, 1);
        cenaVista($jogador, config('hello.pontes')['1-4']);
        expect(jornadaNoInicio($jogador)['destino'])->toBe('/fase/4');

        $outro = Jogador::create();
        concluirFase($outro, 1);
        Progresso::create(['jogador_id' => $outro->id, 'tarefa' => 'sql-1', 'concluida_em' => now()]);
        expect(jornadaNoInicio($outro)['destino'])->toBe('/fase/4');
    });

    it('tudo feito: o final', function () {
        $jogador = Jogador::create();
        foreach ([1, 4, 6] as $fase) {
            concluirFase($jogador, $fase);
        }

        expect(jornadaNoInicio($jogador))->toBe(['comecou' => true, 'destino' => '/final']);
    });

    it('tarefa só tentada não conta como concluída', function () {
        $jogador = Jogador::create();
        cenaVista($jogador, 'abertura');
        Progresso::create(['jogador_id' => $jogador->id, 'tarefa' => 'asm-1', 'concluida_em' => null]);

        expect(jornadaNoInicio($jogador)['destino'])->toBe('/fase/1');
    });
});

describe('depois da "Nova jornada"', function () {
    it('as tentativas que sobram não fazem a home dizer "Continuar": volta a ser "Começar"', function () {
        $jogador = Jogador::create();
        cenaVista($jogador, 'abertura');
        Progresso::create(['jogador_id' => $jogador->id, 'tarefa' => 'asm-1', 'concluida_em' => now()]);
        expect(jornadaNoInicio($jogador)['comecou'])->toBeTrue();

        $this->actingAs($jogador)->post('/jornada/nova', ['confirmar' => true]);
        Tentativa::create(['jogador_id' => $jogador->id, 'tarefa' => 'asm-1', 'chave' => 'k1', 'codigo' => 'x']);

        expect(jornadaNoInicio($jogador))->toBe(['comecou' => false, 'destino' => '/introducao']);
    });
});
