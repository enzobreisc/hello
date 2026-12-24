<?php

use App\Correcao\Tentativa;
use App\Jornada\CatalogoDeTarefas;
use App\Jornada\Progresso;

beforeEach(fn () => exigirBancoDescartavel());
afterEach(fn () => apagarEsquemasDeTeste());

it('envia a tentativa de SQL pela rota e recebe resultado por teste, sem nada escondido', function () {
    $this->post('/visitante');
    $solucao = app(CatalogoDeTarefas::class)->tarefa('sql-2')->extras['solucao'];

    $resposta = $this->postJson('/tarefas/sql-2/tentativas', ['codigo' => $solucao, 'chave' => 'sql-2-a'])
        ->assertCreated()
        ->assertJsonPath('situacao', 'aprovada')
        ->assertJsonPath('concluida', true)
        ->assertJsonPath('etapas_concluidas', 3)
        ->assertJsonCount(10, 'resultados')
        ->assertJsonPath('exemplo.res.cols.0.t', 'nome');

    expect($resposta->getContent())->not->toContain('312.50')->not->toContain('Davi');
    expect(Tentativa::first()->resultados)->toHaveCount(10)
        ->and(Progresso::count())->toBe(1);
});

it('tentativa reprovada devolve a etapa em que parou e a mensagem do teste', function () {
    $this->post('/visitante');

    $this->postJson('/tarefas/sql-3/tentativas', ['codigo' => app(CatalogoDeTarefas::class)->tarefa('sql-3')->code, 'chave' => 'sql-3-a'])
        ->assertCreated()
        ->assertJsonPath('situacao', 'reprovada')
        ->assertJsonPath('concluida', false)
        ->assertJsonPath('etapas_concluidas', 0)
        ->assertJsonPath('proxima_etapa.n', 1)
        ->assertJsonPath('exemplo.plano.cols.0.t', 'QUERY PLAN');

    expect(Progresso::count())->toBe(0);
});

it('o clique duplo (mesma chave) devolve a mesma tentativa sem corrigir de novo', function () {
    $this->post('/visitante');
    $corpo = ['codigo' => 'SELECT 1', 'chave' => 'sql-2-dobro'];

    $this->postJson('/tarefas/sql-2/tentativas', $corpo)->assertCreated();
    $antes = restosNoBanco();
    $inicio = microtime(true);
    $this->postJson('/tarefas/sql-2/tentativas', $corpo)->assertOk()->assertJsonPath('exemplo', null);

    // Nenhum esquema foi criado (nem apagado) no segundo envio, e ele não gastou tempo de correção.
    expect(Tentativa::count())->toBe(1)
        ->and(restosNoBanco())->toBe($antes)
        ->and(microtime(true) - $inicio)->toBeLessThan(1.0);
});

it('banco descartável fora do ar vira 503 indisponivel, sem contar a tentativa', function () {
    $porta = config('database.connections.descartavel.port');
    config(['database.connections.descartavel.port' => 1]);
    $this->post('/visitante');

    $this->postJson('/tarefas/sql-2/tentativas', ['codigo' => 'SELECT 1', 'chave' => 'sql-2-fora'])
        ->assertStatus(503)
        ->assertJsonPath('situacao', 'indisponivel')
        ->assertJsonMissingPath('concluida');

    // Nada gravado: nem a tentativa, nem resultados. Depois que o banco volta, a mesma chave é aceita.
    expect(Tentativa::count())->toBe(0)
        ->and(Progresso::count())->toBe(0);
    config(['database.connections.descartavel.port' => $porta]);
    $this->postJson('/tarefas/sql-2/tentativas', ['codigo' => 'SELECT 1', 'chave' => 'sql-2-fora'])->assertCreated();
});
