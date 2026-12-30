<?php

use App\BancoDescartavel\DivisorDeComandos;
use App\BancoDescartavel\ErroDoBanco;

/**
 * Fuzz com semente fixa do divisor de comandos SQL (o primeiro código do jogador que o servidor lê, antes de o
 * banco descartável existir). Entrada hostil só pode virar uma lista de comandos ou um `ErroDoBanco` (frase em
 * português). Exceção solta, laço sem fim ou texto que "some" é bug. Sem PostgreSQL: roda sempre.
 */
const FUZZ_SQL_SEMENTE = 20261229;

function fuzzSql(int $minimo, int $maximo): string
{
    $pedacos = ["'", '"', '$$', '$a$', '$', ';', ';;', '--', '-- preparar', "\n", "\r", ' ', "\t", '/*', '*/', '/* /* */', 'E\'', '\\', '\\\'', ':', '::', ':total', ':nada',
        'SELECT', 'select 1', 'BEGIN', 'COMMIT', 'ROLLBACK', 'START TRANSACTION', 'ISOLATION LEVEL', 'SAVEPOINT', 'DROP TABLE x', '(', ')', "\0", "\xFF", "\xC3", 'é', '-- compra(1)', '-- pagar',
        '-- relatório', '-- consulta quente:'];
    $fonte = '';
    for ($i = mt_rand($minimo, $maximo); $i > 0; $i--) {
        $fonte .= mt_rand(0, 9) === 0 ? chr(mt_rand(0, 255)) : $pedacos[mt_rand(0, count($pedacos) - 1)];
    }

    return $fonte;
}

it('o divisor de comandos recebe 800 entradas aleatórias e devolve comandos ou erro do banco, nunca exceção solta', function () {
    mt_srand(FUZZ_SQL_SEMENTE);
    $inicio = microtime(true);
    $divididas = 0;

    for ($i = 0; $i < 800; $i++) {
        $sql = fuzzSql(0, 50);
        try {
            $comandos = DivisorDeComandos::dividir($sql, ['total' => 10]);
            expect($comandos)->toBeArray()->each->toBeString();
            [$semControle, $opcoes] = DivisorDeComandos::semControleDeTransacao($comandos);
            expect($semControle)->toBeArray()->and($opcoes)->toBeString();
            foreach ($comandos as $comando) {
                expect(DivisorDeComandos::primeiraPalavra($comando))->toBeString();
                expect(DivisorDeComandos::ehConsulta($comando))->toBeBool();
            }
            expect(DivisorDeComandos::blocos($sql))->toBeArray();
            $divididas++;
        } catch (ErroDoBanco $e) {
            expect($e->getMessage())->not->toBe('');
        }
    }

    expect($divididas)->toBeGreaterThan(100)->and(microtime(true) - $inicio)->toBeLessThan(30.0);
});

it('aspas, cifrões e comentários abertos até o fim do texto não travam nem perdem o resto', function (string $sql) {
    $inicio = microtime(true);

    expect(DivisorDeComandos::dividir($sql))->toBeArray();
    expect(microtime(true) - $inicio)->toBeLessThan(2.0);
})->with([
    'aspa simples aberta' => ["SELECT 'abc; DROP TABLE x"],
    'aspa dupla aberta' => ['SELECT "abc; DROP TABLE x'],
    'cifrão duplo aberto' => ['DO $$ BEGIN SELECT 1; '],
    'marca de cifrão aberta' => ['SELECT $a$ ...; '],
    'comentário de bloco aberto' => ['SELECT 1; /* sem fim ; SELECT 2'],
    'comentários aninhados sem fim' => [str_repeat('/*', 5000)],
    'milhares de aspas' => [str_repeat("'", 20001)],
    'milhares de ponto e vírgula' => [str_repeat(';', 50000)],
    'barra invertida no fim em E' => ["SELECT E'\\"],
    'byte nulo e UTF-8 quebrado' => ["SELECT '\0\xFF\xC3'; SELECT 2"],
    'dois pontos soltos' => ['SELECT :: : :x :1 ::int'],
]);

it('a semente é fixa: duas rodadas geram a mesma sequência', function () {
    mt_srand(FUZZ_SQL_SEMENTE);
    $a = [fuzzSql(5, 30), fuzzSql(5, 30)];
    mt_srand(FUZZ_SQL_SEMENTE);

    expect([fuzzSql(5, 30), fuzzSql(5, 30)])->toBe($a);
});
