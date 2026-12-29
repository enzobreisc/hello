<?php

// O favicon.ico do jogo já foi um arquivo vazio. Estes testes seguram o ícone e a imagem de prévia dos links
// nas duas páginas publicadas: o jogo (Render, `public/`) e a entrada (GitHub Pages, `entrada/`).

$arquivos = ['favicon.svg', 'favicon-32.png', 'favicon.ico', 'apple-touch-icon.png', 'hello-banner.png'];

it('os arquivos de ícone existem e não estão vazios nas duas pastas publicadas', function (string $pasta, string $arquivo) {
    $caminho = base_path("{$pasta}/{$arquivo}");

    expect(is_file($caminho))->toBeTrue("{$pasta}/{$arquivo} não existe");
    expect(filesize($caminho))->toBeGreaterThan(100);
})->with(function () use ($arquivos) {
    foreach (['entrada', 'public'] as $pasta) {
        foreach ($arquivos as $arquivo) {
            yield "{$pasta}/{$arquivo}" => [$pasta, $arquivo];
        }
    }
});

it('a página de entrada e o jogo apontam para o ícone e a imagem de prévia', function (string $arquivo) {
    $html = file_get_contents(base_path($arquivo));

    expect($html)->toContain('rel="icon"')
        ->toContain('rel="apple-touch-icon"')
        ->toContain('og:image');
})->with(['entrada/index.html', 'resources/views/app.blade.php']);
