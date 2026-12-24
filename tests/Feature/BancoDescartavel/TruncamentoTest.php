<?php

/*
 * Valor gigante numa célula: o corte acontece no servidor (left() sobre o texto do valor), então a
 * requisição nunca carrega o texto inteiro. Linha do docs/sql.md: "Valor gigante numa linha".
 */

use App\BancoDescartavel\ExecutorSql;
use App\BancoDescartavel\Limites;

beforeEach(fn () => exigirBancoDescartavel());
afterEach(fn () => apagarEsquemasDeTeste());

it('valor gigante numa célula sai cortado em 1000 caracteres (mais o …), sem trazer o texto inteiro', function () {
    $e = novoEsquema();
    $inicio = microtime(true);

    $r = (new ExecutorSql($e))->executar("SELECT repeat('x', 500000000) AS grande, 'ok' AS pequena");

    expect($r->ok())->toBeTrue()
        ->and($r->comandos[0]->linhas[0][0])->toBe(str_repeat('x', ExecutorSql::TAMANHO_CELULA).'…')
        ->and($r->comandos[0]->linhas[0][1])->toBe('ok')
        ->and(microtime(true) - $inicio)->toBeLessThan(5.0);
});

it('valor que cabe no limite sai inteiro, sem reticências', function () {
    $e = novoEsquema();

    $r = (new ExecutorSql($e))->executar("SELECT repeat('y', 1000) AS exato");

    expect($r->comandos[0]->linhas[0][0])->toBe(str_repeat('y', 1000));
});

it('cada tipo de coluna sai como texto: booleano vira t/f, nulo continua nulo, colunas com o mesmo nome continuam separadas', function () {
    $e = novoEsquema();

    $r = (new ExecutorSql($e))->executar('SELECT true AS a, NULL::bool AS b, 42 AS a, NULL::text AS c');

    expect($r->comandos[0]->colunas)->toBe(['a', 'b', 'a', 'c'])
        ->and($r->comandos[0]->linhas)->toBe([['t', null, '42', null]]);
});

it('o cursor cortado respeita o limite de linhas do comando', function () {
    $e = novoEsquema(new Limites(linhasMaximas: 3));

    $r = (new ExecutorSql($e))->executar("SELECT repeat('z', 5000) FROM generate_series(1, 10)");

    expect($r->comandos[0]->linhas)->toHaveCount(3)
        ->and($r->comandos[0]->truncado)->toBeTrue()
        ->and($r->comandos[0]->linhas[0][0])->toBe(str_repeat('z', 1000).'…');
});

it('compra que lê um valor gigante: o processo das compras corta no servidor e a resposta continua pequena', function () {
    $this->post('/visitante');
    $codigo = "-- compra(:pedido, :produto, :qtd)\nSELECT repeat('9', 5000000) AS estoque";

    $resposta = $this->postJson('/tarefas/sql-4/tentativas', ['codigo' => $codigo, 'chave' => 'sql-4-gigante'])->assertCreated();

    expect(strlen((string) $resposta->getContent()))->toBeLessThan(200_000)
        ->and(mb_strlen((string) $resposta->json('exemplo.res.lin.0.cs.1.t')))->toBeLessThanOrEqual(1001);
});
