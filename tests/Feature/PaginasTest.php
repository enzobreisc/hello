<?php

it('abre as páginas do jogo', function (string $url, string $componente) {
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
