<?php

require_once __DIR__.'/Ajudas.php';

use App\Contas\Jogador;
use App\Correcao\Tentativa;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;

/**
 * CSRF nas rotas que mudam algo: sem o token o servidor recusa (419) e nada é gravado.
 * A verificação do Laravel é ligada de verdade (ela é pulada em testes).
 */
beforeEach(fn () => segLigarCsrf());

it('recusa sem token (419): tentativa, pista, solução, agente, modo, visitante, perfil e diálogo', function (string $metodo, string $url, array $corpo) {
    segComo(segJogador());

    $this->call($metodo, $url, $corpo)->assertStatus(419);

    expect(Tentativa::count())->toBe(0)->and(Jogador::first()->apelido)->toBe('jogador')->and(Jogador::count())->toBe(1);
})->with([
    ['POST', '/tarefas/asm-1/tentativas', ['codigo' => 'NOP', 'chave' => 'k1']],
    ['POST', '/tarefas/asm-1/pistas', []],
    ['POST', '/tarefas/asm-1/solucao', []],
    ['POST', '/agentes/partida', []],
    ['POST', '/modo', ['modo' => 'facil']],
    ['POST', '/visitante', []],
    ['PUT', '/perfil', ['apelido' => 'invasor', 'fora_do_ranking' => true]],
    ['POST', '/roteiros/abertura/progresso', ['no' => 'inicio', 'escolhas' => []]],
    ['POST', '/senha/esqueci', ['email' => 'alguem@exemplo.com']],
    ['POST', '/senha/nova', ['token' => str_repeat('a', 64), 'password' => 'senha-nova-123', 'password_confirmation' => 'senha-nova-123']],
]);

it('com o token certo no corpo ou no cabeçalho, o mesmo pedido passa', function () {
    segComo(segJogador());
    $this->get('/perfil');
    $token = csrf_token();

    $this->put('/perfil', ['apelido' => 'novo-nome', 'fora_do_ranking' => false, '_token' => $token])->assertRedirect('/perfil');
    $this->withHeader('X-CSRF-TOKEN', $token)->putJson('/perfil', ['apelido' => 'outro-nome', 'fora_do_ranking' => false])->assertRedirect('/perfil');

    expect(Jogador::first()->apelido)->toBe('outro-nome');
});

it('um token errado também é recusado', function () {
    segComo(segJogador());
    $this->get('/perfil');

    $this->withHeader('X-CSRF-TOKEN', 'token-inventado')->putJson('/perfil', ['apelido' => 'invasor', 'fora_do_ranking' => false])->assertStatus(419);
});

it('GET nunca muda nada: nenhuma rota GET grava', function () {
    segComo(segJogador());
    $antes = [Tentativa::count(), Jogador::count(), Jogador::first()->apelido];

    foreach (['/', '/ranking', '/perfil', '/fase/1', '/modo', '/jogador/jogador'] as $url) {
        $this->get($url);
    }

    expect([Tentativa::count(), Jogador::count(), Jogador::first()->apelido])->toBe($antes);
});

it('toda rota que muda estado usa POST, PUT, PATCH ou DELETE (e passa pela verificação de CSRF)', function () {
    foreach (app('router')->getRoutes()->getRoutes() as $rota) {
        if (in_array('GET', $rota->methods(), true) && count(array_diff($rota->methods(), ['GET', 'HEAD'])) === 0) {
            continue;
        }
        $excluidas = (array) ($rota->getAction('excluded_middleware') ?? []);
        expect($excluidas)->not->toContain(PreventRequestForgery::class, 'a rota '.$rota->uri().' foi tirada da verificação de CSRF');
    }
});
