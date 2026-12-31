<?php

use App\Escritorio\CarregadorDeEscritorio;
use App\Escritorio\Catalogo;

function escritorioValidoParaTeste(): array
{
    return json_decode((string) file_get_contents(base_path('docs/escritorios/1985.json')), true);
}

function errosDoEscritorio(array $d, ?int $ano = 1985): array
{
    return CarregadorDeEscritorio::validar($d, $ano);
}

/** @param array<string, string> $arquivos nome => conteúdo */
function carregadorDeEscritorioCom(array $arquivos): CarregadorDeEscritorio
{
    $pasta = sys_get_temp_dir().'/escritorio-unit-'.uniqid();
    mkdir($pasta);
    foreach ($arquivos as $nome => $conteudo) {
        file_put_contents("{$pasta}/{$nome}", $conteudo);
    }
    register_shutdown_function(function () use ($pasta) {
        array_map('unlink', glob("{$pasta}/*") ?: []);
        @rmdir($pasta);
    });

    return new CarregadorDeEscritorio($pasta);
}

it('o arquivo de 1985 está dentro do contrato e carrega', function () {
    expect(errosDoEscritorio(escritorioValidoParaTeste()))->toBe([]);

    $c = (new CarregadorDeEscritorio(base_path('docs/escritorios')))->daFase(1);
    expect($c)->not->toBeNull()
        ->and($c->ano)->toBe(1985)->and($c->fase)->toBe(1)
        ->and($c->idsDosObjetos())->toHaveCount(14);
});

it('devolve só os campos do contrato e descarta o resto', function () {
    $d = escritorioValidoParaTeste();
    $d['campo_novo'] = 'não pode chegar ao navegador';
    $d['objetos'][0]['segredo_do_objeto'] = 'idem';
    $c = carregadorDeEscritorioCom(['1985.json' => json_encode($d)])->doAno(1985);

    expect(array_keys($c->paraNavegador()))->toBe(['ano', 'fase', 'titulo', 'descricao_da_cena', 'cena', 'dev', 'waypoints', 'ligacoes', 'objetos', 'npcs', 'segredo', 'porta', 'lembranca', 'calendario'])
        ->and(json_encode($c->paraNavegador()))->not->toContain('campo_novo')->not->toContain('segredo_do_objeto');
    expect(array_keys($c->objetos()[0]))->toBe(['id', 'numero', 'tipo', 'rotulo', 'descricao', 'chegada', 'area', 'para', 'atalho']);
});

it('ano fora da lista e arquivo fora do contrato dão null', function () {
    $valido = json_encode(escritorioValidoParaTeste());
    $c = carregadorDeEscritorioCom(['1985.json' => $valido, '1999.json' => $valido, '1989.json' => '{quebrado', '2000.json' => json_encode(['ano' => 2000]), '2005.json' => str_repeat(' ', CarregadorDeEscritorio::MAX_BYTES + 1)]);

    expect($c->doAno(1985))->not->toBeNull()
        ->and($c->doAno(1999))->toBeNull()     // ano fora da lista fixa, mesmo com arquivo
        ->and($c->doAno(1989))->toBeNull()     // JSON quebrado
        ->and($c->doAno(2000))->toBeNull()     // fora do contrato
        ->and($c->doAno(2005))->toBeNull()     // grande demais
        ->and($c->doAno(2015))->toBeNull()     // ausente
        ->and($c->daFase(0))->toBeNull()
        ->and($c->daFase(7))->toBeNull()
        ->and($c->daFase(-1))->toBeNull();
});

it('o ano nunca vira caminho: só a lista fixa abre arquivo', function () {
    $c = carregadorDeEscritorioCom(['1985.json' => json_encode(escritorioValidoParaTeste())]);

    foreach ([-1985, 19850, 0, PHP_INT_MAX, 1984] as $ano) {
        expect($c->doAno($ano))->toBeNull();
    }
    expect(Catalogo::anos())->toBe([1985, 1989, 2000, 2005, 2015, 2026])
        ->and(Catalogo::anoDaFase(1))->toBe(1985)->and(Catalogo::faseDoAno(2026))->toBe(6)->and(Catalogo::anoDaFase(9))->toBeNull();
});

it('o ano do arquivo precisa bater com o nome', function () {
    $d = escritorioValidoParaTeste();
    $d['ano'] = 1989;
    $d['fase'] = 2;
    expect(errosDoEscritorio($d))->toContain('ano 1989 não bate com o nome do arquivo (1985).');
});

it('waypoint, ligação e objeto apontando para o que não existe são recusados', function (callable $estraga, string $trecho) {
    $d = escritorioValidoParaTeste();
    $estraga($d);

    expect(implode(' | ', errosDoEscritorio($d)))->toContain($trecho);
})->with([
    'objeto com waypoint inexistente' => [fn (&$d) => $d['objetos'][0]['para'] = 'w-fantasma', 'obj-xt.para'],
    'ligação com waypoint inexistente' => [fn (&$d) => $d['ligacoes'][] = ['w-xt', 'w-fantasma'], 'usa waypoint que não existe'],
    'ligação de um ponto a ele mesmo' => [fn (&$d) => $d['ligacoes'][] = ['w-xt', 'w-xt'], 'a ele mesmo'],
    'grafo desconexo' => [fn (&$d) => $d['ligacoes'] = [['w-dalva', 'w-naldo']], 'não é conexo'],
    'início do dev fora do grafo' => [fn (&$d) => $d['dev']['inicio'] = 'w-fantasma', 'dev.inicio'],
    'área fora da cena' => [fn (&$d) => $d['objetos'][0]['area']['x'] = 1200, 'passa dos limites da cena'],
    'tipo desconhecido' => [fn (&$d) => $d['objetos'][1]['tipo'] = 'portal', 'tipo fora da lista'],
    'id de objeto com barra' => [fn (&$d) => $d['objetos'][0]['id'] = 'obj-../etc', 'id fora da forma'],
    'dois editores' => [fn (&$d) => $d['objetos'][1]['tipo'] = 'editor', 'exatamente um objeto do tipo editor'],
    'sem porta' => [fn (&$d) => $d['objetos'][8]['tipo'] = 'calendario', 'exatamente um objeto do tipo porta'],
    'atalho repetido' => [fn (&$d) => $d['objetos'][1]['atalho'] = 1, 'atalho 1 já é de obj-xt'],
    'atalho fora de 1 a 9' => [fn (&$d) => $d['objetos'][1]['atalho'] = 10, 'atalho deve ser um inteiro de 1 a 9'],
    'canal e remetente em dois objetos' => [function (&$d) {
        $d['objetos'][2]['canal'] = 'telefone';
        $d['objetos'][2]['de'] = ['zilda'];
    }, 'é um objeto por canal e por remetente'],
    'canal fora da lista' => [fn (&$d) => $d['objetos'][1]['canal'] = 'pombo-correio', 'canal fora da lista'],
    'fechamento fora da forma' => [fn (&$d) => $d['porta']['fechamento'] = '../asm-5', 'porta.fechamento'],
    'npc que não aponta de volta' => [fn (&$d) => $d['npcs'][0]['objeto'] = 'obj-dalva', 'npc naldo.objeto'],
    'lembrança sem quem entrega' => [function (&$d) {
        unset($d['lembranca']['quem']);
    }, 'lembranca.quem'],
    'lembrança entregue por quem não é NPC' => [fn (&$d) => $d['lembranca']['quem'] = 'fantasma', 'lembranca.quem'],
    'lembrança sem formato' => [function (&$d) {
        unset($d['lembranca']['formato']);
    }, 'lembranca.formato'],
    'folha sem verso' => [function (&$d) {
        unset($d['lembranca']['verso']);
    }, 'lembranca.verso é obrigatório no formato folha'],
    'calendário com marcador que não existe' => [fn (&$d) => $d['calendario']['fechada'] = '{feitas} folhas de {ano}', 'só aceita {feitas}, {total} e {faltam}'],
    'calendário sem texto de andamento' => [function (&$d) {
        unset($d['calendario']['andamento']);
    }, 'calendario.andamento'],
    'falas próprias em objeto que não é segredo' => [fn (&$d) => $d['objetos'][1]['falas'] = ['a', 'b'], 'só existe em objeto do tipo segredo'],
    'falas próprias com uma só fala' => [fn (&$d) => $d['objetos'][6]['falas'] = ['uma só'], 'obj-balde.falas deve ter de 2 a 10'],
    'falas próprias repetidas' => [fn (&$d) => $d['objetos'][6]['falas'] = ['igual', 'igual'], 'fala repetida'],
    'falas próprias com marcação' => [fn (&$d) => $d['objetos'][6]['falas'] = ['ok', '<b>não</b>'], 'texto com marcação'],
    'NPC que abre objeto que não é canal' => [fn (&$d) => $d['npcs'][0]['abre'] = 'obj-xt', 'npc naldo.abre'],
    'NPC que abre canal onde o remetente não escreve' => [fn (&$d) => $d['npcs'][0]['abre'] = 'obj-telefone', 'onde o remetente naldo não escreve'],
    'NPC que sai com valor que não é booleano' => [fn (&$d) => $d['npcs'][0]['sai_ao_fechar'] = 'sim', 'sai_ao_fechar'],
    'dev.escala menor que o mínimo' => [fn (&$d) => $d['dev']['escala'] = 0.3, 'dev.escala deve ser um número de 0.5 a 1'],
    'dev.escala maior que 1' => [fn (&$d) => $d['dev']['escala'] = 1.5, 'dev.escala deve ser um número de 0.5 a 1'],
    'dev.escala que não é número' => [fn (&$d) => $d['dev']['escala'] = 'grande', 'dev.escala deve ser um número'],
    'campo a mais em dev' => [fn (&$d) => $d['dev']['velocidade'] = 9, 'dev tem campo fora do contrato: velocidade'],
    'cena.piso que não é cor' => [fn (&$d) => $d['cena']['piso'] = 'verde', 'cena.piso deve ser uma cor no formato #RRGGBB'],
    'cena.piso com cor curta' => [fn (&$d) => $d['cena']['piso'] = '#fff', 'cena.piso deve ser uma cor no formato #RRGGBB'],
    'cena.piso com script' => [fn (&$d) => $d['cena']['piso'] = '#000000;background:url(//x)', 'cena.piso deve ser uma cor no formato #RRGGBB'],
    'some_quando com estado que não existe' => [fn (&$d) => $d['objetos'][6]['some_quando'] = 'sempre', 'obj-balde.some_quando deve ser um de'],
    'so_quando com valor que não é texto' => [fn (&$d) => $d['objetos'][6]['so_quando'] = ['porta_aberta'], 'obj-balde.so_quando deve ser um de'],
    'some_quando e so_quando no mesmo objeto' => [function (&$d) {
        $d['objetos'][6]['some_quando'] = 'porta_aberta';
        $d['objetos'][6]['so_quando'] = 'porta_trancada';
    }, 'use some_quando ou so_quando, não os dois'],
    'some_quando na porta' => [fn (&$d) => $d['objetos'][array_search('porta', array_column($d['objetos'], 'tipo'))]['some_quando'] = 'porta_aberta', 'só existe em objeto do tipo segredo, guia, saida'],
    'so_quando no editor' => [fn (&$d) => $d['objetos'][0]['so_quando'] = 'porta_aberta', 'obj-xt.so_quando só existe em objeto do tipo'],
]);

it('some_quando e so_quando de um segredo chegam ao navegador, e só nele', function () {
    $d = escritorioValidoParaTeste();
    $d['objetos'][6]['some_quando'] = 'porta_aberta';
    expect($d['objetos'][6]['tipo'])->toBe('segredo')
        ->and(errosDoEscritorio($d))->toBe([]);

    $c = carregadorDeEscritorioCom(['1985.json' => json_encode($d)])->doAno(1985)->paraNavegador();
    expect($c['objetos'][6]['some_quando'])->toBe('porta_aberta')
        ->and($c['objetos'][6])->not->toHaveKey('so_quando')
        ->and($c['objetos'][0])->not->toHaveKey('some_quando')->not->toHaveKey('so_quando');

    $d['objetos'][6]['so_quando'] = 'porta_aberta';
    unset($d['objetos'][6]['some_quando']);
    $c = carregadorDeEscritorioCom(['1985.json' => json_encode($d)])->doAno(1985)->paraNavegador();
    expect($c['objetos'][6]['so_quando'])->toBe('porta_aberta')->and($c['objetos'][6])->not->toHaveKey('some_quando');
});

it('dev.escala e cena.piso chegam ao navegador quando existem, e só então', function () {
    $d = escritorioValidoParaTeste();
    unset($d['dev']['escala'], $d['cena']['piso']);
    $c = carregadorDeEscritorioCom(['1985.json' => json_encode($d)])->doAno(1985)->paraNavegador();
    expect($c['dev'])->not->toHaveKey('escala')->and($c['cena'])->not->toHaveKey('piso');

    $d['dev']['escala'] = 0.8;
    $d['cena']['piso'] = '#aabbcc';
    expect(errosDoEscritorio($d))->toBe([]);
    $c = carregadorDeEscritorioCom(['1985.json' => json_encode($d)])->doAno(1985)->paraNavegador();
    expect($c['dev']['escala'])->toBe(0.8)->and($c['cena']['piso'])->toBe('#AABBCC');
});

it('toda época tem a cor do piso (o desktop a usa sob a cena) e o dev só encolhe onde a revisão pediu', function () {
    $escala = [1985 => null, 1989 => null, 2000 => null, 2005 => 0.8, 2015 => 0.8, 2026 => 0.8];
    foreach ($escala as $ano => $esperada) {
        $d = json_decode((string) file_get_contents(base_path("docs/escritorios/{$ano}.json")), true);
        expect(errosDoEscritorio($d, $ano))->toBe([], (string) $ano)
            ->and($d['cena']['piso'] ?? null)->toMatch('/^#[0-9A-F]{6}$/')
            ->and($d['dev']['escala'] ?? null)->toBe($esperada);
    }
});

it('2005 esconde as caixas de panelas quando a porta abre (a arte as tira no mesmo momento)', function () {
    $d = json_decode((string) file_get_contents(base_path('docs/escritorios/2005.json')), true);
    $panelas = collect($d['objetos'])->firstWhere('id', 'obj-panelas');

    expect(errosDoEscritorio($d, 2005))->toBe([])
        ->and($panelas['some_quando'])->toBe('porta_aberta');
});

it('a lembrança e o calendário de cada época chegam ao navegador campo a campo', function () {
    $d = escritorioValidoParaTeste();
    $d['lembranca']['pista'] = 'não';
    $d['calendario']['extra'] = 'não';
    expect(implode(' | ', errosDoEscritorio($d)))->toContain('lembranca.pista')->toContain('calendario tem campo fora do contrato');
    unset($d['lembranca']['pista'], $d['calendario']['extra']);

    $c = carregadorDeEscritorioCom(['1985.json' => json_encode($d)])->doAno(1985)->paraNavegador();
    expect($c['lembranca'])->toBe(['objeto' => 'obj-folha', 'quem' => 'dalva', 'formato' => 'folha', 'fala' => $d['lembranca']['fala'], 'frente' => 'existe', 'verso' => 'versão 2, anotada'])
        ->and($c['calendario']['fechada'])->toBe('{feitas} de {total} folhas viradas. A fase está fechada.');
});

it('o calendário é opcional e o segredo por objeto também: o formato antigo continua válido', function () {
    $d = escritorioValidoParaTeste();
    unset($d['calendario']);
    expect(errosDoEscritorio($d))->toBe([]);

    $c = carregadorDeEscritorioCom(['1985.json' => json_encode($d)])->doAno(1985)->paraNavegador();
    expect($c)->not->toHaveKey('calendario')
        ->and(collect($c['objetos'])->contains(fn ($o) => array_key_exists('falas', $o)))->toBeFalse();
});

it('o segredo de um objeto, o NPC que abre um canal e o NPC que sai chegam ao navegador', function () {
    $d = escritorioValidoParaTeste();
    $d['objetos'][6]['falas'] = ['Primeira.', 'Segunda.'];
    $d['npcs'][1]['abre'] = 'obj-mural';
    $d['npcs'][1]['sai_ao_fechar'] = true;
    expect(errosDoEscritorio($d))->toBe([]);

    $c = carregadorDeEscritorioCom(['1985.json' => json_encode($d)])->doAno(1985)->paraNavegador();
    expect($c['objetos'][6]['falas'])->toBe(['Primeira.', 'Segunda.'])
        ->and($c['npcs'][1]['abre'])->toBe('obj-mural')->and($c['npcs'][1]['sai_ao_fechar'])->toBeTrue()
        ->and($c['npcs'][0])->not->toHaveKey('abre')->not->toHaveKey('sai_ao_fechar');
});

it('cada época diz quem entrega a lembrança, e é um NPC dela', function () {
    $esperado = [1985 => 'dalva', 1989 => 'vania', 2000 => 'kelly', 2005 => 'marlene', 2015 => 'bia', 2026 => 'tania'];
    foreach ($esperado as $ano => $quem) {
        $d = json_decode((string) file_get_contents(base_path("docs/escritorios/{$ano}.json")), true);
        expect($d['lembranca']['quem'])->toBe($quem, (string) $ano)
            ->and(collect($d['npcs'])->pluck('id')->all())->toContain($quem);
    }
});
