<?php

use App\Contas\Jogador;

it('cria um visitante e entra no jogo', function () {
    $this->assertGuest();

    $this->post('/visitante')->assertRedirect('/introducao');

    $this->assertAuthenticated();
    expect(Jogador::count())->toBe(1);

    $jogador = Jogador::first();
    expect($jogador->ehVisitante())->toBeTrue()
        ->and($jogador->email)->toBeNull()
        ->and($jogador->password)->toBeNull();
});

it('reaproveita o visitante que já está logado', function () {
    $this->post('/visitante');
    $this->post('/visitante');

    expect(Jogador::count())->toBe(1);
});

it('compartilha o jogador com as páginas', function () {
    $this->post('/visitante');

    $this->get('/')->assertInertia(fn ($page) => $page
        ->component('Inicio')
        ->where('jogador.visitante', true));
});

it('o visitante vira conta no mesmo registro', function () {
    $this->post('/visitante');
    $jogador = Jogador::first();

    $jogador->virarConta('Ana', 'ana@exemplo.com.br', 'segredo-forte');

    $jogador->refresh();
    expect(Jogador::count())->toBe(1)
        ->and($jogador->ehVisitante())->toBeFalse()
        ->and($jogador->email)->toBe('ana@exemplo.com.br')
        ->and($jogador->password)->not->toBe('segredo-forte');
});

it('sai do jogo', function () {
    $this->post('/visitante');

    $this->post('/sair', ['apagar' => true])->assertRedirect('/');

    $this->assertGuest();
});

it('criar o visitante de dentro de uma fase volta para a mesma fase, sem passar pela abertura', function () {
    $this->post('/visitante', ['volta' => '/fase/3'])->assertRedirect('/fase/3');

    $this->assertAuthenticated();
    expect(Jogador::count())->toBe(1);
});

it('quem escolhe o Passeio na tela de modo vira visitante e volta ao Passeio', function () {
    $this->post('/visitante', ['volta' => '/passeio'])->assertRedirect('/passeio');

    $this->assertAuthenticated();
});

it('só volta para uma fase do próprio jogo: endereço de fora ou estranho cai na introdução', function (string $volta) {
    $this->post('/visitante', ['volta' => $volta])->assertRedirect('/introducao');
})->with(['https://exemplo.com/fase/1', '//exemplo.com', '/fase/1/../../admin', '/fase/0', '/ranking', '/fase/123', 'fase/1', '/passeio/asm-1', '/passeio/../admin', '/passeio?x=1']);
