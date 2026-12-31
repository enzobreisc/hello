<?php

use App\Escritorio\CarregadorDeEscritorio;
use App\Escritorio\Catalogo;

/**
 * O escritório de 2026 (E7): os 16 pontos do plano, as ligações com as mensagens reais da fase 6 e as peças que só esta época tem
 * (Painel de alertas, Otávio pelo celular, a parede de lembranças). A parede em si, derivada de `progressos`, é do LembrancasTest.
 */
function escritorio2026(): array
{
    return json_decode((string) file_get_contents(base_path('docs/escritorios/2026.json')), true);
}

it('2026 tem os 17 pontos do plano (os 16 do plano e o quadro Por dentro), na ordem e com os mesmos tipos', function () {
    $esperado = [1 => 'editor', 2 => 'canal', 3 => 'canal', 4 => 'canal', 5 => 'canal', 6 => 'saida', 7 => 'guia', 8 => 'calendario', 9 => 'porta', 10 => 'npc', 11 => 'npc', 12 => 'npc', 13 => 'npc', 14 => 'passeio', 15 => 'segredo', 16 => 'lembranca', 17 => 'pordentro'];
    $real = [];
    foreach (escritorio2026()['objetos'] as $o) {
        $real[$o['numero']] = $o['tipo'];
    }
    ksort($real);
    expect($real)->toBe($esperado);

    // O plano (docs/v2/escritorios/2026.md) e o contrato falam dos mesmos pontos. Desvios: a porta (`calendario (saída)` no plano) é o tipo próprio
    // `porta`, e o Caio, a Neide e o Otávio chegam como `npc` como no plano.
    $plano = (string) file_get_contents(base_path('docs/v2/escritorios/2026.md'));
    preg_match_all('/^\| (\d+) \| .+? \| `(\w+)`/m', $plano, $linhas, PREG_SET_ORDER);
    $doPlano = [];
    foreach ($linhas as [, $n, $tipo]) {
        $doPlano[(int) $n] = $tipo;
    }
    ksort($doPlano);
    $esperadoNoPlano = $esperado;
    $esperadoNoPlano[9] = 'calendario';
    unset($esperadoNoPlano[17]); // o quadro Por dentro (E9) não está no plano da época
    expect($doPlano)->toBe($esperadoNoPlano);
});

it('os ids do JSON e os do config são exatamente os mesmos (a lembrança e o quadro Por dentro ficam de fora: um é derivado, o outro só abre outra página)', function () {
    foreach ([1985 => 1, 2026 => 6] as $ano => $fase) {
        $d = json_decode((string) file_get_contents(base_path("docs/escritorios/{$ano}.json")), true);
        $doJson = collect($d['objetos'])->reject(fn ($o) => in_array($o['tipo'], ['lembranca', 'pordentro'], true))->map(fn ($o) => preg_replace('/^obj-/', '', $o['id']))->sort()->values()->all();
        $doConfig = collect(config('hello.escritorio_objetos')[$fase])->sort()->values()->all();

        expect($doJson)->toBe($doConfig, "{$ano}: JSON e config divergem");
        expect(Catalogo::de($fase))->not->toContain('lembrancas');
    }
});

it('cada remetente e canal da fase 6 tem um objeto: o Painel, o chat, o celular do Otávio e o e-mail da Tânia', function () {
    $porPar = [];
    foreach (escritorio2026()['objetos'] as $o) {
        foreach ($o['de'] ?? [] as $de) {
            $porPar["{$o['canal']}/{$de}"] = $o['id'];
        }
    }

    expect($porPar)->toBe([
        'chat/tania' => 'obj-chat', 'chat/caio' => 'obj-chat', 'chat/neide' => 'obj-chat', 'chat/hello' => 'obj-chat',
        'celular/otavio' => 'obj-celular', 'alerta/alertas' => 'obj-alertas', 'email/tania' => 'obj-email',
    ]);
});

it('Otávio é NPC só pelo celular e a porta fecha em md-5-fim, a mensagem da Tânia', function () {
    $d = escritorio2026();
    $otavio = collect($d['npcs'])->firstWhere('id', 'otavio');
    $celular = collect($d['objetos'])->firstWhere('id', 'obj-celular');

    expect($otavio['remetente'])->toBe('otavio')->and($celular['de'])->toContain('otavio')
        ->and($d['porta']['fechamento'])->toBe('md-5-fim')
        ->and($d['fase'])->toBe(6);
});

it('os textos dos NPCs são cenário: bordão e reação, sem pista, caminho, ferramenta nem trecho do ataque da md-4', function () {
    $d = escritorio2026();
    $textos = json_encode([$d['npcs'], $d['segredo'], $d['lembranca'], $d['porta']], JSON_UNESCAPED_UNICODE);

    expect($textos)->not->toMatch('/`|\.env|src\/|\.\.\/|\bler:|senha|token|ferramenta|prompt/i');
    // Os bordões do plano estão lá, do jeito que a historia.md os escreve.
    $bordoes = collect($d['npcs'])->pluck('bordao', 'id')->all();
    expect($bordoes)->toBe(['tania' => 'Mostra o diff.', 'caio' => 'Aceitei tudo e deu certo! Acho.', 'neide' => 'Desconfie com carinho.', 'otavio' => 'É só um detalhe.']);
});

it('a Neide só pergunta: nenhuma reação dela é resposta', function () {
    $neide = collect(escritorio2026()['npcs'])->firstWhere('id', 'neide');

    expect($neide['reacoes']['passou'])->toEndWith('?')->and($neide['reacoes']['falhou'])->toEndWith('?');
});

it('o JSON não carrega estado do jogador: a parede é derivada no servidor, nunca escrita no arquivo', function () {
    $d = escritorio2026();

    expect($d)->not->toHaveKeys(['estado', 'lembrancas', 'marcos', 'conquistas']);
    expect($d['lembranca'])->toHaveKeys(['objeto', 'fala', 'frente', 'verso'])->and($d['lembranca']['objeto'])->toBe('obj-lembrancas');
    expect(CarregadorDeEscritorio::validar($d, 2026))->toBe([]);
});

it('a parede só aceita o contrato: marcação, pista ou código na fala dela é recusado', function () {
    $d = escritorio2026();
    $d['lembranca']['fala'] = '<img src=x onerror=alert(1)>';
    $d['lembranca']['verso'] = 'use MOV AX, BX';
    $d['npcs'][0]['pista'] = 'olhe o diff 2';

    $erros = implode(' | ', CarregadorDeEscritorio::validar($d, 2026));
    expect($erros)->toContain('em lembranca.fala')->and($erros)->toContain('npcs.0.pista');
});
