<?php

use App\Contas\Jogador;
use App\Jornada\Dialogos\ProgressoDoRoteiro;
use App\Jornada\Progresso;

// Ordem da entrada: introdução → modo → abertura → fase 1. O Passeio vem depois da escolha do modo e não passa pela abertura.

it('a introdução abre sem jogador, sem sessão e sem cookie de login', function () {
    $this->get('/introducao')->assertOk()->assertInertia(fn ($p) => $p->component('Introducao'));

    $this->assertGuest();
    expect(Jogador::count())->toBe(0);
});

it('"Jogar" cria o visitante e leva à introdução, que ainda abre para ele', function () {
    $this->post('/visitante')->assertRedirect('/introducao');

    $this->get('/introducao')->assertOk()->assertInertia(fn ($p) => $p->component('Introducao'));
});

it('quem já tem conta não revê a introdução: segue para o ponto atual da jornada', function () {
    $conta = Jogador::create();
    $conta->virarConta('Ana', 'ana@exemplo.com.br', 'segredo-forte');
    cenaVistaNaEntrada($conta);

    $this->actingAs($conta)->get('/introducao')->assertRedirect('/fase/1');
});

it('quem já tem progresso não revê a introdução', function () {
    $visitante = Jogador::create();
    Progresso::create(['jogador_id' => $visitante->id, 'tarefa' => 'asm-1', 'concluida_em' => null]);
    cenaVistaNaEntrada($visitante);

    $this->actingAs($visitante)->get('/introducao')->assertRedirect('/fase/1');
});

it('a escolha do modo leva à abertura na primeira vez e à fase para quem já começou', function () {
    $novo = Jogador::create();
    $this->actingAs($novo)->get('/modo')->assertInertia(fn ($p) => $p->component('Modo')->where('proximo', '/abertura'));

    $veterano = Jogador::create();
    cenaVistaNaEntrada($veterano);
    $this->actingAs($veterano)->get('/modo')->assertInertia(fn ($p) => $p->where('proximo', '/fase/1'));
});

it('quem ainda não entrou também vê o modo antes da abertura', function () {
    $this->get('/modo')->assertOk()->assertInertia(fn ($p) => $p->component('Modo')->where('proximo', '/abertura'));
});

it('o Passeio vem depois da escolha do modo e não passa pela abertura de 1985', function () {
    // "Nunca" na tela do modo leva a /passeio (Modo.test.tsx); dali o servidor segue a trilha, nunca a abertura.
    $this->post('/visitante');

    $this->get('/passeio')->assertRedirect('/passeio/asm-1');
    $this->get('/passeio/asm-1')->assertOk()->assertInertia(fn ($p) => $p->component('Passeio'));
});

function cenaVistaNaEntrada(Jogador $jogador): void
{
    ProgressoDoRoteiro::create([
        'jogador_id' => $jogador->id, 'roteiro' => 'abertura', 'no' => 'fim', 'escolhas' => [], 'concluido_em' => now(),
    ]);
}
