<?php

use App\Montador\ErroDeMontagem;
use App\Montador\Lexer;

function tokensDe(string $linha): array
{
    return array_map(fn ($t) => [$t->tipo, $t->valor], Lexer::analisar($linha)[0]->tokens);
}

it('separa rótulo, instrução e operandos em maiúsculas', function () {
    expect(tokensDe('inicio: mov ax, [si+2]'))->toBe([
        ['id', 'INICIO'], ['op', ':'], ['id', 'MOV'], ['id', 'AX'], ['op', ','],
        ['op', '['], ['id', 'SI'], ['op', '+'], ['num', 2], ['op', ']'],
    ]);
});

it('entende decimal, hexadecimal, binário e letras', function () {
    expect(tokensDe('DW 10, 0FFFFH, 1Ah, 101b, 20d, \'0\''))->toBe([
        ['id', 'DW'], ['num', 10], ['op', ','], ['num', 0xFFFF], ['op', ','], ['num', 0x1A], ['op', ','],
        ['num', 5], ['op', ','], ['num', 20], ['op', ','], ['str', '0'],
    ]);
});

it('não confunde ponto e vírgula dentro de texto com comentário', function () {
    expect(tokensDe("DB ';', \"a;b\" ; comentário"))->toBe([['id', 'DB'], ['str', ';'], ['op', ','], ['str', 'a;b']]);
    expect(tokensDe("DB 'it''s'"))->toBe([['id', 'DB'], ['str', "it's"]]);
});

it('ignora linhas vazias e comentários', function () {
    expect(Lexer::analisar("\n   ; só comentário\n\nNOP\n"))->toHaveCount(1);
});

it('tira a moldura do editor de época e usa o número de linha que o jogador vê', function () {
    $fonte = "A>EDLIN HELLO.ASM\n*L\n       1:*DADOS   SEGMENT\n      12: INICIO: NOP\n*E\nA>_";
    $linhas = Lexer::analisar($fonte);

    expect($linhas)->toHaveCount(2)
        ->and($linhas[0]->numero)->toBe(1)
        ->and($linhas[1]->numero)->toBe(12)
        ->and($linhas[1]->tokens[0]->valor)->toBe('INICIO');
});

it('aponta a linha nos erros', function (string $fonte, string $trecho, int $linha) {
    try {
        Lexer::analisar($fonte);
        $this->fail('deveria errar');
    } catch (ErroDeMontagem $e) {
        expect($e->getMessage())->toContain($trecho)->and($e->linha)->toBe($linha);
    }
})->with([
    'texto aberto' => ["NOP\nDB 'abc", 'aspas', 2],
    'caractere estranho' => ["NOP\nNOP\nMOV AX, #1", 'Caractere', 3],
    'número inválido' => ['MOV AX, 12XYZ', 'Número inválido', 1],
    'hex sem H' => ['MOV AX, 0FFFF', 'Número inválido', 1],
]);

it('recusa fonte gigante', function () {
    Lexer::analisar(str_repeat("NOP\n", 40_000));
})->throws(ErroDeMontagem::class, 'grande demais');
