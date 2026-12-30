<?php

use Illuminate\Support\Facades\Route;

it('abre as páginas do jogo', function (string $url, string $componente) {
    entrarComTudoFechado();
    $this->get($url)->assertOk()->assertInertia(fn ($page) => $page->component($componente));
})->with([
    ['/', 'Inicio'],
    ['/abertura', 'Abertura'],
    ['/fase/1', 'Fase'],
    ['/fase/4', 'Fase'],
    ['/fase/6', 'Fase'],
    ['/viagem/1', 'Viagem'],
    ['/viagem/4', 'Viagem'],
    ['/final', 'Final'],
]);

it('devolve 404 para fase e viagem que não existem', function (string $url) {
    $this->get($url)->assertNotFound();
})->with(['/fase/0', '/fase/7', '/viagem/0', '/viagem/6', '/fase/abc']);

it('na versão 1 as fases C, PHP e JavaScript não existem', function (string $url) {
    $this->get($url)->assertNotFound();
})->with(['/fase/2', '/fase/3', '/fase/5', '/viagem/2', '/viagem/3', '/viagem/5', '/viagem/6']);

it('manda para a página só o que o jogador pode ver', function () {
    $this->get('/fase/1')->assertInertia(fn ($page) => $page
        ->where('fase.numero', 1)
        ->where('fase.arquivo', 'hello.asm')
        ->has('fase.tarefas', 5)
        ->has('fase.tarefas.0', fn ($t) => $t
            ->hasAll(['id', 'fase', 'versao', 'nome', 'desc', 'historia', 'enunciado', 'code', 'hl', 'dt', 'db', 'de', 'etapas', 'chefe', 'tela'])
            ->has('etapas', 3)
            ->has('etapas.0', fn ($e) => $e->hasAll(['n', 'tipo', 'titulo', 'objetivo', 'testes'])->has('testes', 3)->has('testes.0', fn ($x) => $x->hasAll(['id', 'nome'])))));
});

it('mostra uma tela amigável em português para página que não existe', function (string $url) {
    $this->get($url)->assertNotFound()->assertInertia(fn ($page) => $page->component('Erro')->where('status', 404));
})->with(['/nada', '/fase/2', '/fase/99', '/viagem/9']);

it('não troca a resposta de quem pede JSON', function () {
    $this->getJson('/nada')->assertNotFound()->assertHeader('Content-Type', 'application/json');
});

it('com o debug desligado o erro 500 também vira a tela amigável, sem vazar o erro', function () {
    config(['app.debug' => false]);
    Route::get('/quebra-de-teste', fn () => throw new RuntimeException('segredo-interno'));

    $this->get('/quebra-de-teste')
        ->assertStatus(500)
        ->assertInertia(fn ($page) => $page->component('Erro')->where('status', 500))
        ->assertDontSee('segredo-interno');
});

it('com o escritório desligado (o padrão) a fase é a da versão 1: a prop escritorio é nula e nada mais mudou', function () {
    expect(config('hello.escritorio'))->toBeFalse();
    entrarComTudoFechado();

    $r = $this->get('/fase/1')->assertOk();
    $props = $r->viewData('page')['props'];

    expect($props)->toHaveKey('escritorio')->and($props['escritorio'])->toBeNull();
    // As props da fase de sempre continuam todas lá, com a mesma forma.
    foreach (['fase', 'progresso', 'dificuldade', 'mesa', 'limites', 'proxima'] as $chave) {
        expect($props)->toHaveKey($chave);
    }
    expect($props['proxima'])->toBe('/viagem/1')->and($props['fase']['numero'])->toBe(1);
    expect($r->getContent())->not->toContain('obj-xt')->not->toContain('w-xt');
});

it('o padrão de fábrica do flag do escritório é desligado', function () {
    // Lê o arquivo, não o valor carregado: o .env de quem roda os testes pode ligar o flag.
    expect((string) file_get_contents(base_path('config/hello.php')))->toContain("(bool) env('HELLO_ESCRITORIO', false)");
    expect((string) file_get_contents(base_path('.env.example')))->toContain('HELLO_ESCRITORIO=false');
});
