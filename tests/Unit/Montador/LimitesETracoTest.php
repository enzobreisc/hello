<?php

use App\Montador\ErroDeMontagem;
use App\Montador\Maquina;
use App\Montador\Montador;
use App\Montador\Parser;
use App\Montador\Traco;

it('um laço infinito para em 10 mil instruções', function () {
    $e = asm("VOLTA: INC AX\nJMP VOLTA");

    expect($e->status)->toBe('interrompido')
        ->and($e->instrucoes)->toBe(10_000)
        ->and($e->traco->passos)->toHaveCount(10_000)
        ->and($e->traco->paraArray()['mensagem'])->toContain('10.000 instruções');
});

it('um programa que termina exatamente na instrução 10000 não é interrompido', function () {
    $e = asm("MOV CX, 4999\nVOLTA: NOP\nLOOP VOLTA\nNOP", limite: 10_000);

    expect($e->status)->toBe('concluido')->and($e->instrucoes)->toBe(10_000);
});

it('o limite é configurável por máquina', function () {
    expect(asm('VOLTA: JMP VOLTA', limite: 50)->instrucoes)->toBe(50);
});

it('recursão sem fim estoura a pilha antes de passar dos 64 KB', function () {
    $e = asm('QUEDA: CALL QUEDA', limite: 100_000);

    expect($e->status)->toBe('erro')
        ->and($e->erro->getMessage())->toContain('pilha estourou')
        ->and($e->instrucoes)->toBe(32_767);
});

it('a pilha não passa por cima dos dados', function () {
    $e = asm("QUEDA: PUSH AX\nJMP QUEDA", 'BLOCO DB 60000 DUP (1)');

    expect($e->status)->toBe('erro')->and($e->erro->getMessage())->toContain('pilha estourou')
        ->and($e->byte(59999))->toBe(1);
});

it('os dados cabem em 64 KB', function () {
    $e = asm('NOP', 'BLOCO DB 65536 DUP (1)');
    expect($e->concluiu())->toBeTrue();

    asm('NOP', 'BLOCO DB 65537 DUP (1)');
})->throws(ErroDeMontagem::class, '64 KB');

it('o endereço dá a volta nos 64 KB', function () {
    $e = asm("MOV SI, 0FFFFH\nMOV AX, [SI]\nMOV BYTE PTR [SI+1], 7", 'V DB 5');

    expect($e->byte(0))->toBe(7)->and($e->reg('AX'))->toBe(0x0500);
});

it('o traço tem o formato documentado', function () {
    $e = asm("MOV AX, 5\nPUSH AX\nMOV DL, 'A'\nMOV AH, 2\nINT 21H\nPOP BX\nMOV V, BX", 'V DW 0');
    $t = $e->traco->paraArray();

    expect($t)->toHaveKeys(['versao', 'status', 'encerramento', 'mensagem', 'erro', 'limites', 'instrucoes', 'simbolos', 'inicial', 'passos', 'final'])
        ->and($t['versao'])->toBe(Traco::VERSAO)
        ->and($t['status'])->toBe('concluido')
        ->and($t['encerramento'])->toBe('fim_do_codigo')
        ->and($t['limites'])->toBe(['instrucoes' => 10_000, 'memoria' => 65_536])
        ->and($t['instrucoes'][0])->toBe(['ip' => 0, 'linha' => 7, 'texto' => 'MOV AX, 5'])
        ->and($t['inicial']['registradores']['AX'])->toBe(0)
        ->and($t['inicial']['memoria'])->toBe(['inicio' => 0, 'bytes' => [0, 0]])
        ->and($t['passos'])->toHaveCount(7)
        ->and($t['passos'][0])->toBe(['n' => 1, 'ip' => 0, 'linha' => 7, 'registradores' => ['AX' => [0, 5]]])
        ->and($t['passos'][1]['registradores']['SP'])->toBe([0, 0xFFFE])
        ->and($t['passos'][1]['pilha'])->toBe([['op' => 'empilhar', 'endereco' => 0xFFFE, 'antes' => 0, 'valor' => 5]])
        ->and($t['passos'][4]['saida'])->toBe('A')
        ->and($t['passos'][5]['pilha'])->toBe([['op' => 'desempilhar', 'endereco' => 0xFFFE, 'valor' => 5]])
        ->and($t['passos'][6]['memoria'])->toBe([['endereco' => 0, 'antes' => 0, 'depois' => 5], ['endereco' => 1, 'antes' => 0, 'depois' => 0]])
        ->and($t['simbolos']['dados']->V)->toBe(['endereco' => 0, 'tam' => 2, 'bytes' => 2])
        ->and($t['simbolos']['rotulos']->INICIO)->toBe(0)
        ->and($t['final']['saida'])->toBe('A')
        ->and($t['final']['instrucoes'])->toBe(7)
        ->and($t['final']['registradores']['BX'])->toBe(5);
});

it('o traço reproduz a execução para frente e para trás sem o servidor', function () {
    $e = asm("MOV AX, 3\nMOV CX, 3\nSOMA: ADD AX, AX\nPUSH AX\nINC BX\nCMP BX, 2\nLOOP SOMA\nPOP DX\nMOV V, DX\nMOV DL, 'z'\nMOV AH, 2\nINT 21H", 'V DW 0');
    $t = $e->traco->paraArray();

    $reg = $t['inicial']['registradores'];
    $flags = $t['inicial']['flags'];
    $mem = $t['inicial']['memoria']['bytes'];
    $saida = '';
    foreach ($t['passos'] as $p) {
        foreach ($p['registradores'] ?? [] as $nome => [$antes, $depois]) {
            expect($reg[$nome])->toBe($antes);
            $reg[$nome] = $depois;
        }
        foreach ($p['flags'] ?? [] as $nome => [$antes, $depois]) {
            expect($flags[$nome])->toBe($antes);
            $flags[$nome] = $depois;
        }
        foreach ($p['memoria'] ?? [] as $w) {
            expect($mem[$w['endereco']] ?? 0)->toBe($w['antes']);
            $mem[$w['endereco']] = $w['depois'];
        }
        $saida .= $p['saida'] ?? '';
    }
    expect($reg)->toBe($t['final']['registradores'])->and($flags)->toBe($t['final']['flags'])->and($saida)->toBe($t['final']['saida']);

    // E para trás: desfaz os passos do último ao primeiro e volta ao estado inicial.
    foreach (array_reverse($t['passos']) as $p) {
        foreach ($p['registradores'] ?? [] as $nome => [$antes]) {
            $reg[$nome] = $antes;
        }
    }
    expect($reg)->toBe($t['inicial']['registradores']);
});

it('o traço de um erro leva o erro e os passos até ele', function () {
    $t = asm("MOV AX, 1\nXOR BX, BX\nDIV BX")->traco->paraArray();

    expect($t['status'])->toBe('erro')
        ->and($t['erro'])->toBe(['linha' => 9, 'mensagem' => 'Divisão por zero.'])
        ->and($t['passos'])->toHaveCount(2)
        ->and($t['encerramento'])->toBeNull();
});

it('o traço de um erro de montagem não tem passos', function () {
    try {
        Montador::montar(Parser::analisar("A SEGMENT\n  FOO AX\nA ENDS\n END"));
    } catch (ErroDeMontagem $e) {
        $t = Traco::deErroDeMontagem($e);
    }

    expect($t['status'])->toBe('erro_de_montagem')->and($t['erro']['linha'])->toBe(2)->and($t['passos'])->toBe([])
        ->and(json_encode($t))->toBeString();
});

it('o traço vira JSON válido mesmo com saída acentuada do DOS', function () {
    $e = asm("MOV DL, 87H\nMOV AH, 2\nINT 21H");
    $json = json_encode($e->traco->paraArray(), JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);

    expect($e->saida)->toBe("\x87")->and($json)->toContain('ç');
});

it('memória e pilha usam a mesma máquina: chamarRotina roda uma rotina até o RET dela', function () {
    $fonte = asmFonte("DOBRA PROC NEAR\nADD AX, AX\nRET\nDOBRA ENDP\nNOP");
    $m = new Maquina(Montador::montar(Parser::analisar($fonte)));
    $e = $m->chamarRotina('DOBRA', ['AX' => 21]);

    expect($e->reg('AX'))->toBe(42)->and($e->encerramento)->toBe('retorno_da_rotina')->and($e->instrucoes)->toBe(2)->and($e->reg('SP'))->toBe(0);
});
