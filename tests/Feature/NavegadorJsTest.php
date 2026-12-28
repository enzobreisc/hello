<?php

use App\Contas\Jogador;
use App\Correcao\Navegador\SeloDoNavegador;
use App\Correcao\Tentativa;
use App\Jornada\CatalogoDeTarefas;
use App\Jornada\Progresso;

/** Fase 5 (JavaScript) roda no navegador; o servidor entrega os casos, confere o selo e guarda o progresso. */
function ativarJs(): void
{
    config(['hello.fases_ativas' => [1, 4, 5, 6]]);
}

function resultadosDe(string $tarefa, bool $passou = true): array
{
    $t = app(CatalogoDeTarefas::class)->tarefa($tarefa);

    return collect($t->etapasParaNavegador())->flatMap(fn ($e) => $e['testes'])->map(fn ($x) => ['id' => $x['id'], 'passou' => $passou, 'mensagem' => $passou ? null : 'falhou'])->all();
}

function envioJs(string $tarefa, string $selo, array $extra = []): array
{
    return ['codigo' => 'function debounce() {}', 'chave' => 'k-'.uniqid(), 'selo' => $selo, 'resultados' => resultadosDe($tarefa), ...$extra];
}

it('com as fases 1, 4 e 6 (versão 1): JavaScript não está ativo e não entrega casos', function () {
    expect(config('hello.fases_ativas'))->toBe([1, 4, 6]);
    $this->post('/visitante');
    $this->getJson('/tarefas/js-1/casos')->assertNotFound();
    $this->postJson('/tarefas/js-1/tentativas', ['codigo' => 'x', 'chave' => 'a'])->assertNotFound();
});

it('com a fase 5 ativa, entrega casos, testes e selo, sem restrições nem solução fora do Difícil', function () {
    ativarJs();
    $this->post('/visitante');

    $r = $this->getJson('/tarefas/js-1/casos')->assertOk()->assertJsonPath('modo', 'normal')->assertJsonPath('restricoes', null)->assertJsonPath('conta_no_ranking', false);
    expect($r->json('casos'))->toContain("caso('js-1-e1-t1'")
        ->and($r->json('testes'))->toHaveCount(10)
        ->and($r->json('selo'))->toBeString();

    $solucao = json_decode((string) file_get_contents(base_path('docs/dificuldade/js-1.json')), true)['facil']['solucao_comentada'][2];
    expect($r->getContent())->not->toContain(substr($solucao, 0, 60))->not->toContain('solucao_comentada');
});

it('só no Difícil entrega as restrições', function () {
    ativarJs();
    $this->post('/visitante');
    $this->postJson('/modo', ['modo' => 'dificil'])->assertSuccessful();

    $this->getJson('/tarefas/js-1/casos')->assertOk()->assertJsonPath('modo', 'dificil')->assertJsonPath('restricoes.max_linhas_codigo', 25)->assertJsonPath('restricoes.funcoes_proibidas', ['setInterval']);
});

it('aceita o resultado do navegador como progresso, fora do ranking', function () {
    ativarJs();
    $this->post('/visitante');
    $selo = $this->getJson('/tarefas/js-1/casos')->json('selo');

    $this->postJson('/tarefas/js-1/tentativas', envioJs('js-1', $selo))
        ->assertCreated()
        ->assertJsonPath('situacao', 'aprovada')
        ->assertJsonPath('concluida', true)
        ->assertJsonCount(10, 'resultados')
        ->assertJsonPath('resultados.0.nome', 'só a última chamada roda');

    expect(Tentativa::first()->origem)->toBe('navegador')
        ->and(Progresso::first()->conta_no_ranking)->toBeFalse();
});

it('teste que o navegador não mandou conta como reprovado, e o nome vem do servidor', function () {
    ativarJs();
    $this->post('/visitante');
    $selo = $this->getJson('/tarefas/js-1/casos')->json('selo');
    $parcial = array_slice(resultadosDe('js-1'), 0, 2);
    $parcial[0]['nome'] = 'nome inventado';

    $r = $this->postJson('/tarefas/js-1/tentativas', envioJs('js-1', $selo, ['resultados' => $parcial]))->assertCreated();
    expect($r->json('situacao'))->toBe('reprovada')
        ->and($r->json('etapas_concluidas'))->toBe(0)
        ->and($r->json('resultados.0.nome'))->toBe('só a última chamada roda')
        ->and($r->json('resultados.2.passou'))->toBeFalse()
        // Só a etapa atual aparece; as outras chegam como contagem.
        ->and($r->json('resultados'))->toHaveCount(3)
        ->and($r->json('etapas_bloqueadas'))->toBe([['n' => 2, 'testes' => 3], ['n' => 3, 'testes' => 4]]);
});

it('recusa selo adulterado, de outra tarefa, de outro jogador ou ausente', function () {
    ativarJs();
    $this->post('/visitante');
    $selo = $this->getJson('/tarefas/js-1/casos')->json('selo');

    $this->postJson('/tarefas/js-1/tentativas', envioJs('js-1', $selo.'x'))->assertStatus(422)->assertJsonPath('situacao', 'selo_invalido');
    $this->postJson('/tarefas/js-1/tentativas', envioJs('js-1', 'qualquer.coisa'))->assertStatus(422);
    $this->postJson('/tarefas/js-2/tentativas', envioJs('js-2', $selo))->assertStatus(422)->assertJsonPath('situacao', 'selo_invalido');

    $outro = Jogador::forceCreate(['nome' => 'Outro']);
    $falso = app(SeloDoNavegador::class)->emitir($outro->id, 'js-1', 1, 'normal');
    $this->postJson('/tarefas/js-1/tentativas', envioJs('js-1', $falso))->assertStatus(422);

    $semSelo = envioJs('js-1', $selo);
    unset($semSelo['selo']);
    $this->postJson('/tarefas/js-1/tentativas', $semSelo)->assertStatus(422);
    expect(Tentativa::count())->toBe(0);
});

it('selo vencido não vale', function () {
    ativarJs();
    $this->post('/visitante');
    $selo = $this->getJson('/tarefas/js-1/casos')->json('selo');
    $this->travelTo(now()->addSeconds(SeloDoNavegador::VALIDADE + 60));

    $this->postJson('/tarefas/js-1/tentativas', envioJs('js-1', $selo))->assertStatus(422)->assertJsonPath('situacao', 'selo_invalido');
});

it('no Difícil exige o selo do Difícil e um desafio não cumprido reprova', function () {
    ativarJs();
    $this->post('/visitante');
    $normal = $this->getJson('/tarefas/js-1/casos')->json('selo');
    $this->postJson('/modo', ['modo' => 'dificil'])->assertSuccessful();

    $this->postJson('/tarefas/js-1/tentativas', envioJs('js-1', $normal))->assertStatus(422)->assertJsonPath('situacao', 'selo_invalido');

    $dificil = $this->getJson('/tarefas/js-1/casos')->json('selo');
    $r = $this->postJson('/tarefas/js-1/tentativas', envioJs('js-1', $dificil, ['desafio' => ['passou' => false, 'mensagens' => ['Seu código tem 40 linhas.']]]))->assertCreated();
    expect($r->json('situacao'))->toBe('reprovada')->and($r->json('concluida'))->toBeFalse();

    $this->postJson('/tarefas/js-1/tentativas', envioJs('js-1', $dificil, ['desafio' => ['passou' => true, 'mensagens' => []]]))->assertCreated()->assertJsonPath('concluida', true);
});

it('as fases da versão 1 não passam a pedir selo', function () {
    $this->post('/visitante');
    $this->postJson('/tarefas/asm-1/tentativas', ['codigo' => 'MOV AX, 1', 'chave' => 'a1'])->assertStatus(201);
});
