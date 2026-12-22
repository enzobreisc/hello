<?php

use App\BancoDescartavel\DivisorDeComandos as D;
use App\BancoDescartavel\ErroDoBanco;

it('divide pelos pontos e vírgulas de fora de texto', function () {
    expect(D::dividir("SELECT 1; SELECT 2;\n\n; SELECT 3"))->toBe(['SELECT 1', 'SELECT 2', 'SELECT 3']);
});

it('não divide dentro de aspas, identificadores, dólar e comentários', function () {
    $sql = <<<'SQL'
    SELECT 'a;b', E'it\'s; ok', "x;y" FROM t; -- ponto; e vírgula
    /* um /* aninhado; */ ainda comentário; */ SELECT $$ x; y $$, $f$ a; $$ b $f$;
    CREATE FUNCTION f() RETURNS int LANGUAGE plpgsql AS $body$ BEGIN RETURN 1; END; $body$
    SQL;
    $c = D::dividir($sql);
    expect($c)->toHaveCount(3)
        ->and($c[0])->toBe(<<<'SQL'
        SELECT 'a;b', E'it\'s; ok', "x;y" FROM t
        SQL)
        ->and($c[1])->toContain('$$ x; y $$')->toContain('$f$ a; $$ b $f$')->not->toContain('aninhado')
        ->and($c[2])->toContain('END; $body$');
});

it('aspas dobradas não fecham o texto e $1 não é marca de dólar', function () {
    expect(D::dividir("SELECT 'it''s; ok'; SELECT \$1, a\$b\$ FROM t"))->toBe(["SELECT 'it''s; ok'", 'SELECT $1, a$b$ FROM t']);
});

it('troca :parametro por inteiro, menos em texto, comentário e cast', function () {
    $c = D::dividir("SELECT ':produto', x::int, :produto FROM t WHERE a = :pedido AND b = :desconhecido -- :pedido", ['produto' => 7, 'pedido' => 901]);
    expect($c)->toBe(["SELECT ':produto', x::int, 7 FROM t WHERE a = 901 AND b = :desconhecido"]);
});

it('primeira palavra e consulta', function () {
    expect(D::primeiraPalavra('  (select 1)'))->toBe('SELECT')
        ->and(D::ehConsulta('with a as (select 1) select * from a'))->toBeTrue()
        ->and(D::ehConsulta('EXPLAIN select 1'))->toBeFalse()
        ->and(D::primeiraPalavra(''))->toBe('');
});

it('tira BEGIN e COMMIT, guarda o isolamento e recusa o resto', function () {
    [$c, $o] = D::semControleDeTransacao(['BEGIN', 'SELECT 1', 'COMMIT']);
    expect($c)->toBe(['SELECT 1'])->and($o)->toBe('');

    [$c, $o] = D::semControleDeTransacao(['START TRANSACTION ISOLATION LEVEL SERIALIZABLE', 'SELECT 1', 'END']);
    expect($c)->toBe(['SELECT 1'])->and($o)->toBe('ISOLATION LEVEL SERIALIZABLE');

    foreach (['ROLLBACK', 'SAVEPOINT a', 'ABORT', 'RELEASE a', 'PREPARE TRANSACTION \'x\'', 'BEGIN; x', 'BEGIN READ ONLY; DROP', 'COMMIT PREPARED \'x\''] as $ruim) {
        expect(fn () => D::semControleDeTransacao([$ruim]))->toThrow(ErroDoBanco::class);
    }
});

it('separa o código em blocos pelas marcas', function () {
    $b = D::blocos("-- preparar (roda uma vez)\nCREATE TABLE a(i int);\n\n-- compra(:pedido)\nSELECT 1;\n-- Relatório: mês\nSELECT 2;\n-- consulta quente: x\nEXPLAIN SELECT 3;\n-- pagar(:p)\nUPDATE x SET y = 1;");
    expect(array_keys($b))->toBe(['preparar', 'compra', 'relatorio', 'consulta', 'pagar'])
        ->and(trim($b['preparar']))->toBe('CREATE TABLE a(i int);')
        ->and(trim($b['relatorio']))->toBe('SELECT 2;')
        ->and(D::blocos('SELECT 1'))->toBe(['' => 'SELECT 1']);
});

it('cifrão dentro de identificador (x$$$) não abre texto entre cifrões', function () {
    expect(D::dividir('SELECT 1 AS x$$$; COMMIT; SELECT 1 AS y$$'))->toBe(['SELECT 1 AS x$$$', 'COMMIT', 'SELECT 1 AS y$$'])
        ->and(D::dividir('SELECT $$a;b$$ AS x$y; SELECT 2'))->toBe(['SELECT $$a;b$$ AS x$y', 'SELECT 2']);
});
