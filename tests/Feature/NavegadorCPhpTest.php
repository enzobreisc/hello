<?php

use App\Correcao\Navegador\PacoteDeCasos;
use App\Correcao\Tentativa;
use App\Jornada\CatalogoDeTarefas;
use App\Jornada\Progresso;

/** Fases 2 (C) e 3 (PHP) rodam no navegador; o servidor entrega selo, testes (só nomes) e restrições, e guarda o progresso. */
function ativarCPhp(): void
{
    config(['hello.fases_ativas' => [1, 2, 3, 4, 6]]);
}

function resultadosDaTarefa(string $tarefa, bool $passou = true): array
{
    $t = app(CatalogoDeTarefas::class)->tarefa($tarefa);

    return collect($t->etapasParaNavegador())->flatMap(fn ($e) => $e['testes'])->map(fn ($x) => ['id' => $x['id'], 'passou' => $passou, 'mensagem' => $passou ? null : 'falhou'])->all();
}

function envioCPhp(string $tarefa, string $selo, array $extra = []): array
{
    return ['codigo' => '/* código */', 'chave' => 'k-'.uniqid(), 'selo' => $selo, 'resultados' => resultadosDaTarefa($tarefa), ...$extra];
}

it('C e PHP ficam fora do jogo com as fases 1, 4 e 6 (versão 1)', function () {
    expect(config('hello.fases_ativas'))->toBe([1, 4, 6]);
    $this->post('/visitante');
    $this->getJson('/tarefas/c-1/casos')->assertNotFound();
    $this->getJson('/tarefas/php-1/casos')->assertNotFound();
    $this->postJson('/tarefas/php-1/tentativas', ['codigo' => 'x', 'chave' => 'a'])->assertNotFound();
});

it('entrega os testes (só nomes e ids) e o selo, sem casos, sem restrições e sem solução fora do Difícil', function () {
    ativarCPhp();
    $this->post('/visitante');

    foreach (['c-1' => 10, 'php-1' => 9] as $tarefa => $total) {
        $r = $this->getJson("/tarefas/{$tarefa}/casos")->assertOk()->assertJsonPath('modo', 'normal')->assertJsonPath('restricoes', null)->assertJsonPath('conta_no_ranking', false)->assertJsonPath('casos', '');
        expect($r->json('testes'))->toHaveCount($total)->and($r->json('selo'))->toBeString();
        expect($r->getContent())->not->toContain('solucao_comentada')->not->toContain('"solucao"');
    }
});

it('só no Difícil entrega as restrições de C e de PHP', function () {
    ativarCPhp();
    $this->post('/visitante');
    $this->postJson('/modo', ['modo' => 'dificil'])->assertSuccessful();

    $this->getJson('/tarefas/c-1/casos')->assertOk()->assertJsonPath('restricoes.max_chamadas_realloc', 18)->assertJsonPath('restricoes.funcoes_proibidas', ['memcpy', 'memmove', 'calloc']);
    $this->getJson('/tarefas/php-4/casos')->assertOk()->assertJsonPath('restricoes.max_consultas_por_pagina', 1)->assertJsonPath('restricoes.funcoes_proibidas', ['mysql_error']);
});

it('as restrições de uma linguagem não vazam para outra', function () {
    $pacote = PacoteDeCasos::daConfig();
    expect($pacote->restricoes('c-1', 'php'))->toBeNull()
        ->and($pacote->restricoes('php-1', 'c'))->toBeNull()
        ->and($pacote->restricoes('c-1', 'sql'))->toBeNull()
        ->and($pacote->restricoes('../c-1', 'c'))->toBeNull()
        ->and($pacote->restricoes('c-1', 'c'))->toHaveKey('max_linhas_codigo');
});

it('aceita o resultado do navegador como progresso, fora do ranking, para C e para PHP', function () {
    ativarCPhp();
    $this->post('/visitante');

    foreach (['c-1', 'php-1'] as $tarefa) {
        $selo = $this->getJson("/tarefas/{$tarefa}/casos")->json('selo');
        $this->postJson("/tarefas/{$tarefa}/tentativas", envioCPhp($tarefa, $selo))->assertCreated()->assertJsonPath('situacao', 'aprovada')->assertJsonPath('concluida', true);
    }

    expect(Tentativa::where('origem', 'navegador')->count())->toBe(2)
        ->and(Progresso::where('conta_no_ranking', false)->count())->toBe(2);
});

it('teste reprovado no navegador reprova a tentativa, e o selo de PHP não vale para C', function () {
    ativarCPhp();
    $this->post('/visitante');
    $selo = $this->getJson('/tarefas/php-1/casos')->json('selo');

    $falho = envioCPhp('php-1', $selo);
    $falho['resultados'][4]['passou'] = false;
    $falho['resultados'][4]['mensagem'] = 'a página devia conter x';
    $r = $this->postJson('/tarefas/php-1/tentativas', $falho)->assertCreated();
    expect($r->json('situacao'))->toBe('reprovada')->and($r->json('etapas_concluidas'))->toBe(1);

    $this->postJson('/tarefas/c-1/tentativas', envioCPhp('c-1', $selo))->assertStatus(422)->assertJsonPath('situacao', 'selo_invalido');
});

it('no Difícil, desafio não cumprido em C reprova mesmo com todos os testes verdes', function () {
    ativarCPhp();
    $this->post('/visitante');
    $this->postJson('/modo', ['modo' => 'dificil'])->assertSuccessful();
    $selo = $this->getJson('/tarefas/c-1/casos')->json('selo');

    $r = $this->postJson('/tarefas/c-1/tentativas', envioCPhp('c-1', $selo, ['desafio' => ['passou' => false, 'mensagens' => ['48 linhas; o limite é 40.']]]))->assertCreated();
    expect($r->json('concluida'))->toBeFalse();
});
