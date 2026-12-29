<?php

use App\Jornada\CatalogoDeTarefas;
use App\Passeio\CarregadorDePasseio;

/*
 * Os roteiros de docs/passeio/<id>.json são conferidos contra o contrato de docs/passeio.md. Os 6 da trilha são
 * obrigatórios; os outros continuam validados se existirem.
 */

function pastaDosRoteirosDoPasseio(): string
{
    return base_path('docs/passeio');
}

function idsDoJogoNoPasseio(): array
{
    return array_map(fn ($t) => $t->id, array_merge(...array_map(fn ($f) => $f->tarefas, app(CatalogoDeTarefas::class)->fases())));
}

it('todo arquivo de docs/passeio cumpre o contrato', function () {
    $arquivos = glob(pastaDosRoteirosDoPasseio().'/*.json') ?: [];
    $ids = idsDoJogoNoPasseio();
    $problemas = [];

    foreach ($arquivos as $arquivo) {
        $id = basename($arquivo, '.json');
        if (! in_array($id, $ids, true)) {
            $problemas[] = "{$id}: não é o id de nenhuma tarefa do jogo.";

            continue;
        }
        if (filesize($arquivo) > CarregadorDePasseio::MAX_BYTES) {
            $problemas[] = "{$id}: arquivo maior que ".CarregadorDePasseio::MAX_BYTES.' bytes.';

            continue;
        }
        $dados = json_decode((string) file_get_contents($arquivo), true);
        if (! is_array($dados)) {
            $problemas[] = "{$id}: JSON inválido.";

            continue;
        }
        foreach (CarregadorDePasseio::validar($dados, $id) as $erro) {
            $problemas[] = "{$id}: {$erro}";
        }
        // O Passeio só explica a solução: nada que pertença ao corretor ou à ajuda do jogo.
        foreach (['solucao_comentada', 'restricoes', 'testes', 'testes_escondidos', 'pistas'] as $proibido) {
            if (array_key_exists($proibido, $dados)) {
                $problemas[] = "{$id}: traz o campo \"{$proibido}\", que não pertence ao Passeio.";
            }
        }
    }

    expect($problemas)->toBe([], implode("\n", $problemas));
});

it('os 6 roteiros da trilha existem e cumprem o contrato', function () {
    $trilha = config('hello.passeio.trilha');
    $catalogo = app(CatalogoDeTarefas::class);
    $faltam = [];
    $problemas = [];

    expect($trilha)->toBe(['asm-1', 'c-1', 'php-1', 'sql-1', 'js-1', 'md-1']);

    foreach ($trilha as $id) {
        $arquivo = pastaDosRoteirosDoPasseio()."/{$id}.json";
        if (! is_file($arquivo)) {
            $faltam[] = $id;

            continue;
        }
        $dados = json_decode((string) file_get_contents($arquivo), true);
        foreach (CarregadorDePasseio::validar(is_array($dados) ? $dados : [], $id) as $erro) {
            $problemas[] = "{$id}: {$erro}";
        }
    }

    expect($faltam)->toBe([], 'Faltam roteiros da trilha: '.implode(', ', $faltam))
        ->and($problemas)->toBe([], implode("\n", $problemas))
        // Uma por fase, na ordem das épocas.
        ->and(array_map(fn ($id) => $catalogo->tarefa($id)->fase, $trilha))->toBe([1, 2, 3, 4, 5, 6]);
});
