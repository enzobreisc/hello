<?php

use App\Correcao\PistaPorEtapa;

const MEDIA = 'Etapa 1: zere AX. Etapa 2: JCXZ evita 65.536 voltas. Etapa 3: a flag CF avisa o estouro.';

it('manda só o trecho da etapa atual e das anteriores', function (int $etapa, string $esperado, array $naoDeve) {
    [$texto, $retida] = PistaPorEtapa::recortar(MEDIA, 2, $etapa, 3, false);

    expect($texto)->toBe($esperado)->and($retida)->toBeFalse();
    foreach ($naoDeve as $trecho) {
        expect($texto)->not->toContain($trecho);
    }
})->with([
    'etapa 1' => [1, 'Etapa 1: zere AX.', ['JCXZ', 'CF avisa']],
    'etapa 2' => [2, 'Etapa 1: zere AX. Etapa 2: JCXZ evita 65.536 voltas.', ['CF avisa']],
    'etapa 3' => [3, 'Etapa 1: zere AX. Etapa 2: JCXZ evita 65.536 voltas. Etapa 3: a flag CF avisa o estouro.', []],
]);

it('o que vem antes da primeira marca vale para todas as etapas', function () {
    [$texto] = PistaPorEtapa::recortar('Pense no laço. Etapa 1: zere AX. Etapa 2: use JCXZ.', 2, 1, 3, false);

    expect($texto)->toBe('Pense no laço. Etapa 1: zere AX.');
});

it('a pista sem marcas que entrega a tarefa inteira fica retida até a última etapa', function () {
    $quase = 'XOR AX, AX; JCXZ FIM; ADD AX, [SI]; JC TRAVA';

    [$cedo, $retida] = PistaPorEtapa::recortar($quase, 3, 1, 3, false);
    expect($retida)->toBeTrue()->and($cedo)->not->toContain('XOR')->not->toContain('JCXZ')->toContain('3 etapas');

    expect(PistaPorEtapa::recortar($quase, 3, 3, 3, false))->toBe([$quase, false])
        ->and(PistaPorEtapa::recortar($quase, 3, 1, 3, true))->toBe([$quase, false]); // tarefa concluída: nada a esconder
});

it('pistas genéricas (sutil) e de tarefa de uma etapa só passam inteiras', function () {
    expect(PistaPorEtapa::recortar('Veja o que AX guarda.', 1, 1, 3, false))->toBe(['Veja o que AX guarda.', false])
        ->and(PistaPorEtapa::recortar('Resposta direta.', 3, 1, 1, false))->toBe(['Resposta direta.', false]);
});

it('recortarLiberadas mantém nivel, rotulo e custo e troca só o texto', function () {
    $saida = PistaPorEtapa::recortarLiberadas([['nivel' => 2, 'rotulo' => 'Dica média', 'custo' => 0, 'texto' => MEDIA]], 1, 3, false);

    expect($saida)->toBe([['nivel' => 2, 'rotulo' => 'Dica média', 'custo' => 0, 'texto' => 'Etapa 1: zere AX.', 'retida' => false]]);
});
