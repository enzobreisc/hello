<?php

use App\Montador\ErroDoMontador;
use App\Montador\Maquina;
use App\Montador\Montador;
use App\Montador\Parser;

// O código do jogador é hostil. O módulo Montador só interpreta texto: nada de eval, shell ou arquivos.

it('o módulo Montador não usa eval, shell, arquivos, rede nem include', function () {
    $proibidas = [
        'eval', 'assert', 'exec', 'shell_exec', 'system', 'passthru', 'proc_open', 'popen', 'pcntl_exec', 'create_function',
        'file_get_contents', 'file_put_contents', 'fopen', 'fwrite', 'unlink', 'rename', 'copy', 'mkdir', 'rmdir', 'glob', 'scandir',
        'curl_init', 'fsockopen', 'stream_socket_client', 'include', 'include_once', 'require', 'require_once',
        'unserialize', 'call_user_func', 'call_user_func_array', 'preg_replace_callback_array', 'putenv', 'ini_set', 'set_time_limit',
    ];

    $arquivos = new RecursiveIteratorIterator(new RecursiveDirectoryIterator(base_path('app/Montador')));
    $vistos = 0;
    foreach ($arquivos as $arquivo) {
        if ($arquivo->getExtension() !== 'php') {
            continue;
        }
        $vistos++;
        foreach (token_get_all((string) file_get_contents($arquivo->getPathname())) as $token) {
            if (is_array($token) && in_array($token[0], [T_STRING, T_EVAL, T_INCLUDE, T_INCLUDE_ONCE, T_REQUIRE, T_REQUIRE_ONCE], true)
                && in_array(strtolower($token[1]), $proibidas, true)) {
                // T_STRING também pega nomes de método com o mesmo nome (->exec()): só chamadas soltas importam.
                $linha = (string) (file($arquivo->getPathname())[$token[2] - 1] ?? '');
                expect($linha)->not->toMatch('/(?<![>:\w$])'.preg_quote($token[1], '/').'\s*\(/i', $arquivo->getFilename().':'.$token[2]);
            }
        }
    }

    expect($vistos)->toBeGreaterThan(15);
});

it('entradas hostis viram erro em português, nunca exceção solta nem laço sem fim', function (string $fonte) {
    $inicio = microtime(true);

    try {
        $e = (new Maquina(Montador::montar(Parser::analisar($fonte))))->executar();
        expect($e->status)->toBeIn(['concluido', 'erro', 'interrompido']);
    } catch (ErroDoMontador $e) {
        expect($e->getMessage())->not->toBe('');
    }

    expect(microtime(true) - $inicio)->toBeLessThan(5.0);
})->with([
    'parênteses sem fim' => [asmFonte('MOV AX, '.str_repeat('(', 5000).'1'.str_repeat(')', 5000))],
    'multiplicação que estoura o inteiro do PHP' => [asmFonte('MOV AX, 0FFFFFFFFH*0FFFFFFFFH')],
    'número gigante' => [asmFonte('MOV AX, '.str_repeat('9', 40))],
    'hex gigante' => [asmFonte('MOV AX, 0'.str_repeat('F', 40).'H')],
    'expressão enorme' => [asmFonte('MOV AX, '.implode('+', array_fill(0, 3000, '1')))],
    'DUP em cascata' => [asmFonte('NOP', 'X DB 255 DUP (255 DUP (255 DUP (1)))')],
    'bytes inválidos' => ["A SEGMENT\n\xFF\xFE\nA ENDS\n END"],
    'byte nulo' => ["A SEGMENT\n\0\nA ENDS\n END"],
    'tentativa de include do PHP' => [asmFonte("<?php system('id'); ?>")],
    'caminho de arquivo' => [asmFonte("MOV AX, '/etc/passwd'")],
    'texto gigante' => [asmFonte('MOV AX, 1', 'X DB '.str_repeat("'a', ", 5000)."'a'")],
    'saída gigante' => [asmFonte("MOV AH, 9\nMOV DX, 0\nVOLTA: INT 21H\nJMP VOLTA", "X DB 4000 DUP ('a'), '\$'")],
    'pilha sem fim' => [asmFonte("A: PUSH AX\nJMP A")],
    'instruções em cima de dados' => [asmFonte('MOV [0], 1')],
    'laço sem fim com CALL' => [asmFonte('A: CALL A')],
]);

it('o endereço de um dado não escapa dos 64 KB nem escreve fora da memória simulada', function () {
    $e = asm("MOV SI, 0FFFFH\nMOV WORD PTR [SI], 0AABBH\nMOV DI, 1234H\nMOV BYTE PTR [DI+0F000H], 1");

    expect(strlen($e->memoria))->toBe(65536);
});
