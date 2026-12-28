<?php

use App\Status\Spec\NumerosDoSpec;
use Illuminate\Support\Facades\Process;

afterEach(function () {
    foreach (glob(sys_get_temp_dir().'/spec-numeros-*.json') ?: [] as $arquivo) {
        @unlink($arquivo);
    }
});

it('spec:numeros conta os testes e as checagens e grava o arquivo que a folha lê', function () {
    $caminho = sys_get_temp_dir().'/spec-numeros-'.bin2hex(random_bytes(4)).'.json';
    app()->instance(NumerosDoSpec::class, new NumerosDoSpec($caminho));

    Process::fake([
        '*pest*' => Process::result(output: "Available tests:\n - Tests\\Um::a\n - Tests\\Um::b\n - Tests\\Dois::c\n"),
        '*vitest*' => Process::result(output: json_encode([['name' => 'a'], ['name' => 'b'], ['name' => 'c'], ['name' => 'd']])),
        '*tsc*' => Process::result(exitCode: 0),
        '*pint*' => Process::result(exitCode: 0),
        '*phpstan*' => Process::result(exitCode: 1),
    ]);

    $this->artisan('spec:numeros')->assertSuccessful();

    expect(json_decode(file_get_contents($caminho), true))
        ->toMatchArray(['testes_php' => 3, 'testes_front' => 4, 'checagens' => 2]);
});

it('uma checagem que não roda conta como falha, sem derrubar o comando', function () {
    $caminho = sys_get_temp_dir().'/spec-numeros-'.bin2hex(random_bytes(4)).'.json';
    app()->instance(NumerosDoSpec::class, new NumerosDoSpec($caminho));

    Process::fake(function ($processo) {
        if (str_contains(implode(' ', (array) $processo->command), 'tsc')) {
            throw new RuntimeException('npx ausente');
        }

        return Process::result(output: '[]', exitCode: 0);
    });

    $this->artisan('spec:numeros')->assertSuccessful();

    expect(json_decode(file_get_contents($caminho), true))->toMatchArray(['checagens' => 2, 'testes_front' => 0]);
});
