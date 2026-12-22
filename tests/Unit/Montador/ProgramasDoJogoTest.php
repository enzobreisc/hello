<?php

use App\Jornada\CatalogoDeTarefas;
use App\Montador\Bancada;
use App\Montador\CatalogoDeTestes;
use App\Montador\ErroDoMontador;
use App\Montador\Lexer;
use App\Montador\Maquina;
use App\Montador\Montador;
use App\Montador\Parser;
use App\Montador\TesteFalhou;

function bancadaDe(string $id): Bancada
{
    return new Bancada(Parser::analisar(solucao($id)));
}

it('asm-1: soma a lista e para no estouro (registradores e contagem de instruções do documento)', function () {
    $m = fn (array $dados) => bancadaDe('asm-1')->executar($dados);

    $e = (new Maquina(Montador::montar(Parser::analisar(solucao('asm-1')))))->executar();
    expect($e->reg('AX'))->toBe(0x37)->and($e->reg('SI'))->toBe(0x0A)->and($e->reg('CX'))->toBe(0)->and($e->instrucoes)->toBe(28)
        ->and($e->encerramento)->toBe('fim_do_codigo');

    expect($m(['NUMS' => []])->instrucoes)->toBe(7)
        ->and($m(['NUMS' => array_fill(0, 1000, 1)])->instrucoes)->toBe(4008)
        ->and($m(['NUMS' => array_fill(0, 1000, 100)])->instrucoes)->toBe(2630)
        ->and($m(['NUMS' => [40000, 30000]])->reg('AX'))->toBe(0xFFFF);
});

it('asm-2: inverte os dois textos e imprime (162 instruções)', function () {
    $e = (new Maquina(Montador::montar(Parser::analisar(solucao('asm-2')))))->executar();

    expect($e->saida)->toBe("hello\r\nmundo\r\n")->and($e->instrucoes)->toBe(162)->and($e->encerramento)->toBe('int21_4c')
        ->and($e->reg('SP'))->toBe(0)->and(substr($e->memoria, 0, 10))->toBe('hellomundo');
});

it('asm-3: imprime em decimal, com sinal (58, 25, 69 e 78 instruções)', function (int $valor, int $sinal, string $saida, ?int $instrucoes) {
    $e = bancadaDe('asm-3')->executar(['VALOR' => [$valor], 'SINAL' => [$sinal]]);

    expect($e->saida)->toBe($saida)->and($e->reg('SP'))->toBe(0);
    if ($instrucoes !== null) {
        expect($e->instrucoes)->toBe($instrucoes);
    }
})->with([
    [1985, 0, "1985\r\n", 58],
    [0, 0, "0\r\n", 25],
    [0xFFFF, 0, "65535\r\n", 69],
    [0x8000, 1, "-32768\r\n", 78],
    [0xF83F, 1, "-1985\r\n", null],
]);

it('asm-4: fatorial recursivo e a pilha (45 instruções e 18 bytes; 69 e 30; 8)', function () {
    $b = bancadaDe('asm-4');

    $e = $b->executar(['N' => [5]]);
    expect($e->reg('AX'))->toBe(120)->and($e->reg('BX'))->toBe(5)->and($e->instrucoes)->toBe(45)->and($e->profundidadeDaPilha)->toBe(18);

    $e = $b->executar(['N' => [8]]);
    expect($e->reg('AX'))->toBe(40320)->and($e->instrucoes)->toBe(69)->and($e->profundidadeDaPilha)->toBe(30);

    $e = $b->executar(['N' => [9]]);
    expect($e->reg('AX'))->toBe(0)->and($e->reg('DX'))->toBe(0xFFFF)->and($e->instrucoes)->toBe(8);
});

it('asm-5: o relatório do festival (477 e 1257 instruções)', function () {
    $b = bancadaDe('asm-5');
    $amostra = ['VENDAS' => [12000, 15000, 9000, 18000, 11000], 'NBANDAS' => [5]];

    $e = $b->executar($amostra);
    expect($e->saida)->toBe("ROCK IN RIO 85\r\nTOTAL: 65000\r\nORDENS: 120\r\n")->and($e->instrucoes)->toBe(477)->and($e->encerramento)->toBe('int21_4c');

    $e = $b->executar(['VENDAS' => array_fill(0, 200, 50)] + $amostra);
    expect($e->saida)->toContain('TOTAL: 10000')->and($e->instrucoes)->toBe(1257);
});

it('toda tarefa de Assembly do JSON tem um caso escondido para cada teste, e nenhum caso sobra', function () {
    $ids = [];
    foreach (tarefasDeAssembly() as $tarefa) {
        expect($tarefa->etapas)->toHaveCount(3);
        foreach ($tarefa->etapas as $etapa) {
            foreach ($etapa['testes'] as $teste) {
                $ids[] = $teste['id'];
            }
        }
    }

    expect($ids)->toHaveCount(49)
        ->and(array_diff($ids, array_keys(CatalogoDeTestes::todos())))->toBe([])
        ->and(array_diff(array_keys(CatalogoDeTestes::todos()), $ids))->toBe([]);
});

it('a solução de referência passa em todos os testes escondidos, e o código inicial reprova em pelo menos um', function (string $id) {
    $tarefa = app(CatalogoDeTarefas::class)->tarefa($id);

    $rodar = function (string $fonte) use ($tarefa): array {
        $bancada = new Bancada(Parser::analisar($fonte));
        $falhas = [];
        foreach ($tarefa->etapas as $etapa) {
            foreach ($etapa['testes'] as $teste) {
                try {
                    (CatalogoDeTestes::caso($teste['id']))($bancada);
                } catch (TesteFalhou|ErroDoMontador $e) {
                    $falhas[$teste['id']] = $e->getMessage();
                }
            }
        }

        return $falhas;
    };

    expect($rodar(solucao($id)))->toBe([])
        ->and($rodar($tarefa->code))->not->toBe([]);
})->with(['asm-1', 'asm-2', 'asm-3', 'asm-4', 'asm-5']);

it('o código inicial de cada tarefa (com a moldura do editor) monta e roda sem estourar o limite', function (string $id) {
    $tarefa = app(CatalogoDeTarefas::class)->tarefa($id);
    $e = (new Maquina(Montador::montar(Parser::analisar($tarefa->code))))->executar();

    expect($e->status)->not->toBe('interrompido');
})->with(['asm-1', 'asm-2', 'asm-3', 'asm-4', 'asm-5']);

it('o fonte do código inicial aponta as linhas como o jogador as vê', function () {
    $tarefa = app(CatalogoDeTarefas::class)->tarefa('asm-4');
    $linhas = Lexer::analisar($tarefa->code);

    expect($linhas[0]->numero)->toBe(1)->and(end($linhas)->numero)->toBe(22);
});

it('as mensagens dos testes escondidos nunca citam os valores esperados', function () {
    // Roda o código inicial de todas as tarefas e junta as mensagens: nenhuma pode ter 0xA5A5, nem números esperados.
    $mensagens = [];
    foreach (tarefasDeAssembly() as $tarefa) {
        $bancada = new Bancada(Parser::analisar($tarefa->code));
        foreach ($tarefa->etapas as $etapa) {
            foreach ($etapa['testes'] as $teste) {
                try {
                    (CatalogoDeTestes::caso($teste['id']))($bancada);
                } catch (TesteFalhou|ErroDoMontador $e) {
                    $mensagens[] = $e->getMessage();
                }
            }
        }
    }

    expect($mensagens)->not->toBeEmpty();
    foreach ($mensagens as $m) {
        expect($m)->not->toMatch('/A5A5|42405|0x|[0-9A-F]{4}H|\d{3,}\b(?! instruções)/i');
    }
});
