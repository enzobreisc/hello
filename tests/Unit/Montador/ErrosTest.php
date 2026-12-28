<?php

use App\Montador\Afirma;
use App\Montador\Bancada;
use App\Montador\ErroDeExecucao;
use App\Montador\ErroDeMontagem;
use App\Montador\ErroDoMontador;
use App\Montador\Execucao;
use App\Montador\Maquina;
use App\Montador\Montador;
use App\Montador\Parser;
use App\Montador\TesteFalhou;

function erroDeExecucao(string $corpo, string $dados = ''): ErroDoMontador
{
    $e = asm($corpo, $dados);
    expect($e->status)->toBe('erro');

    return $e->erro;
}

it('erros de montagem dizem a linha e o motivo em português', function (string $fonte, string $trecho, int $linha) {
    try {
        Montador::montar(Parser::analisar($fonte));
        $this->fail('deveria errar');
    } catch (ErroDeMontagem $e) {
        expect($e->getMessage())->toContain($trecho)
            ->and($e->linha)->toBe($linha)
            ->and($e->textoParaJogador())->toStartWith("Linha {$linha}:");
    }
})->with([
    'instrução fora do conjunto' => [asmFonte("NOP\nSUB AX, 1"), 'SUB não é suportada', 8],
    'rótulo que não existe' => [asmFonte("NOP\nJMP LONGE"), 'LONGE não foi definido', 8],
    'nome repetido' => [asmFonte("A: NOP\nA: NOP"), 'já foi definido na linha 7', 8],
    'nome reservado' => [asmFonte('AX: NOP'), 'reservado', 7],
    'operandos demais' => [asmFonte('MOV AX, 1, 2'), 'precisa de 2 operandos', 7],
    'falta operando' => [asmFonte('INC'), 'precisa de 1 operando', 7],
    'tamanhos diferentes' => [asmFonte('MOV AX, BL'), 'tamanhos diferentes', 7],
    'memória com memória' => [asmFonte('MOV A, B', "A DW 1\nB DW 2"), 'duas posições de memória', 8],
    'tamanho ambíguo' => [asmFonte('MOV [SI], 0'), 'BYTE PTR ou WORD PTR', 7],
    'constante grande demais' => [asmFonte('MOV AL, 300'), 'não cabe em um byte', 7],
    'constante em registrador de segmento' => [asmFonte('MOV DS, 5'), 'carregue em AX', 7],
    'destino constante' => [asmFonte('MOV 5, AX'), 'destino', 7],
    'nome não definido' => [asmFonte('MOV AX, NADA'), 'NADA não foi definido', 7],
    'endereçamento inválido' => [asmFonte('MOV AL, [SI+DI]'), 'Endereçamento inválido', 7],
    'registrador em expressão' => [asmFonte('MOV AX, 1+BX'), 'registrador', 7],
    'INT que não é 21H' => [asmFonte('INT 10H'), 'Só a INT 21H', 7],
    'push de 8 bits' => [asmFonte('PUSH AL'), '16 bits', 7],
    'parêntese aberto' => [asmFonte('MOV AX, (1+2'), 'Parêntese', 7],
    'divisão por zero em constante' => [asmFonte('MOV AX, 1/0'), 'zero', 7],
    'dados em dois segmentos' => ["A SEGMENT\nX DB 1\nA ENDS\nB SEGMENT\nY DB 2\nB ENDS\n END", 'Só um segmento', 5],
    'dados fora de segmento' => ["X DB 1\n END", 'dentro de um SEGMENT', 1],
    'ENDS que não combina' => ["A SEGMENT\nB ENDS\n END", 'não combina', 2],
    'segmento sem fechar' => ["A SEGMENT\n END", 'Falta ENDS', 2],
    'END com rótulo de dado' => ["A SEGMENT\nX DB 1\nA ENDS\n END X", 'não é um rótulo de código', 4],
    'EQU circular' => [asmFonte('MOV AX, A', "A EQU B\nB EQU A"), 'depende dele mesmo', 2],
    'DUP gigante' => [asmFonte('NOP', 'X DB 70000 DUP (0)'), '64 KB', 2],
    'DW com texto grande' => [asmFonte('NOP', "X DW 'abcdef'"), 'DW', 2],
    'salto para dado' => [asmFonte('JMP V', 'V DB 1'), 'não é um rótulo de código', 7],
]);

it('falta o END', function () {
    Parser::analisar("A SEGMENT\nA ENDS");
})->throws(ErroDeMontagem::class, 'Falta a diretiva END');

it('erros em tempo de execução apontam a linha da instrução', function (string $corpo, string $trecho) {
    $erro = erroDeExecucao($corpo);

    expect($erro)->toBeInstanceOf(ErroDeExecucao::class)->and($erro->getMessage())->toContain($trecho);
})->with([
    'divisão por zero' => ["XOR BX, BX\nMOV AX, 5\nDIV BX", 'Divisão por zero'],
    'quociente não cabe, DX sujo' => ["MOV DX, 0A5A5H\nMOV AX, 1\nMOV BX, 10\nDIV BX", 'zerar DX'],
    'quociente de 8 bits não cabe' => ["MOV AX, 1000\nMOV BL, 2\nDIV BL", 'AL'],
    'POP com a pilha vazia' => ['POP AX', 'pilha está vazia'],
    'RET sem CALL' => ['RET', 'pilha está vazia'],
    'função da INT 21H desconhecida' => ["MOV AH, 1\nINT 21H", 'não é suportada'],
    'RET para lugar nenhum' => ["MOV AX, 999\nPUSH AX\nRET", 'não é de código'],
    'texto sem cifrão' => ["MOV AH, 9\nMOV DX, 0\nINT 21H", 'não achou'],
]);

it('a linha do erro de execução é a da instrução', function () {
    $e = asm("NOP\nXOR BX, BX\nDIV BX");

    expect($e->erro->linha)->toBe(9)->and($e->erro->textoParaJogador())->toStartWith('Linha 9:');
});

it('um programa que roda sem erro devolve concluído', function () {
    expect(asm('NOP')->status)->toBe('concluido');
});

describe('mensagens dos testes escondidos de Assembly', function () {
    function execucaoComAx(int $ax, int $instrucoes = 3): Execucao
    {
        $imagem = Montador::montar(Parser::analisar("CODIGO SEGMENT\nINICIO: MOV AX, {$ax}\nCODIGO ENDS\n END INICIO"));

        return (new Maquina($imagem, ['AX' => $ax]))->executar();
    }

    it('registrador errado: diz qual, sem revelar o valor esperado nem o obtido', function () {
        $e = execucaoComAx(0x00AB);

        try {
            Afirma::registradores($e, ['AX' => 0x0036]);
            $falhou = null;
        } catch (TesteFalhou $f) {
            $falhou = $f->getMessage();
        }

        expect($falhou)->toBe('AX não terminou com o valor esperado.')
            ->and($falhou)->not->toContain('0036')->not->toContain('54')->not->toContain('00AB')->not->toContain('171');
    });

    it('registrador que o programa nem tocou: avisa, porque o valor sujo do teste não é dado escondido', function () {
        $e = execucaoComAx(Bancada::SUJO);

        expect(fn () => Afirma::registradores($e, ['AX' => 0x0036]))
            ->toThrow(TesteFalhou::class, 'O programa não chegou a mudar AX');
    });

    it('instruções demais: diz quantas foram usadas e qual é o limite', function () {
        $e = execucaoComAx(1);

        expect(fn () => Afirma::instrucoesAte($e, 0))
            ->toThrow(TesteFalhou::class, "usou {$e->instrucoes} e o limite é 0");
    });
});
