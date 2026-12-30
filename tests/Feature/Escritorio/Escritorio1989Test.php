<?php

use App\Escritorio\CarregadorDeEscritorio;

/**
 * O escritório de 1989 (E3), conferido contra a ficha (docs/v2/escritorios/1989.md), as mensagens reais da fase 2
 * (docs/mensagens/c-*.json) e a lista de objetos da config. O contrato geral (ContratoDosEscritoriosTest) já varre o arquivo.
 */
function escritorio1989(): array
{
    return json_decode((string) file_get_contents(base_path('docs/escritorios/1989.json')), true);
}

it('1989 tem os 16 pontos da ficha, na ordem e com os mesmos tipos', function () {
    $esperado = [1 => 'editor', 2 => 'canal', 3 => 'canal', 4 => 'canal', 5 => 'canal', 6 => 'canal', 7 => 'canal', 8 => 'guia', 9 => 'segredo', 10 => 'calendario', 11 => 'porta', 12 => 'npc', 13 => 'npc', 14 => 'lembranca', 15 => 'segredo', 16 => 'passeio'];
    $real = [];
    foreach (escritorio1989()['objetos'] as $o) {
        $real[$o['numero']] = $o['tipo'];
    }
    ksort($real);
    expect($real)->toBe($esperado);

    $ficha = (string) file_get_contents(base_path('docs/v2/escritorios/1989.md'));
    preg_match_all('/^\| (\d+) \| .+? \| `(\w+)`/m', $ficha, $linhas, PREG_SET_ORDER);
    $daFicha = [];
    foreach ($linhas as [, $n, $tipo]) {
        $daFicha[(int) $n] = $tipo;
    }
    // Desvios conhecidos (docs/v2/motor.md): a ficha chama a porta de `calendario (saída)`, e o motor não tem objeto
    // que seja canal e saída ao mesmo tempo, então a impressora de listagem é só `canal`.
    $daFicha[11] = 'porta';
    expect($daFicha)->toBe($esperado);
});

it('os ids do arquivo são os da config (menos a lembrança), exatamente', function () {
    $d = escritorio1989();
    $doArquivo = [];
    foreach ($d['objetos'] as $o) {
        if ($o['tipo'] !== 'lembranca') {
            $doArquivo[] = preg_replace('/^obj-/', '', $o['id']);
        }
    }
    $daConfig = config('hello.escritorio_objetos')[2];

    expect($doArquivo)->toEqualCanonicalizing($daConfig)->and($doArquivo)->toHaveCount(count(array_unique($doArquivo)));
});

it('cada canal da ficha está no objeto certo', function () {
    $porPar = [];
    foreach (escritorio1989()['objetos'] as $o) {
        foreach ($o['de'] ?? [] as $de) {
            $porPar["{$o['canal']}/{$de}"] = $o['id'];
        }
    }

    expect($porPar)->toBe([
        'fax/orestes' => 'obj-fax',
        'memorando/orestes' => 'obj-bandeja',
        'bbs/vania' => 'obj-bbs',
        'bbs/beto' => 'obj-bbs',
        'bilhete/vania' => 'obj-mural',
        'listagem/vania' => 'obj-impressora',
        'telefone/nair' => 'obj-telefone',
    ]);
});

it('a demanda de cada tarefa chega no objeto que a ficha manda', function () {
    $d = escritorio1989();
    $esperado = ['c-1' => 'obj-bandeja', 'c-2' => 'obj-bandeja', 'c-3' => 'obj-fax', 'c-4' => 'obj-fax', 'c-5' => 'obj-fax'];

    foreach ($esperado as $tarefa => $objeto) {
        $m = json_decode((string) file_get_contents(base_path("docs/mensagens/{$tarefa}.json")), true);
        $demanda = collect($m)->firstWhere('id', "{$tarefa}-demanda");
        $achado = collect($d['objetos'])->first(fn ($o) => $o['tipo'] === 'canal' && $o['canal'] === $demanda['canal'] && in_array($demanda['de']['id'], $o['de'], true));

        expect($achado['id'] ?? null)->toBe($objeto, "{$tarefa}: a demanda chega em {$demanda['canal']}");
    }
});

it('a estante abre o guia de C, o fechamento é o bilhete da Vânia e a porta leva à viagem 2', function () {
    $d = escritorio1989();
    $estante = collect($d['objetos'])->firstWhere('id', 'obj-estante');

    expect($estante['guia'])->toBe('c')
        ->and($d['porta']['fechamento'])->toBe('c-5-fim')
        ->and($d['porta']['objeto'])->toBe('obj-porta')
        ->and($d['lembranca']['objeto'])->toBe('obj-disquete')
        ->and($d['segredo']['objeto'])->toBe('obj-radio');
});

it('os dois segredos e a lembrança são objetos reais, e o Passeio fica no PC', function () {
    $objetos = collect(escritorio1989()['objetos'])->keyBy('id');

    expect($objetos['obj-radio']['tipo'])->toBe('segredo')
        ->and($objetos['obj-cartao']['tipo'])->toBe('segredo')
        ->and($objetos['obj-passeio']['para'])->toBe('w-pc')
        ->and($objetos['obj-passeio']['area']['x'])->toBeGreaterThanOrEqual($objetos['obj-pc']['area']['x']);
});

it('os 9 atalhos de teclado são dos 9 primeiros objetos, sem repetir', function () {
    $atalhos = collect(escritorio1989()['objetos'])->filter(fn ($o) => isset($o['atalho']))->mapWithKeys(fn ($o) => [$o['atalho'] => $o['numero']])->all();

    expect($atalhos)->toBe([1 => 1, 2 => 2, 3 => 3, 4 => 4, 5 => 5, 6 => 6, 7 => 7, 8 => 8, 9 => 9]);
});

it('os textos de cena de 1989 não trazem dica de solução nem código C', function () {
    $d = escritorio1989();
    $textos = json_encode([$d['npcs'], $d['segredo'], $d['lembranca'], $d['porta']], JSON_UNESCAPED_UNICODE);

    expect($textos)->not->toMatch('/\b(malloc|free|realloc|calloc|NULL|sizeof|printf|scanf|struct|strcpy|int|char|void|return)\b|->|\*\w/');
});

it('nenhum texto do arquivo usa marca real', function () {
    $texto = mb_strtolower((string) file_get_contents(base_path('docs/escritorios/1989.json')));

    // "Pascal" fica de fora de propósito: é a linguagem que o Beto jura de pé junto (bordão canônico), não uma marca.
    foreach (['k&r', 'kernighan', 'turbo', 'borland', 'microsoft', 'ibm', 'ms-dos', 'fidonet', 'compuserve'] as $marca) {
        expect($texto)->not->toContain($marca);
    }
});

it('o contrato recusa pista num NPC de 1989', function (string $campo) {
    $d = escritorio1989();
    $d['npcs'][0][$campo] = 'x';

    expect(implode(' | ', CarregadorDeEscritorio::validar($d, 1989)))->toContain('npc vania tem campo fora do contrato');
})->with(['pista', 'dica', 'solucao', 'codigo', 'testes']);

it('com o flag ligado a fase 2 recebe o escritório de 1989 e a v1 segue igual com o flag desligado', function () {
    // Os testes de servidor nascem na v1 (fases 1, 4 e 6): quem testa a v2 liga a fase 2 no próprio teste.
    config(['hello.escritorio' => true, 'hello.fases_ativas' => [1, 2, 3, 4, 5, 6]]);
    entrarComTudoFechado();

    $this->get('/fase/2')->assertOk()->assertInertia(fn ($page) => $page
        ->component('Fase')
        ->where('fase.numero', 2)
        ->where('escritorio.ano', 1989)
        ->where('escritorio.fase', 2)
        ->has('escritorio.waypoints', 9)
        ->has('escritorio.objetos', 16)
        ->has('escritorio.npcs', 2)
        ->where('escritorio.porta.fechamento', 'c-5-fim')
        ->where('escritorio.dev.inicio', 'w-pc'));

    config(['hello.escritorio' => false]);
    $this->get('/fase/2')->assertOk()->assertInertia(fn ($page) => $page->where('escritorio', null));
});
