<?php

use App\Jornada\CatalogoDeTarefas;
use App\Jornada\Mensagens\CarregadorDeMensagens;
use App\Jornada\Mensagens\EntregaDeMensagens;
use App\Jornada\RotaDaJornada;

// As pontes da versão 2 (as seis fases): a mesa de cada fase recebe a ponte da viagem que a antecede.
// Usa docs/mensagens de verdade, para travar o conteúdo que o jogador lê, e não a fixture.

beforeEach(function () {
    config([
        'hello.mensagens.pasta' => base_path('docs/mensagens'),
        'hello.fases_ativas' => [1, 2, 3, 4, 5, 6],
    ]);
});

/** A chegada da fase, com a rota e os arquivos de verdade. */
function chegadaDaFase(int $fase, bool $anteriorFeita = true): array
{
    $entrega = new EntregaDeMensagens(
        new CarregadorDeMensagens(base_path('docs/mensagens')),
        RotaDaJornada::daConfig(),
        app(CatalogoDeTarefas::class),
    );

    return $entrega->chegada($fase, [], $anteriorFeita) ?? [];
}

it('cada fase de 2 a 6 recebe a ponte da viagem anterior, em grupos da época de cada lado', function (int $fase, string $ponte, array $eras) {
    $grupos = chegadaDaFase($fase);

    expect(array_column($grupos, 'id'))->each->toBe($ponte)
        ->and(array_column($grupos, 'era'))->toBe($eras)
        ->and(json_encode($grupos))->not->toContain('ponte_asm_sql')
        ->and(json_encode($grupos))->not->toContain('ponte_sql_md');
})->with([
    'viagem 1: 1985 → 1989' => [2, 'ponte_asm_c', [1985, 1989]],
    'viagem 2: 1989 → 2000' => [3, 'ponte_c_php', [1989, 2000]],
    'viagem 3: 2000 → 2005' => [4, 'ponte_php_sql', [2000]],
    'viagem 4: 2005 → 2015' => [5, 'ponte_sql_js', [2005, 2015]],
    'viagem 5: 2015 → 2026' => [6, 'ponte_js_md', [2015, 2026]],
]);

it('a viagem 1 começa pela época de origem e a troca para 1989 é a BBS (canal só de 1989)', function () {
    $grupos = chegadaDaFase(2);

    expect(array_column($grupos[0]['mensagens'], 'canal'))->toBe(['memorando', 'bilhete'])
        ->and(array_column($grupos[1]['mensagens'], 'canal'))->toBe(['bbs', 'listagem']);
});

it('a viagem 2 manda o fax de 1989 e depois o e-mail de 2000', function () {
    $grupos = chegadaDaFase(3);

    expect(array_column($grupos[0]['mensagens'], 'canal'))->toBe(['fax', 'bbs'])
        ->and(array_column($grupos[1]['mensagens'], 'canal'))->toBe(['email', 'mensageiro']);
});

it('a viagem 3 fica toda em 2000: 2005 não tem canal que a separe (e-mail e mensageiro são das duas)', function () {
    $grupos = chegadaDaFase(4);

    expect($grupos)->toHaveCount(1)
        ->and($grupos[0]['era'])->toBe(2000)
        ->and(array_map(fn ($m) => $m['de']['id'], $grupos[0]['mensagens']))->toBe(['tico', 'rubao']);
});

it('a viagem 4 abre em 2015 com um canal que 2005 não tem', function () {
    $grupos = chegadaDaFase(5);

    expect($grupos[1]['era'])->toBe(2015)
        ->and($grupos[1]['mensagens'][0]['canal'])->toBeIn(['chat', 'quadro', 'celular']);
});

it('a viagem 5 só troca para 2026 pelo alerta, porque chat, celular e e-mail são de 2015 também', function () {
    $grupos = chegadaDaFase(6);

    expect($grupos[1]['era'])->toBe(2026)
        ->and($grupos[1]['mensagens'][0]['canal'])->toBe('alerta')
        ->and($grupos[1]['mensagens'][0]['de']['id'])->toBe('alertas');
});

it('quem não fez a fase anterior não recebe a despedida da época de origem', function (int $fase, array $eras) {
    $grupos = chegadaDaFase($fase, anteriorFeita: false);

    expect(array_column($grupos, 'era'))->toBe($eras);
})->with([
    'viagem 1' => [2, [1989]],
    'viagem 2' => [3, [2000]],
    'viagem 4' => [5, [2015]],
    'viagem 5' => [6, [2026]],
]);

it('sem a fase anterior feita, a ponte da viagem 3 não tem o que mostrar: a chegada sai vazia', function () {
    expect(chegadaDaFase(4, anteriorFeita: false))->toBe([]);
});
