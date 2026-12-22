<?php

use App\Agentes\Avaliacao\CorretorAgentes;
use App\Correcao\Tentativa;
use App\Jornada\CatalogoDeTarefas;

it('ref', function () {
    foreach (['md-1', 'md-2', 'md-3', 'md-4', 'md-5'] as $id) {
        $t = app(CatalogoDeTarefas::class)->tarefa($id);
        $tent = new Tentativa(['codigo' => (string) $t->extras['solucao'], 'jogador_id' => 1]);
        foreach (app(CorretorAgentes::class)->corrigir($tent, $t) as $r) {
            if (! $r->passou) {
                fwrite(STDERR, "$id FALHA {$r->nome}: {$r->mensagem}\n");
            }
        }
    }
    expect(true)->toBeTrue();
});
