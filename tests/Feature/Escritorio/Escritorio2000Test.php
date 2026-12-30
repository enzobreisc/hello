<?php

use App\Escritorio\CarregadorDeEscritorio;
use App\Escritorio\Catalogo;
use App\Escritorio\Conquistas;
use App\Escritorio\Lembrancas;

/**
 * O escritório de 2000 (docs/escritorios/2000.json, E4 da v2): os 15 pontos da ficha (docs/v2/escritorios/2000.md),
 * os ids que o POST de marcos aceita (config) e a ligação com as mensagens reais de docs/mensagens/php-*.json.
 */
function escritorio2000(): array
{
    return json_decode((string) file_get_contents(base_path('docs/escritorios/2000.json')), true);
}

function mensagensDePhp(): array
{
    $todas = [];
    foreach (glob(base_path('docs/mensagens/php-*.json')) ?: [] as $arquivo) {
        foreach (json_decode((string) file_get_contents($arquivo), true) as $m) {
            $todas[] = $m;
        }
    }

    return $todas;
}

it('2000 tem os 15 pontos da ficha, na ordem, e só desvia dela em dois tipos', function () {
    $real = [];
    foreach (escritorio2000()['objetos'] as $o) {
        $real[$o['numero']] = $o['tipo'];
    }
    ksort($real);
    expect($real)->toBe([1 => 'editor', 2 => 'canal', 3 => 'canal', 4 => 'canal', 5 => 'segredo', 6 => 'segredo', 7 => 'guia', 8 => 'calendario', 9 => 'porta', 10 => 'npc', 11 => 'npc', 12 => 'npc', 13 => 'lembranca', 14 => 'segredo', 15 => 'passeio']);

    $ficha = (string) file_get_contents(base_path('docs/v2/escritorios/2000.md'));
    preg_match_all('/^\| (\d+) \| .+? \| `(\w+)`/m', $ficha, $linhas, PREG_SET_ORDER);
    $daFicha = [];
    foreach ($linhas as [, $n, $tipo]) {
        $daFicha[(int) $n] = $tipo;
    }
    // Desvios: a porta tem tipo próprio (como em 1985) e o fax não tem mensagem de canal "fax" em docs/mensagens
    // (a demanda de php-4 é um e-mail), então ele é cenário, com a fala da casa.
    $esperado = $real;
    $esperado[9] = 'calendario';
    $esperado[5] = 'canal';
    expect($daFicha)->toBe($esperado);
});

it('os ids do JSON e os do config são exatamente os mesmos (a lembrança fica fora dos marcos)', function () {
    $doJson = [];
    foreach (escritorio2000()['objetos'] as $o) {
        if ($o['tipo'] !== 'lembranca') {
            $doJson[] = preg_replace('/^obj-/', '', $o['id']);
        }
    }
    $doConfig = config('hello.escritorio_objetos')[3];

    expect(collect($doJson)->sort()->values()->all())->toBe(collect($doConfig)->sort()->values()->all());
    foreach ($doConfig as $id) {
        expect(Catalogo::contem(3, $id))->toBeTrue($id);
    }
});

it('as conquistas e a lembrança da fase 3 apontam para objetos que existem no escritório', function () {
    $ids = array_map(fn ($o) => preg_replace('/^obj-/', '', $o['id']), escritorio2000()['objetos']);

    foreach (Conquistas::REGRAS as $regra) {
        if ($regra['fase'] === 3) {
            foreach (array_keys($regra['marcos'] ?? []) as $objeto) {
                expect($ids)->toContain($objeto);
            }
        }
    }
    expect(Lembrancas::DA_FASE[3]['codigo'])->toBe('cracha-kelly')
        ->and(escritorio2000()['lembranca']['objeto'])->toBe('obj-cracha');
});

it('cada remetente das mensagens de PHP tem exatamente um objeto de canal; a demanda de cada tarefa chega a um', function () {
    $d = escritorio2000();
    $dosObjetos = [];
    foreach ($d['objetos'] as $o) {
        if ($o['tipo'] === 'canal') {
            foreach ($o['de'] as $de) {
                $dosObjetos["{$o['canal']}/{$de}"] = $o['id'];
            }
        }
    }

    // Peculiaridades da época: Carteiro (e-mail), Psiu (mensageiro) e a sala #agencia (irc, no modem).
    expect(collect($d['objetos'])->where('tipo', 'canal')->pluck('canal', 'id')->all())->toBe(['obj-carteiro' => 'email', 'obj-psiu' => 'mensageiro', 'obj-modem' => 'irc']);

    foreach (mensagensDePhp() as $m) {
        if ($m['de']['id'] !== 'voce') {
            expect(array_key_exists("{$m['canal']}/{$m['de']['id']}", $dosObjetos))->toBeTrue($m['id']);
        }
    }
    foreach (['php-1', 'php-2', 'php-3', 'php-4', 'php-5'] as $tarefa) {
        $doRubao = collect(mensagensDePhp())->where('tarefa', $tarefa)->where('canal', 'irc')->where('de.id', 'rubao');
        expect($doRubao->count())->toBeGreaterThanOrEqual(1, "{$tarefa}: o Rubão grita na #agencia");
        $demanda = collect(mensagensDePhp())->firstWhere('id', "{$tarefa}-demanda");
        expect(array_key_exists("{$demanda['canal']}/{$demanda['de']['id']}", $dosObjetos))->toBeTrue("{$tarefa}: a demanda chega a um objeto");
    }
});

it('o fechamento da porta é o e-mail da Kelly com o crachá e a porta leva a 2005', function () {
    $d = escritorio2000();
    $fim = collect(mensagensDePhp())->firstWhere('id', $d['porta']['fechamento']);

    expect($d['porta']['fechamento'])->toBe('php-5-fim')
        ->and($fim['canal'])->toBe('email')
        ->and($fim['de']['id'])->toBe('kelly')
        ->and($fim['anexos'][0]['titulo'])->toBe('Crachá da agência')
        ->and($d['porta']['aberta'])->toContain('2005');
});

it('o Rubão só existe como voz: o NPC dele fica no balão do modem e só escreve na sala #agencia', function () {
    $d = escritorio2000();
    $rubao = collect($d['objetos'])->firstWhere('id', 'obj-rubao');
    $modem = collect($d['objetos'])->firstWhere('id', 'obj-modem');
    $npc = collect($d['npcs'])->firstWhere('id', 'rubao');

    expect($rubao['tipo'])->toBe('npc')
        ->and($npc['remetente'])->toBe('rubao')
        ->and($modem['de'])->toContain('rubao')
        ->and($modem['canal'])->toBe('irc')
        ->and($rubao['area']['y'])->toBeLessThan($modem['area']['y']);
});

it('os textos de cena de 2000 não trazem dica de solução nem código de PHP', function () {
    $d = escritorio2000();
    $textos = json_encode([$d['npcs'], $d['segredo'], $d['lembranca'], $d['porta'], array_column($d['objetos'], 'descricao')], JSON_UNESCAPED_UNICODE);

    // A dica de verdade é o botão de pistas: nenhuma fala de NPC cita função, variável ou instrução da fase.
    expect($textos)->not->toMatch('/htmlspecialchars|password_hash|password_verify|prepare|\bPDO\b|\$_(POST|GET|SESSION)|\bSELECT\b|session_start|bind_param|mysqli|\$[a-z]+/i');
});

it('texto de NPC com marcação em 2000 é recusado', function (string $texto) {
    $d = escritorio2000();
    $d['npcs'][0]['bordao'] = $texto;

    expect(implode(' | ', CarregadorDeEscritorio::validar($d, 2000)))->toContain('em npcs.0.bordao');
})->with(['<b>ADMIN</b>', '<script>alert(1)</script>', 'javascript:alert(1)']);

it('com o flag ligado e a fase 3 ativa, a fase recebe o escritório de 2000; com a flag desligada a prop é nula', function () {
    config(['hello.fases_ativas' => [1, 2, 3, 4, 5, 6], 'hello.escritorio' => true]);
    entrarComTudoFechado();

    $this->get('/fase/3')->assertOk()->assertInertia(fn ($page) => $page
        ->component('Fase')
        ->where('fase.numero', 3)
        ->where('escritorio.ano', 2000)
        ->where('escritorio.fase', 3)
        ->has('escritorio.waypoints', 7)
        ->has('escritorio.objetos', 15)
        ->has('escritorio.npcs', 3)
        ->where('escritorio.porta.fechamento', 'php-5-fim')
        ->where('escritorio.dev.inicio', 'w-pc'));

    config(['hello.escritorio' => false]);
    $this->get('/fase/3')->assertOk()->assertInertia(fn ($page) => $page->component('Fase')->where('escritorio', null));
});
