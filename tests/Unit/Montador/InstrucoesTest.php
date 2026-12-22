<?php

use App\Montador\Maquina;
use App\Montador\Montador;
use App\Montador\Parser;

// Um teste por instrução e por diretiva.

it('MOV copia constante, registrador, metades de 8 bits e memória', function () {
    $e = asm("MOV AX, 1234H\nMOV BX, AX\nMOV CL, 5\nMOV CH, 7\nMOV DX, VALOR\nMOV SI, OFFSET VALOR\nMOV WORD PTR [SI], 99\nMOV DI, [SI]", 'VALOR DW 4660');

    expect($e->reg('AX'))->toBe(0x1234)
        ->and($e->reg('BX'))->toBe(0x1234)
        ->and($e->reg('CX'))->toBe(0x0705)
        ->and($e->reg('DX'))->toBe(4660)
        ->and($e->palavra(0))->toBe(99)
        ->and($e->reg('DI'))->toBe(99);
});

it('MOV carrega registrador de segmento por um registrador', function () {
    $e = asm("MOV AX, DADOS\nMOV DS, AX\nMOV BX, DS");

    expect($e->reg('DS'))->toBe(0x0915)->and($e->reg('BX'))->toBe(0x0915);
});

it('XCHG troca registradores e registrador com memória', function () {
    $e = asm("MOV AX, 1\nMOV BX, 2\nXCHG AX, BX\nMOV SI, OFFSET B\nMOV CL, 9\nXCHG CL, [SI]", 'B DB 7');

    expect($e->reg('AX'))->toBe(2)->and($e->reg('BX'))->toBe(1)->and($e->reg('CL'))->toBe(7)->and($e->byte(0))->toBe(9);
});

it('ADD soma e acende CF, ZF, SF e OF', function () {
    $e = asm("MOV AX, 0FFFFH\nADD AX, 1");
    expect($e->reg('AX'))->toBe(0)->and($e->flags['CF'])->toBe(1)->and($e->flags['ZF'])->toBe(1);

    $e = asm("MOV AX, 7FFFH\nADD AX, 1");
    expect($e->reg('AX'))->toBe(0x8000)->and($e->flags['OF'])->toBe(1)->and($e->flags['SF'])->toBe(1)->and($e->flags['CF'])->toBe(0);

    $e = asm("MOV AL, 200\nADD AL, 100");
    expect($e->reg('AL'))->toBe(44)->and($e->flags['CF'])->toBe(1);
});

it('ADD aceita constante negativa e soma na memória', function () {
    $e = asm("MOV AX, 10\nADD AX, -3\nADD V, 5", 'V DW 100');

    expect($e->reg('AX'))->toBe(7)->and($e->palavra(0))->toBe(105);
});

it('INC soma 1 sem mexer em CF', function () {
    $e = asm("MOV AX, 0FFFFH\nADD AX, 1\nINC BX\nINC CX");
    expect($e->flags['CF'])->toBe(1)->and($e->reg('BX'))->toBe(1)->and($e->reg('CX'))->toBe(1);

    $e = asm("MOV AX, 0FFFFH\nINC AX");
    expect($e->reg('AX'))->toBe(0)->and($e->flags['ZF'])->toBe(1)->and($e->flags['CF'])->toBe(0);

    $e = asm('INC BYTE PTR V', 'V DB 127');
    expect($e->byte(0))->toBe(128)->and($e->flags['OF'])->toBe(1);
});

it('DEC tira 1 sem mexer em CF', function () {
    $e = asm("MOV AX, 0FFFFH\nADD AX, 1\nDEC CX");
    expect($e->flags['CF'])->toBe(1)->and($e->reg('CX'))->toBe(0xFFFF);

    $e = asm('DEC BYTE PTR V', 'V DB 0');
    expect($e->byte(0))->toBe(0xFF)->and($e->flags['SF'])->toBe(1);

    $e = asm("MOV AX, 1\nDEC AX");
    expect($e->reg('AX'))->toBe(0)->and($e->flags['ZF'])->toBe(1);
});

it('MUL de 16 bits preenche DX:AX e CF', function () {
    $e = asm("MOV AX, 300\nMOV BX, 300\nMUL BX");
    expect($e->reg('AX'))->toBe(0x5F90)->and($e->reg('DX'))->toBe(1)->and($e->flags['CF'])->toBe(1)->and($e->flags['OF'])->toBe(1);

    $e = asm("MOV AX, 3\nMOV BX, 4\nMUL BX");
    expect($e->reg('AX'))->toBe(12)->and($e->reg('DX'))->toBe(0)->and($e->flags['CF'])->toBe(0);
});

it('MUL de 8 bits usa AL e devolve em AX', function () {
    $e = asm("MOV AL, 10\nMOV BL, 20\nMUL BL");

    expect($e->reg('AX'))->toBe(200)->and($e->flags['CF'])->toBe(0);
});

it('DIV de 16 bits divide DX:AX e dá resto em DX', function () {
    $e = asm("MOV DX, 0\nMOV AX, 100\nMOV BX, 7\nDIV BX");
    expect($e->reg('AX'))->toBe(14)->and($e->reg('DX'))->toBe(2);

    $e = asm("MOV DX, 1\nMOV AX, 0\nMOV BX, 2\nDIV BX");
    expect($e->reg('AX'))->toBe(0x8000)->and($e->reg('DX'))->toBe(0);
});

it('DIV de 8 bits divide AX: quociente em AL e resto em AH', function () {
    $e = asm("MOV AX, 100\nMOV BL, 7\nDIV BL");

    expect($e->reg('AL'))->toBe(14)->and($e->reg('AH'))->toBe(2);
});

it('XOR zera, inverte e limpa CF e OF', function () {
    $e = asm("MOV AX, 0FFFFH\nADD AX, 1\nXOR AX, AX");
    expect($e->reg('AX'))->toBe(0)->and($e->flags['ZF'])->toBe(1)->and($e->flags['CF'])->toBe(0);

    $e = asm("MOV AX, 0F83FH\nXOR AX, 0FFFFH\nINC AX");
    expect($e->reg('AX'))->toBe(1985);
});

it('OR liga bits e dá ZF quando tudo é zero', function () {
    $e = asm("MOV AL, 0F0H\nOR AL, 0FH");
    expect($e->reg('AL'))->toBe(0xFF)->and($e->flags['SF'])->toBe(1)->and($e->flags['ZF'])->toBe(0);

    $e = asm("XOR AX, AX\nOR AX, AX");
    expect($e->flags['ZF'])->toBe(1)->and($e->flags['PF'])->toBe(1);
});

it('CMP compara sem gravar e acende CF, ZF e SF', function () {
    $e = asm("MOV AX, 5\nCMP AX, 5");
    expect($e->reg('AX'))->toBe(5)->and($e->flags['ZF'])->toBe(1)->and($e->flags['CF'])->toBe(0);

    $e = asm("MOV AX, 3\nCMP AX, 5");
    expect($e->flags['CF'])->toBe(1)->and($e->flags['SF'])->toBe(1)->and($e->flags['ZF'])->toBe(0);

    $e = asm('CMP SINAL, 0', 'SINAL DB 0');
    expect($e->flags['ZF'])->toBe(1);
});

it('NOP só gasta uma instrução', function () {
    $e = asm('NOP');

    expect($e->instrucoes)->toBe(1)->and($e->reg('AX'))->toBe(0);
});

it('os saltos condicionais seguem as flags', function (string $salto, int $a, int $b, bool $salta) {
    $e = asm("MOV AX, {$a}\nMOV CX, {$b}\nCMP AX, CX\nMOV BX, 0\n{$salto} PULOU\nJMP FIM\nPULOU: MOV BX, 1\nFIM: NOP");

    expect($e->reg('BX'))->toBe($salta ? 1 : 0);
})->with([
    'JE igual' => ['JE', 5, 5, true],
    'JE diferente' => ['JE', 5, 6, false],
    'JZ' => ['JZ', 5, 5, true],
    'JNE' => ['JNE', 5, 6, true],
    'JNZ' => ['JNZ', 5, 5, false],
    'JB menor' => ['JB', 3, 5, true],
    'JB maior' => ['JB', 7, 5, false],
    'JC' => ['JC', 3, 5, true],
    'JNC' => ['JNC', 7, 5, true],
    'JAE igual' => ['JAE', 5, 5, true],
    'JAE menor' => ['JAE', 4, 5, false],
    'JBE igual' => ['JBE', 5, 5, true],
    'JBE maior' => ['JBE', 6, 5, false],
    'JA maior' => ['JA', 6, 5, true],
    'JA igual' => ['JA', 5, 5, false],
    'JA sem sinal: FFFFh é maior que 1' => ['JA', 0xFFFF, 1, true],
    'JL com sinal: FFFFh (-1) é menor que 1' => ['JL', 0xFFFF, 1, true],
    'JG com sinal' => ['JG', 1, 0xFFFF, true],
    'JLE' => ['JLE', 5, 5, true],
    'JGE' => ['JGE', 5, 6, false],
    'JS' => ['JS', 1, 2, true],
    'JNS' => ['JNS', 2, 1, true],
    'JO: -32768 menos 1 estoura' => ['JO', 0x8000, 1, true],
    'JNO' => ['JNO', 3, 1, true],
    'JP: 0 tem paridade par' => ['JP', 3, 3, true],
    'JNP' => ['JNP', 2, 1, true],
]);

it('JMP pula e JCXZ só pula com CX em zero', function () {
    $e = asm("JMP LA\nMOV AX, 1\nLA: XOR CX, CX\nJCXZ FIM\nMOV BX, 1\nFIM: NOP");
    expect($e->reg('AX'))->toBe(0)->and($e->reg('BX'))->toBe(0);

    $e = asm("MOV CX, 3\nMOV BX, 0\nJCXZ FIM\nMOV BX, 1\nFIM: NOP");
    expect($e->reg('BX'))->toBe(1);
});

it('LOOP repete CX vezes sem mexer nas flags e CX zero vira 65536 voltas', function () {
    $e = asm("XOR AX, AX\nMOV CX, 5\nSOMA: ADD AX, CX\nLOOP SOMA");
    expect($e->reg('AX'))->toBe(15)->and($e->reg('CX'))->toBe(0);

    $e = asm("XOR CX, CX\nVOLTA: LOOP VOLTA");
    expect($e->status)->toBe('interrompido');
});

it('PUSH empilha de 2 em 2 bytes a partir do topo', function () {
    $e = asm("MOV AX, 7\nPUSH AX\nPUSH AX");

    expect($e->reg('SP'))->toBe(0xFFFC)->and($e->palavra(0xFFFE))->toBe(7)->and($e->profundidadeDaPilha)->toBe(4);
});

it('POP desempilha na ordem inversa e devolve SP', function () {
    $e = asm("MOV AX, 1\nMOV BX, 2\nPUSH AX\nPUSH BX\nPOP AX\nPOP BX");

    expect($e->reg('AX'))->toBe(2)->and($e->reg('BX'))->toBe(1)->and($e->reg('SP'))->toBe(0);
});

it('CALL empilha o índice da próxima instrução e salta', function () {
    $e = asm("CALL LA\nMOV AX, 1\nJMP FIM\nLA: MOV BX, 2\nFIM: NOP");

    expect($e->reg('BX'))->toBe(2)->and($e->reg('AX'))->toBe(0)->and($e->reg('SP'))->toBe(0xFFFE)->and($e->palavra(0xFFFE))->toBe(1)
        ->and($e->chamadas)->toBe(['LA']);
});

it('RET volta para quem chamou e devolve SP', function () {
    $e = asm("MOV AX, 1\nCALL DOBRA\nCALL DOBRA\nJMP FIM\nDOBRA: ADD AX, AX\nRET\nFIM: NOP");

    expect($e->reg('AX'))->toBe(4)->and($e->reg('SP'))->toBe(0)->and($e->chamadas)->toBe(['DOBRA', 'DOBRA']);
});

it('INT 21H função 2 imprime uma letra por vez e 4CH encerra', function () {
    $e = asm("MOV DL, 'O'\nMOV AH, 2\nINT 21H\nMOV DL, 'K'\nINT 21H\nMOV AH, 4CH\nINT 21H\nMOV AX, 1");

    expect($e->saida)->toBe('OK')->and($e->encerramento)->toBe('int21_4c')->and($e->instrucoes)->toBe(7);
});

it('INT 21H função 9 imprime até o cifrão', function () {
    $e = asm("MOV AH, 9\nMOV DX, OFFSET MSG\nINT 21H", "MSG DB 'oi', 13, 10, '\$'");

    expect($e->saida)->toBe("oi\r\n");
});

it('SEGMENT e ENDS: os dados começam no endereço 0 e o nome do segmento vale como valor', function () {
    $e = asm("MOV AX, DADOS\nMOV BX, CODIGO", "A DB 1\nB DB 2");

    expect($e->reg('AX'))->toBe(0x0915)->and($e->reg('BX'))->toBe(0x0916)->and($e->enderecoDe('B'))->toBe(1);
});

it('PROC e ENDP são rótulos de rotina', function () {
    $fonte = "DADOS SEGMENT\nDADOS ENDS\nCODIGO SEGMENT\nUM PROC NEAR\n  MOV AX, 1\n  RET\nUM ENDP\nINICIO: CALL UM\nCODIGO ENDS\n END INICIO";
    $e = (new Maquina(Montador::montar(Parser::analisar($fonte))))->executar();

    expect($e->reg('AX'))->toBe(1)->and($e->instrucoes)->toBe(3);
});

it('DB aceita números, textos, ? e DUP', function () {
    $e = asm('NOP', "A DB 1, 'ab', 0FFH, ?\nB DB 3 DUP (7)\nE DB 2 DUP (1, 2 DUP (9))");

    expect($e->bytes(0, 5))->toBe("\x01ab\xFF\x00")
        ->and($e->enderecoDe('B'))->toBe(5)
        ->and($e->bytes(5, 3))->toBe("\x07\x07\x07")
        ->and($e->bytes($e->enderecoDe('E'), 6))->toBe("\x01\x09\x09\x01\x09\x09");
});

it('DW aceita palavras, negativos e endereços', function () {
    $e = asm('NOP', "A DB 1\nC DW 1000, -1\nD DW A, OFFSET C\nF DW ?");

    expect($e->palavra($e->enderecoDe('C')))->toBe(1000)
        ->and($e->palavra($e->enderecoDe('C') + 2))->toBe(0xFFFF)
        ->and($e->palavra($e->enderecoDe('D')))->toBe(0)
        ->and($e->palavra($e->enderecoDe('D') + 2))->toBe(1)
        ->and($e->palavra($e->enderecoDe('F')))->toBe(0);
});

it('EQU guarda constantes e calcula com $ (posição atual)', function () {
    $e = asm("MOV CX, N\nMOV DX, TAM\nMOV BX, DOBRO", "NUMS DW 1, 2, 3\nN EQU (\$-NUMS)/2\nTXT DB 'hello'\nTAM EQU \$-TXT\nDOBRO EQU N*2+1");

    expect($e->reg('CX'))->toBe(3)->and($e->reg('DX'))->toBe(5)->and($e->reg('BX'))->toBe(7);
});

it('ASSUME é aceito e não muda nada', function () {
    expect(asm('NOP')->concluiu())->toBeTrue();
});

it('END diz onde o programa começa', function () {
    $fonte = "DADOS SEGMENT\nDADOS ENDS\nCODIGO SEGMENT\nPULA: MOV AX, 1\nINICIO: MOV BX, 2\nCODIGO ENDS\n END INICIO";
    $e = (new Maquina(Montador::montar(Parser::analisar($fonte))))->executar();

    expect($e->reg('AX'))->toBe(0)->and($e->reg('BX'))->toBe(2);
});

it('aceita endereçamento com base, índice e deslocamento', function () {
    $e = asm("MOV SI, 1\nMOV BX, 2\nMOV AL, V[SI]\nMOV AH, [BX+SI+V]\nMOV CL, [V+SI+1]\nMOV DL, V+3", 'V DB 10, 20, 30, 40');

    expect($e->reg('AL'))->toBe(20)->and($e->reg('AH'))->toBe(40)->and($e->reg('CL'))->toBe(30)->and($e->reg('DL'))->toBe(40);
});
