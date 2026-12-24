<?php

require_once __DIR__.'/Ajudas.php';

use App\Jornada\Http\LimitesDeUso;
use Illuminate\Support\Facades\Cache;

/**
 * Limite de pedidos por minuto nas rotas que gastam o servidor ou a cota de IA: tentativa, pista e agente.
 * Os pedidos vão sem corpo (422) de propósito: o limite conta antes de a rota olhar o que veio.
 */
function martelar(string $url, int $vezes, ?string $ip = null): array
{
    $codigos = [];
    for ($i = 0; $i < $vezes; $i++) {
        $codigos[] = test()->withServerVariables($ip ? ['REMOTE_ADDR' => $ip] : [])->postJson($url, [])->getStatusCode();
    }

    return $codigos;
}

it('a tentativa para no 31º pedido do minuto, com 429 e Retry-After', function () {
    [$porJogador] = LimitesDeUso::VALORES['tentativas'];
    segComo(segJogador());

    $codigos = martelar('/tarefas/asm-1/tentativas', $porJogador);
    expect($codigos)->not->toContain(429);

    $r = $this->postJson('/tarefas/asm-1/tentativas', [])->assertStatus(429);
    expect((int) $r->headers->get('Retry-After'))->toBeGreaterThan(0)->and($r->json('message'))->not->toBeEmpty();
});

it('a pista para no 21º pedido do minuto', function () {
    [$porJogador] = LimitesDeUso::VALORES['pistas'];
    segComo(segJogador());

    expect(martelar('/tarefas/asm-1/pistas', $porJogador))->not->toContain(429);
    $this->postJson('/tarefas/asm-1/pistas', [])->assertStatus(429);
});

it('o agente de IA para no 7º pedido do minuto, antes de tocar no provedor', function () {
    [$porJogador] = LimitesDeUso::VALORES['agentes'];
    segComo(segJogador());

    expect(martelar('/agentes/partida', $porJogador))->not->toContain(429);
    $this->postJson('/agentes/partida', [])->assertStatus(429);
});

it('o limite é de cada jogador: o de um não segura o de outro', function () {
    [$porJogador] = LimitesDeUso::VALORES['pistas'];
    segComo(segJogador('ana'));
    martelar('/tarefas/asm-1/pistas', $porJogador + 1);
    $this->postJson('/tarefas/asm-1/pistas', [])->assertStatus(429);

    segComo(segJogador('bia'));
    expect($this->postJson('/tarefas/asm-1/pistas', [])->getStatusCode())->not->toBe(429);
});

it('um IP que usa vários jogadores bate no limite do IP, mesmo com cada jogador abaixo do seu', function () {
    [$porJogador, $porIp] = LimitesDeUso::VALORES['pistas'];
    $jogadores = (int) ceil($porIp / ($porJogador - 2)) + 1;

    $codigos = [];
    for ($n = 1; $n <= $jogadores; $n++) {
        segComo(segJogador('dev'.$n));
        $codigos = [...$codigos, ...martelar('/tarefas/asm-1/pistas', $porJogador - 2, '203.0.113.9')];
    }

    expect($codigos)->toContain(429)->and(count(array_filter($codigos, fn ($c) => $c !== 429)))->toBe($porIp);
});

it('outro IP não é afetado pelo limite de um IP', function () {
    [, $porIp] = LimitesDeUso::VALORES['pistas'];
    for ($n = 1; $n <= 4; $n++) {
        segComo(segJogador('dev'.$n));
        martelar('/tarefas/asm-1/pistas', 18, '203.0.113.9');
    }

    segComo(segJogador('outro'));
    expect(martelar('/tarefas/asm-1/pistas', 3, '198.51.100.7'))->not->toContain(429);
    expect($porIp)->toBeGreaterThan(0);
});

it('criar visitantes em série também tem teto por IP (senão cada visitante novo teria um limite novo)', function () {
    [, $porIp] = LimitesDeUso::VALORES['visitantes'];

    $codigos = [];
    for ($i = 0; $i < $porIp + 3; $i++) {
        $codigos[] = $this->post('/visitante')->getStatusCode();
        auth()->forgetGuards();
        $this->flushSession();
    }

    expect($codigos)->toContain(429)->and(count(array_filter($codigos, fn ($c) => $c !== 429)))->toBeLessThanOrEqual($porIp);
});

it('criar visitante: dois IPs diferentes não dividem o balde (o teto de um não barra o outro)', function () {
    [, $porIp] = LimitesDeUso::VALORES['visitantes'];

    // Antes da correção, todo visitante caía em visitantes:jogador:anonimo (20/min) e o 21º pedido do IP A já dava 429.
    $doA = [];
    for ($i = 0; $i < $porIp; $i++) {
        $doA[] = $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.20'])->post('/visitante')->getStatusCode();
        auth()->forgetGuards();
        $this->flushSession();
    }
    expect($doA)->not->toContain(429);

    // O IP A chega ao teto: o pedido seguinte dele para com 429, e só depois o IP B tenta.
    $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.20'])->post('/visitante')->assertStatus(429);
    auth()->forgetGuards();
    $this->flushSession();

    $doB = [];
    for ($i = 0; $i < 3; $i++) {
        $doB[] = $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.40'])->post('/visitante')->getStatusCode();
        auth()->forgetGuards();
        $this->flushSession();
    }
    expect($doB)->not->toContain(429);
});

it('criar visitante: o mesmo IP para no pedido depois do teto, com 429 e Retry-After', function () {
    [, $porIp] = LimitesDeUso::VALORES['visitantes'];

    for ($i = 0; $i < $porIp; $i++) {
        $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.21'])->post('/visitante');
        auth()->forgetGuards();
        $this->flushSession();
    }

    // JSON de propósito: a tela de erro do Inertia (pedido HTML) não repassa o Retry-After, e aqui o que vale é o limite.
    $r = $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.21'])->postJson('/visitante')->assertStatus(429);
    expect((int) $r->headers->get('Retry-After'))->toBeGreaterThan(0);
});

it('a página de limite é a tela do jogo, em português, e não o texto cru', function () {
    segComo(segJogador());
    martelar('/tarefas/asm-1/pistas', LimitesDeUso::VALORES['pistas'][0]);

    $this->post('/tarefas/asm-1/pistas')->assertStatus(429)->assertInertia(fn ($p) => $p->component('Erro')->where('status', 429));
});

it('os limites do ranking, do perfil e das contas também existem', function () {
    $rotas = collect(app('router')->getRoutes()->getRoutes())->keyBy(fn ($r) => $r->getName());

    foreach (['ranking', 'jogador.perfil', 'perfil', 'perfil.atualizar', 'conta.guardar', 'entrar.enviar', 'entrar.decidir', 'modo.atualizar', 'guias.show', 'solucao.store'] as $nome) {
        $limite = collect($rotas[$nome]->gatherMiddleware())->first(fn ($m) => is_string($m) && str_starts_with($m, 'throttle'));
        expect($limite)->not->toBeNull("a rota {$nome} ficou sem limite de pedidos");
    }
    Cache::flush();
});
