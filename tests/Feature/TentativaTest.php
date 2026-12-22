<?php

use App\Contas\Jogador;
use App\Correcao\Corretor;
use App\Correcao\ResultadoDeTeste;
use App\Correcao\Tentativa;
use App\Jornada\Progresso;
use App\Jornada\Tarefa;

class CorretorQueAprova implements Corretor
{
    public function corrigir(Tentativa $tentativa, Tarefa $tarefa): array
    {
        return [new ResultadoDeTeste('lista vazia', true), new ResultadoDeTeste('lista longa', true)];
    }
}

function envio(string $chave = 'envio-1'): array
{
    return ['codigo' => 'MOV AX, 1', 'chave' => $chave];
}

it('exige jogador para enviar tentativa', function () {
    $this->postJson('/tarefas/asm-1/tentativas', envio())->assertUnauthorized();
});

it('sem corretor registrado devolve 503 "indisponível" e não grava tentativa', function () {
    config(['hello.corretores' => []]);
    $this->post('/visitante');

    $this->postJson('/tarefas/asm-1/tentativas', envio())
        ->assertStatus(503)
        ->assertJsonPath('situacao', 'indisponivel')
        ->assertJsonStructure(['mensagem']);

    expect(Tentativa::count())->toBe(0);
});

it('corrige de forma síncrona, grava resultados e progresso', function () {
    config(['hello.corretores' => [1 => CorretorQueAprova::class]]);
    $this->post('/visitante');

    $this->postJson('/tarefas/asm-1/tentativas', envio())
        ->assertCreated()
        ->assertJsonPath('situacao', 'aprovada')
        ->assertJsonCount(2, 'resultados');

    $tentativa = Tentativa::first();
    expect($tentativa->resultados)->toHaveCount(2)
        ->and($tentativa->duracao_ms)->not->toBeNull()
        ->and(Progresso::where('tarefa', 'asm-1')->count())->toBe(1);
});

it('clique duplo não conta duas tentativas (chave única por envio)', function () {
    config(['hello.corretores' => [1 => CorretorQueAprova::class]]);
    $this->post('/visitante');

    $this->postJson('/tarefas/asm-1/tentativas', envio('mesma'))->assertCreated();
    $this->postJson('/tarefas/asm-1/tentativas', envio('mesma'))->assertOk();

    expect(Tentativa::count())->toBe(1);
});

it('não deixa um jogador usar a chave de outro', function () {
    Tentativa::create([
        'jogador_id' => Jogador::create()->id,
        'tarefa' => 'asm-1',
        'tarefa_versao' => 1,
        'chave' => 'alheia',
        'codigo' => 'x',
        'situacao' => 'pendente',
    ]);
    $this->post('/visitante');

    $this->postJson('/tarefas/asm-1/tentativas', envio('alheia'))->assertStatus(409);
});

it('valida o envio e a tarefa', function () {
    $this->post('/visitante');

    $this->postJson('/tarefas/asm-1/tentativas', ['chave' => 'x'])->assertUnprocessable();
    $this->postJson('/tarefas/nao-existe/tentativas', envio())->assertNotFound();
});
