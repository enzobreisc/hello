<?php

use App\BancoDescartavel\PlanoDeConsulta;

it('interpreta o EXPLAIN em JSON: Seq Scan e Sort', function () {
    $p = PlanoDeConsulta::deJson(json_encode([['Plan' => [
        'Node Type' => 'Limit', 'Shared Hit Blocks' => 5, 'Shared Read Blocks' => 2,
        'Plans' => [['Node Type' => 'Sort', 'Plans' => [['Node Type' => 'Seq Scan', 'Relation Name' => 'pedidos']]]],
    ]]]));

    expect($p->temSeqScan())->toBeTrue()
        ->and($p->temSeqScan('pedidos'))->toBeTrue()
        ->and($p->temSeqScan('clientes'))->toBeFalse()
        ->and($p->temSort())->toBeTrue()
        ->and($p->usaIndice())->toBeFalse()
        ->and($p->paginasLidas())->toBe(7);
});

it('interpreta o EXPLAIN em JSON: índice, sem Sort', function () {
    $p = PlanoDeConsulta::deJson(json_encode([['Plan' => [
        'Node Type' => 'Limit',
        'Plans' => [['Node Type' => 'Index Scan', 'Index Name' => 'idx_pedidos_abertos', 'Relation Name' => 'pedidos']],
    ]]]));

    expect($p->temSeqScan())->toBeFalse()
        ->and($p->temSort())->toBeFalse()
        ->and($p->usaIndice())->toBeTrue()
        ->and($p->indices())->toBe(['idx_pedidos_abertos']);
});

it('interpreta o texto do plano que o jogador vê', function () {
    $antes = PlanoDeConsulta::deTexto([
        'Limit  (cost=1005.28..1005.33 rows=20 width=12)',
        '  ->  Sort  (cost=1005.28..1007.78 rows=1000 width=12)',
        '        Sort Key: criado_em',
        '        ->  Seq Scan on pedidos  (cost=0.00..995.00 rows=1000 width=12)',
        "              Filter: ((situacao)::text = 'aberto'::text)",
    ]);
    $depois = PlanoDeConsulta::deTexto([
        'Limit  (cost=0.28..27.03 rows=20 width=12)',
        '  ->  Index Scan using idx_pedidos_abertos on pedidos  (cost=0.28..1321.77 rows=988 width=12)',
    ]);

    expect($antes->temSeqScan('pedidos'))->toBeTrue()->and($antes->temSort())->toBeTrue()->and($antes->usaIndice())->toBeFalse()
        ->and($depois->temSeqScan())->toBeFalse()->and($depois->temSort())->toBeFalse()
        ->and($depois->indices())->toBe(['idx_pedidos_abertos']);
});

it('recusa JSON que não é plano', function () {
    expect(fn () => PlanoDeConsulta::deJson('[]'))->toThrow(InvalidArgumentException::class);
});
