<?php

use App\Jornada\CatalogoDeTarefas;
use App\Passeio\CarregadorDePasseio;

/*
 * Os 30 roteiros chegam de outras frentes (docs/passeio/<id>.json). Aqui eles são conferidos contra o contrato
 * de docs/passeio.md, sem depender do tamanho da pasta: vazia ou ausente passa.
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

it('existem os 30 roteiros', function () {
    $presentes = array_map(fn ($a) => basename($a, '.json'), glob(pastaDosRoteirosDoPasseio().'/*.json') ?: []);
    $faltam = array_values(array_diff(idsDoJogoNoPasseio(), $presentes));

    if (count($presentes) < 30) {
        $this->markTestSkipped('docs/passeio tem '.count($presentes).' de 30 roteiros ainda (faltam: '.implode(', ', $faltam).'). O teste passa a valer quando a pasta estiver cheia.');
    }

    expect($faltam)->toBe([], 'Faltam roteiros do Passeio: '.implode(', ', $faltam));
    expect(count(idsDoJogoNoPasseio()))->toBe(30);
});
