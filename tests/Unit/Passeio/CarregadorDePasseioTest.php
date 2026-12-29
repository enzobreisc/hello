<?php

use App\Passeio\CarregadorDePasseio;

function passeioValidoParaTeste(): array
{
    return json_decode((string) file_get_contents(base_path('tests/Fixtures/passeio/asm-1.json')), true);
}

function errosDoPasseio(array $d, ?string $id = 'asm-1'): array
{
    return CarregadorDePasseio::validar($d, $id);
}

function carregadorDePasseioCom(array $arquivos): CarregadorDePasseio
{
    $pasta = sys_get_temp_dir().'/passeio-unit-'.uniqid();
    mkdir($pasta);
    foreach ($arquivos as $nome => $conteudo) {
        file_put_contents("{$pasta}/{$nome}", $conteudo);
    }
    register_shutdown_function(function () use ($pasta) {
        array_map('unlink', glob("{$pasta}/*") ?: []);
        @rmdir($pasta);
    });

    return new CarregadorDePasseio($pasta);
}

it('aceita todas as fixtures', function () {
    $c = new CarregadorDePasseio(base_path('tests/Fixtures/passeio'));

    expect($c->ids())->toContain('asm-1', 'asm-2', 'md-1', 'md-4');
    foreach ($c->ids() as $id) {
        expect($c->tarefa($id))->not->toBeNull("fixture {$id} fora do contrato");
    }
});

it('devolve só os campos do contrato e descarta o resto', function () {
    $c = new CarregadorDePasseio(base_path('tests/Fixtures/passeio'));

    expect(array_keys($c->tarefa('asm-1')->paraNavegador()))->toBe(['id', 'titulo', 'em_uma_frase', 'codigo', 'blocos', 'executar', 'glossario']);
});

it('o id vira caminho só na forma fixa', function (string $id) {
    $c = carregadorDePasseioCom(['asm-1.json' => json_encode(passeioValidoParaTeste())]);

    expect($c->tarefa($id))->toBeNull();
})->with(['../asm-1', 'asm-1/../asm-1', 'ASM-1', 'asm-1.json', 'asm-100', '', "asm-1\0", 'asm_1', 'asm-1 ']);

it('arquivo ausente, quebrado, com id trocado ou grande demais vira null', function () {
    $valido = passeioValidoParaTeste();
    $c = carregadorDePasseioCom([
        'asm-1.json' => '{ quebrado',
        'asm-2.json' => json_encode(['id' => 'asm-3'] + $valido),
        'asm-3.json' => str_repeat(' ', CarregadorDePasseio::MAX_BYTES + 1).json_encode($valido),
        'asm-4.json' => '[1, 2]',
    ]);

    foreach (['asm-1', 'asm-2', 'asm-3', 'asm-4', 'asm-5'] as $id) {
        expect($c->tarefa($id))->toBeNull($id);
    }
});

describe('contrato', function () {
    it('o documento certo não tem erro', function () {
        expect(errosDoPasseio(passeioValidoParaTeste()))->toBe([]);
    });

    it('titulo e em_uma_frase têm limite', function () {
        $d = passeioValidoParaTeste();
        $d['titulo'] = str_repeat('a', 61);
        $d['em_uma_frase'] = str_repeat('a', 141);

        expect(errosDoPasseio($d))->toHaveCount(2);
    });

    it('exige de 3 a 8 blocos', function () {
        $d = passeioValidoParaTeste();
        $d['blocos'] = array_slice($d['blocos'], 0, 2);
        expect(implode(' ', errosDoPasseio($d)))->toContain('de 3 a 8');

        $d = passeioValidoParaTeste();
        $d['blocos'] = array_fill(0, 9, $d['blocos'][0]);
        expect(implode(' ', errosDoPasseio($d)))->toContain('de 3 a 8');
    });

    it('todas as linhas não vazias precisam estar em algum bloco', function () {
        $d = passeioValidoParaTeste();
        $d['blocos'][3]['linhas'] = [14, 14];

        expect(implode(' ', errosDoPasseio($d)))->toContain('a linha 15 do codigo não está em nenhum bloco');
    });

    it('linha vazia entre blocos pode ficar de fora', function () {
        $d = passeioValidoParaTeste();
        $d['codigo'] = "A\n\nB\nC\nD\n";
        $d['blocos'] = [
            ['linhas' => [1, 1], 'titulo' => 'a', 'explica' => 'Um.'],
            ['linhas' => [3, 3], 'titulo' => 'b', 'explica' => 'Dois.'],
            ['linhas' => [4, 5], 'titulo' => 'c', 'explica' => 'Três.'],
        ];

        expect(errosDoPasseio($d))->toBe([]);
    });

    it('blocos sobrepostos, fora de ordem, invertidos ou fora do código são recusados', function (array $linhas) {
        $d = passeioValidoParaTeste();
        $d['blocos'][1]['linhas'] = $linhas;

        expect(errosDoPasseio($d))->not->toBe([]);
    })->with([[[3, 8]], [[2, 8]], [[8, 4]], [[4, 99]], [[0, 8]], [['4', '8']], [[4]], [[4.5, 8]]]);

    it('a explicação tem de 1 a 280 caracteres e até 3 frases', function () {
        $d = passeioValidoParaTeste();
        $d['blocos'][0]['explica'] = str_repeat('a', 281);
        expect(implode(' ', errosDoPasseio($d)))->toContain('passa de 280');

        $d = passeioValidoParaTeste();
        $d['blocos'][0]['explica'] = 'Uma. Duas. Três. Quatro.';
        expect(implode(' ', errosDoPasseio($d)))->toContain('4 frases');

        $d['blocos'][0]['explica'] = 'Uma frase. Mais uma. E a terceira.';
        expect(errosDoPasseio($d))->toBe([]);

        $d['blocos'][0]['explica'] = '';
        expect(errosDoPasseio($d))->not->toBe([]);
    });

    it('recusa travessão, emoji e as palavras proibidas no texto que explica', function (string $texto) {
        $d = passeioValidoParaTeste();
        $d['blocos'][0]['explica'] = $texto;

        expect(errosDoPasseio($d))->not->toBe([]);
    })->with(['Isso — aqui — é uma pausa.', 'Fica bem 😀 simples.', 'Basta somar.', 'É simplesmente isso.', 'É óbvio que sim.']);

    it('o travessão no código e na saída não conta (é o código do jogo)', function () {
        $d = passeioValidoParaTeste();
        $d['executar']['saida'] = 'AX = 49 — fim';
        $d['codigo'] = str_replace('DADOS   SEGMENT', 'DADOS   SEGMENT ; — bloco', $d['codigo']);

        expect(errosDoPasseio($d))->toBe([]);
    });

    it('o glossário tem no máximo 6 itens e cada um precisa de termo e definição', function () {
        $d = passeioValidoParaTeste();
        $d['glossario'] = array_fill(0, 7, ['termo' => 'a', 'definicao' => 'b']);
        expect(implode(' ', errosDoPasseio($d)))->toContain('passa de 6');

        $d['glossario'] = [['termo' => 'a']];
        expect(errosDoPasseio($d))->not->toBe([]);

        unset($d['glossario']);
        expect(errosDoPasseio($d))->toBe([]);
    });

    it('executar precisa de saída e de o_que_mudou', function () {
        $d = passeioValidoParaTeste();
        $d['executar'] = ['saida' => ''];

        expect(errosDoPasseio($d))->toHaveCount(2);
    });

    it('CRLF no código conta como uma quebra só', function () {
        $d = passeioValidoParaTeste();
        $d['codigo'] = str_replace("\n", "\r\n", $d['codigo']);

        expect(errosDoPasseio($d))->toBe([]);
    });
});
