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

    expect(array_keys($c->paraNavegador()))->toBe(['ano', 'fase', 'titulo', 'descricao_da_cena', 'cena', 'dev', 'waypoints', 'ligacoes', 'objetos', 'npcs', 'segredo', 'porta', 'lembranca'])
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
]);
