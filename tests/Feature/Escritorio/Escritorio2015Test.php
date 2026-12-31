<?php

use App\Escritorio\CarregadorDeEscritorio;

/**
 * O escritório de 2015 (docs/escritorios/2015.json, o coworking da Mão na Roda): os 16 pontos da ficha
 * (docs/v2/escritorios/2015.md), os mesmos ids do config e as falas sem pista. O contrato geral (marcação, campos
 * proibidos, canais, fechamento) já varre este arquivo em ContratoDosEscritoriosTest.
 */
function escritorio2015(): array
{
    return json_decode((string) file_get_contents(base_path('docs/escritorios/2015.json')), true);
}

it('2015 tem os 16 pontos da ficha, na ordem e com os mesmos tipos', function () {
    $esperado = [1 => 'editor', 2 => 'canal', 3 => 'canal', 4 => 'canal', 5 => 'canal', 6 => 'segredo', 7 => 'guia', 8 => 'calendario', 9 => 'porta', 10 => 'npc', 11 => 'npc', 12 => 'npc', 13 => 'npc', 14 => 'lembranca', 15 => 'segredo', 16 => 'passeio'];
    $real = [];
    foreach (escritorio2015()['objetos'] as $o) {
        $real[$o['numero']] = $o['tipo'];
    }
    ksort($real);
    expect($real)->toBe($esperado);

    // A ficha e o contrato falam dos mesmos pontos. Único desvio: a ficha chama a porta de `calendario` (saída).
    $ficha = (string) file_get_contents(base_path('docs/v2/escritorios/2015.md'));
    preg_match_all('/^\| (\d+) \| .+? \| `(\w+)`/m', $ficha, $linhas, PREG_SET_ORDER);
    $daFicha = [];
    foreach ($linhas as [, $n, $tipo]) {
        $daFicha[(int) $n] = $tipo;
    }
    $esperadoNaFicha = $esperado;
    $esperadoNaFicha[9] = 'calendario';
    expect($daFicha)->toBe($esperadoNaFicha);
});

it('os ids dos objetos são os do config (escritorio_objetos), fora a lembrança, que é derivada do progresso', function () {
    $d = escritorio2015();
    $doJson = [];
    foreach ($d['objetos'] as $o) {
        if ($o['tipo'] !== 'lembranca') {
            $doJson[] = substr($o['id'], 4);
        }
    }
    $doConfig = config('hello.escritorio_objetos')[5];

    expect($d['fase'])->toBe(5)
        ->and($doJson)->toEqualCanonicalizing($doConfig)
        ->and($doJson)->toHaveCount(count(array_unique($doJson)));
});

it('com o flag ligado a fase 5 recebe o escritório de 2015, e a lembrança do adesivo chega pelo conteúdo', function () {
    config(['hello.escritorio' => true, 'hello.fases_ativas' => [1, 2, 3, 4, 5, 6]]);
    entrarComTudoFechado();

    $this->get('/fase/5')->assertOk()->assertInertia(fn ($page) => $page
        ->component('Fase')
        ->where('fase.numero', 5)
        ->where('proxima', '/viagem/5')
        ->where('escritorio.ano', 2015)
        ->where('escritorio.fase', 5)
        ->has('escritorio.waypoints', 9)
        ->has('escritorio.objetos', 16)
        ->has('escritorio.npcs', 4)
        ->where('escritorio.porta.fechamento', 'js-5-fim')
        ->where('escritorio.lembranca.frente', 'Isso é um PR pequeno'));
});

it('os pontos de canal ligam cada remetente ao seu canal: quadro, chat, celular e e-mail', function () {
    $porId = [];
    foreach (escritorio2015()['objetos'] as $o) {
        if ($o['tipo'] === 'canal') {
            $porId[$o['id']] = [$o['canal'], $o['de']];
        }
    }
    expect($porId)->toBe([
        'obj-quadro' => ['quadro', ['bia']],
        'obj-chat' => ['chat', ['bia', 'leo', 'hello']],
        'obj-celular' => ['celular', ['carol']],
        'obj-email' => ['email', ['armando', 'carol']],
    ]);
});

it('o Seu Armando só existe no e-mail: o NPC dele escreve no canal email e nenhuma outra mensagem é dele', function () {
    $armando = collect(escritorio2015()['npcs'])->firstWhere('id', 'armando');
    expect($armando['remetente'])->toBe('armando');

    foreach (glob(base_path('docs/mensagens/js-*.json')) ?: [] as $arquivo) {
        foreach (json_decode((string) file_get_contents($arquivo), true) as $m) {
            if ($m['de']['id'] === 'armando') {
                expect($m['canal'])->toBe('email');
            }
        }
    }
});

it('as falas de 2015 não dão pista: nenhuma palavra do código do jogador aparece em NPC, segredo, porta ou lembrança', function () {
    $d = escritorio2015();
    $textos = json_encode([$d['npcs'], $d['segredo'], $d['lembranca'], $d['porta']], JSON_UNESCAPED_UNICODE);

    // A dica de verdade é o botão de pistas. Os termos de JavaScript das cinco tarefas nunca saem da boca de um NPC.
    expect($textos)->not->toMatch('/debounce|promise|async|await|setTimeout|clearTimeout|fetch|cursor|abort|signal|useState|\bsetState\b|callback|closure|=>/i');
});

it('as reações dos NPCs cobrem as três situações e cabem no balão', function () {
    foreach (escritorio2015()['npcs'] as $npc) {
        expect(array_keys($npc['reacoes']))->toBe(['nenhuma', 'passou', 'falhou']);
        expect(mb_strlen($npc['bordao']))->toBeLessThanOrEqual(120);
        foreach ($npc['reacoes'] as $fala) {
            expect(mb_strlen($fala))->toBeLessThanOrEqual(140);
        }
    }
});

it('o JSON de 2015 passa no contrato do carregador', function () {
    expect(CarregadorDeEscritorio::validar(escritorio2015(), 2015))->toBe([]);
});

it('waypoints e objetos de 2015 ficam dentro da cena de 1280 x 800', function () {
    $d = escritorio2015();
    expect($d['cena'])->toBe(['largura' => 1280, 'altura' => 800, 'recorte_celular' => 560, 'piso' => '#D9B57F']);
    foreach ($d['waypoints'] as $w) {
        expect($w['x'])->toBeBetween(0, 1280)->and($w['y'])->toBeBetween(0, 800);
    }
});
