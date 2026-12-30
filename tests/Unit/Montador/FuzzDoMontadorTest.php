<?php

use App\Montador\ErroDoMontador;
use App\Montador\Lexer;
use App\Montador\Maquina;
use App\Montador\Montador;
use App\Montador\Parser;

/**
 * Fuzz com semente fixa: o Lexer (e o resto da cadeia) recebe lixo, e o único desfecho aceito é uma lista de
 * linhas ou um `ErroDoMontador` em português. Qualquer outra exceção (TypeError, ValueError, DivisionByZeroError,
 * erro de regex, estouro de memória) é bug. A semente é fixa: a falha se repete em qualquer máquina.
 */
const FUZZ_SEMENTE = 20261229;

/** Pedaços que o Lexer trata de forma especial: moldura do EDLIN, aspas, comentários, números, quebras de linha. */
function fuzzPedacos(): array
{
    return ['MOV', 'AX', ',', ' ', "\t", "\n", "\r\n", "\r", ';', "'", '"', '(', ')', '[', ']', '+', '-', '*', '/', ':', '0FFH', '1Fh', '0b', '12:*', '   7:', 'A>', '*L', '*E',
        'A>_', 'DUP', 'DB', 'SEGMENT', 'ENDS', 'END', "\0", "\xFF", "\xC3", "\xE2\x82", '$', '\\', '??', '99999999999999999999', 'OFFSET', 'PTR', 'WORD', '.', '#', '<?php', '%', '@', '`'];
}

function fuzzFonte(int $minimo, int $maximo): string
{
    $pedacos = fuzzPedacos();
    $quantos = mt_rand($minimo, $maximo);
    $fonte = '';
    for ($i = 0; $i < $quantos; $i++) {
        $fonte .= mt_rand(0, 9) === 0 ? chr(mt_rand(0, 255)) : $pedacos[mt_rand(0, count($pedacos) - 1)];
    }

    return $fonte;
}

it('Lexer: 600 entradas aleatórias viram linhas ou erro do montador, nunca exceção solta', function () {
    mt_srand(FUZZ_SEMENTE);
    $erros = 0;
    $lidas = 0;

    for ($i = 0; $i < 600; $i++) {
        $fonte = fuzzFonte(0, 60);
        try {
            $linhas = Lexer::analisar($fonte);
            expect($linhas)->toBeArray();
            $lidas++;
        } catch (ErroDoMontador $e) {
            expect($e->getMessage())->not->toBe('');
            $erros++;
        }
    }

    // O gerador precisa exercitar os dois caminhos, senão o teste não prova nada.
    expect($lidas)->toBeGreaterThan(50)->and($erros)->toBeGreaterThan(0);
});

it('Lexer: bytes puros e mutações de um programa válido também só dão linhas ou erro do montador', function () {
    mt_srand(FUZZ_SEMENTE + 1);
    $base = "DADOS SEGMENT\nX DB 5 DUP (1), 'oi', \$\nDADOS ENDS\nCODIGO SEGMENT\n  12:*MOV AX, 0FFH ; comentário\nA>EDLIN HELLO.ASM\nCODIGO ENDS\n END";

    for ($i = 0; $i < 400; $i++) {
        $fonte = $base;
        if ($i % 2 === 0) {
            $fonte = '';
            for ($k = mt_rand(0, 200); $k > 0; $k--) {
                $fonte .= chr(mt_rand(0, 255));
            }
        } else {
            for ($k = mt_rand(1, 8); $k > 0; $k--) {
                $pos = mt_rand(0, strlen($fonte));
                $fonte = substr($fonte, 0, $pos).chr(mt_rand(0, 255)).substr($fonte, mt_rand(0, 1) === 0 ? $pos : min(strlen($fonte), $pos + 1));
            }
        }
        try {
            expect(Lexer::analisar($fonte))->toBeArray();
        } catch (ErroDoMontador $e) {
            expect($e->getMessage())->not->toBe('');
        }
    }
});

it('a cadeia inteira (analisar, montar e rodar) com lixo: só erro do montador, com tempo limitado', function () {
    mt_srand(FUZZ_SEMENTE + 2);
    $inicio = microtime(true);

    for ($i = 0; $i < 150; $i++) {
        $fonte = "A SEGMENT\n".fuzzFonte(1, 40)."\nA ENDS\n END";
        try {
            $e = (new Maquina(Montador::montar(Parser::analisar($fonte))))->executar();
            expect($e->status)->toBeIn(['concluido', 'erro', 'interrompido']);
        } catch (ErroDoMontador $e) {
            expect($e->getMessage())->not->toBe('');
        }
    }

    expect(microtime(true) - $inicio)->toBeLessThan(60.0);
});

it('a semente é fixa: duas rodadas geram a mesma sequência', function () {
    mt_srand(FUZZ_SEMENTE);
    $a = [fuzzFonte(5, 30), fuzzFonte(5, 30)];
    mt_srand(FUZZ_SEMENTE);
    $b = [fuzzFonte(5, 30), fuzzFonte(5, 30)];

    expect($a)->toBe($b);
});
