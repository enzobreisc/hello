<?php

use App\Contas\Jogador;
use App\Jornada\Progresso;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;

uses(RefreshDatabase::class);

function rodarBackfillDoModo(): void
{
    (require database_path('migrations/2027_01_03_000010_preenche_resposta_do_modo_de_contas_antigas.php'))->up();
}

function contaAntiga(array $atributos = []): Jogador
{
    $jogador = Jogador::create([]);
    // Estado de antes da pergunta: sem resposta guardada.
    DB::table('jogadores')->where('id', $jogador->id)->update(['modo_escolhido_em' => null] + $atributos);

    return $jogador->fresh();
}

it('conta antiga com avanço não revê a pergunta, nem antes do backfill', function () {
    $jogador = contaAntiga();
    Progresso::create(['jogador_id' => $jogador->id, 'tarefa' => 'asm-1', 'concluida_em' => now()]);

    // Rede de segurança do controller.
    $this->actingAs($jogador)->get('/modo')->assertInertia(fn ($p) => $p->where('jaEscolheu', true));

    rodarBackfillDoModo();
    expect($jogador->fresh()->modo_escolhido_em)->not->toBeNull();
});

it('o backfill marca conta antiga com modo escolhido e deixa conta nova sem marca', function () {
    $dificil = contaAntiga(['modo' => 'dificil']);
    $nova = contaAntiga();

    rodarBackfillDoModo();

    expect($dificil->fresh()->modo_escolhido_em)->not->toBeNull()
        ->and($nova->fresh()->modo_escolhido_em)->toBeNull();
    $this->actingAs($nova->fresh())->get('/modo')->assertInertia(fn ($p) => $p->where('jaEscolheu', false));
});

it('o backfill não mexe em quem já respondeu e pode rodar duas vezes', function () {
    $jogador = contaAntiga(['modo' => 'facil']);
    $quando = now()->subDays(10)->startOfSecond();
    DB::table('jogadores')->where('id', $jogador->id)->update(['modo_escolhido_em' => $quando]);

    rodarBackfillDoModo();
    rodarBackfillDoModo();

    expect($jogador->fresh()->modo_escolhido_em->equalTo($quando))->toBeTrue();
});

it('conta antiga em outro aparelho (sessão nova) vai direto aos cartões depois do backfill', function () {
    $jogador = contaAntiga(['modo' => 'dificil']);
    rodarBackfillDoModo();

    $this->flushSession();
    $this->actingAs($jogador->fresh())->get('/modo')
        ->assertInertia(fn ($p) => $p->where('jaEscolheu', true)->where('atual', 'dificil'));
});

it('visitante novo, sem escolha, vê a pergunta; a ordem da entrada não muda', function () {
    $this->get('/modo')->assertInertia(fn ($p) => $p->where('jaEscolheu', false)->where('proximo', '/abertura'));

    $this->post('/visitante');
    $this->get('/modo')->assertInertia(fn ($p) => $p->where('jaEscolheu', false)->where('proximo', '/abertura'));
});
