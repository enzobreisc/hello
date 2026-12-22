<?php

use Illuminate\Support\Facades\DB;

it('responde 204 no /saude, sem corpo e sem cache', function () {
    $resposta = $this->get('/saude');

    $resposta->assertNoContent();
    expect($resposta->headers->get('Cache-Control'))->toContain('no-store');
    expect($resposta->getContent())->toBe('');
});

it('o /saude é leve: sem banco, sem sessão, sem cookie e sem página do Inertia', function () {
    DB::enableQueryLog();

    $resposta = $this->get('/saude', ['X-Inertia' => 'true']);

    $resposta->assertNoContent();
    expect(DB::getQueryLog())->toBeEmpty();
    expect($resposta->headers->getCookies())->toBeEmpty();
    expect($resposta->headers->has('X-Inertia'))->toBeFalse();
    expect((string) $resposta->headers->get('Vary'))->not->toContain('X-Inertia');
});

it('o /saude responde também para quem não entrou', function () {
    $this->assertGuest();
    $this->get('/saude')->assertNoContent();
});
