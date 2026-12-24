<?php

use App\Status\Estatistica;

it('mediana: com número ímpar pega o do meio, com número par faz a média das duas do meio', function () {
    expect(Estatistica::mediana([]))->toBeNull()
        ->and(Estatistica::mediana([700]))->toBe(700)
        ->and(Estatistica::mediana([1000, 100, 300, 400, 200]))->toBe(300)
        ->and(Estatistica::mediana([100, 200, 300, 400]))->toBe(250)
        ->and(Estatistica::mediana([101, 200]))->toBe(151);
});

it('p95 pelo posto mais próximo: com 5 valores é o maior, com 20 é o 19º', function () {
    expect(Estatistica::percentil([], 95))->toBeNull()
        ->and(Estatistica::percentil([1000, 100, 300, 400, 200], 95))->toBe(1000)
        ->and(Estatistica::percentil(range(1, 20), 95))->toBe(19)
        ->and(Estatistica::percentil(range(1, 100), 95))->toBe(95)
        ->and(Estatistica::percentil([42], 95))->toBe(42);
});
