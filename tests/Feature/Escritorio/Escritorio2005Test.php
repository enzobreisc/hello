<?php

use App\Escritorio\CarregadorDeEscritorio;
use App\Escritorio\Catalogo;
use App\Escritorio\Conquistas;

/**
 * O escritório de 2005 (fundos do galpão, fase 4, SQL): o que é específico dele além do contrato comum
 * (ContratoDosEscritoriosTest), conferido contra a ficha docs/v2/escritorios/2005.md e o config.
 */
function escritorio2005(): array
{
    return json_decode((string) file_get_contents(base_path('docs/escritorios/2005.json')), true);
}

it('2005 está no contrato e é a fase 4', function () {
    $d = escritorio2005();

    expect(CarregadorDeEscritorio::validar($d, 2005))->toBe([])
        ->and($d['fase'])->toBe(4)
        ->and(Catalogo::anoDaFase(4))->toBe(2005);
});

it('os pontos de 2005 batem com a ficha, com três desvios declarados', function () {
    $d = escritorio2005();
    $real = [];
    foreach ($d['objetos'] as $o) {
        $real[$o['numero']] = $o['tipo'];
    }
    ksort($real);

    $ficha = (string) file_get_contents(base_path('docs/v2/escritorios/2005.md'));
    preg_match_all('/^\| (\d+) \| .+? \| `(\w+)`/m', $ficha, $linhas, PREG_SET_ORDER);
    $doPlano = [];
    foreach ($linhas as [, $n, $tipo]) {
        $doPlano[(int) $n] = $tipo;
    }
    expect($doPlano)->toHaveCount(16);

    // Desvios: a porta (10) tem o tipo próprio `porta`; o celular (4), a etiqueta do kit (7) e o Anselmo (13) não são
    // objetos tocáveis: o contrato não aceita canal sem mensagem (não há canal `celular` em docs/mensagens), a etiqueta
    // é estado da cena (0 un. depois de sql-4) e o Anselmo só existe dentro do mensageiro.
    $semObjeto = [4, 7, 13];
    $esperado = $doPlano;
    foreach ($semObjeto as $n) {
        unset($esperado[$n]);
    }
    $esperado[10] = 'porta';
    ksort($esperado);

    expect(array_keys(array_diff_key($doPlano, $real)))->toBe($semObjeto)
        ->and($real)->toBe($esperado);
});

it('os ids do JSON de 2005 são exatamente os do config (menos a lembrança, que é derivada)', function () {
    $d = escritorio2005();
    $doJson = [];
    foreach ($d['objetos'] as $o) {
        if ($o['tipo'] !== 'lembranca') {
            $doJson[] = preg_replace('/^obj-/', '', $o['id']);
        }
    }
    $doConfig = config('hello.escritorio_objetos')[4];

    expect($doJson)->toEqualCanonicalizing($doConfig)
        ->and(array_unique($doConfig))->toBe($doConfig);
});

it('os ids de todo escritório entregue batem com o config da fase', function () {
    foreach (glob(base_path('docs/escritorios/*.json')) ?: [] as $arquivo) {
        $d = json_decode((string) file_get_contents($arquivo), true);
        $ids = collect($d['objetos'])->reject(fn ($o) => in_array($o['tipo'], ['lembranca', 'pordentro'], true))->map(fn ($o) => preg_replace('/^obj-/', '', $o['id']))->values()->all();

        expect($ids)->toEqualCanonicalizing(config('hello.escritorio_objetos')[$d['fase']], "{$d['ano']}: ids do JSON e do config divergem");
    }
});

it('as conquistas de 2005 apontam para objetos que existem na cena', function () {
    $ids = config('hello.escritorio_objetos')[4];
    foreach (Conquistas::REGRAS as $codigo => $regra) {
        if ($regra['fase'] !== 4) {
            continue;
        }
        foreach (array_keys($regra['marcos'] ?? []) as $objeto) {
            expect(in_array($objeto, $ids, true))->toBeTrue("a conquista {$codigo} marca {$objeto}, que não está no escritório de 2005");
        }
    }
});

it('o armário e as caixas são segredos, e o armário é o objeto do segredo', function () {
    $d = escritorio2005();
    $tipos = collect($d['objetos'])->pluck('tipo', 'id');

    expect($tipos['obj-armario'])->toBe('segredo')
        ->and($tipos['obj-panelas'])->toBe('segredo')
        ->and($d['segredo']['objeto'])->toBe('obj-armario')
        ->and(implode(' ', $d['segredo']['falas']))->toContain('cabo de rede')->toContain('Mil panelas');
});

it('a porta de 2005 é a viagem padrão: fecha em sql-5-fim e fala de 2015', function () {
    $d = escritorio2005();

    expect($d['porta']['fechamento'])->toBe('sql-5-fim')
        ->and($d['porta']['aberta'])->toContain('2015')
        ->and($d['lembranca']['objeto'])->toBe('obj-boleto')
        ->and($d['lembranca']['frente'])->toBe('pago uma só vez');
});

it('os textos de cena de 2005 não dão pista nem trazem SQL', function () {
    $d = escritorio2005();
    $textos = json_encode([$d['npcs'], $d['segredo'], $d['lembranca'], $d['porta']], JSON_UNESCAPED_UNICODE);

    // Palavras de SQL e de modelagem nunca aparecem na fala de um NPC: a dica de verdade é o botão de pistas.
    expect($textos)->not->toMatch('/\b(SELECT|INSERT|UPDATE|DELETE|CREATE|DROP|INDEX|JOIN|WHERE|FROM|GROUP|ORDER|UNIQUE|PRIMARY|FOREIGN|TRANSACTION|BEGIN|COMMIT|LOCK|EXPLAIN)\b/i')
        ->and($textos)->not->toMatch('/[ií]ndice|transa[cç][aã]o|chave estrangeira/iu');
});

it('Marlene e Gustavo são os únicos NPCs, e só o Gustavo abre conversa pelo mensageiro', function () {
    $d = escritorio2005();
    $npcs = collect($d['npcs'])->keyBy('id');

    expect($npcs->keys()->all())->toBe(['marlene', 'gustavo'])
        ->and($npcs['gustavo']['remetente'])->toBe('gustavo')
        ->and($npcs['marlene']['remetente'] ?? null)->toBeNull();
});

it('com o flag ligado a fase 4 recebe o escritório de 2005 e a mesa continua a de hoje', function () {
    config(['hello.escritorio' => true]);
    entrarComTudoFechado();

    $this->get('/fase/4')->assertOk()->assertInertia(fn ($page) => $page
        ->component('Fase')
        ->where('fase.numero', 4)
        ->where('proxima', '/viagem/4')
        ->where('escritorio.ano', 2005)
        ->where('escritorio.fase', 4)
        ->has('escritorio.waypoints', 7)
        ->has('escritorio.objetos', 13)
        ->has('escritorio.npcs', 2)
        ->where('escritorio.porta.fechamento', 'sql-5-fim')
        ->missing('escritorio.solucao'));
});

it('com o flag desligado a fase 4 é a da versão 1', function () {
    config(['hello.escritorio' => false]);
    entrarComTudoFechado();

    $this->get('/fase/4')->assertOk()->assertInertia(fn ($page) => $page->component('Fase')->where('escritorio', null));
});
