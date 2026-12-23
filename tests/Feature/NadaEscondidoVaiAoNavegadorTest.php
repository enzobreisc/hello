<?php

use App\Jornada\CatalogoDeTarefas;

/** Todas as strings e chaves de uma estrutura, para procurar vazamentos. */
function folhas(mixed $dado, array &$chaves = [], array &$textos = []): void
{
    if (is_array($dado)) {
        foreach ($dado as $k => $v) {
            if (is_string($k)) {
                $chaves[] = $k;
            }
            folhas($v, $chaves, $textos);
        }
    } elseif (is_string($dado)) {
        $textos[] = $dado;
    }
}

/** O que só o servidor pode saber de uma tarefa. */
function segredosDe($tarefa): array
{
    $segredos = [];
    $segredos[] = (string) ($tarefa->extras['solucao'] ?? '');
    $segredos[] = (string) ($tarefa->extras['testes_arquivo'] ?? '');
    foreach ((array) ($tarefa->extras['pistas'] ?? []) as $pista) {
        $segredos[] = (string) $pista;
    }
    $segredos[] = (string) ($tarefa->fim['code'] ?? '');
    foreach ((array) ($tarefa->fim['etapas'] ?? []) as $e) {
        $segredos[] = (string) ($e['code'] ?? '');
    }
    foreach ($tarefa->etapas as $etapa) {
        $segredos[] = (string) ($etapa['terminal'] ?? '');
    }

    return array_values(array_filter($segredos, fn ($s) => strlen($s) >= 8));
}

it('nenhuma página de fase manda solução, fim, terminal, pistas ou arquivo de testes ao navegador', function (int $fase) {
    config(['hello.fases_ativas' => [1, 2, 3, 4, 5, 6]]); // a regra vale para todas as fases, inclusive as da versão 2
    $pagina = $this->get("/fase/{$fase}")->assertOk()->viewData('page');
    $chaves = [];
    $textos = [];
    folhas($pagina['props'], $chaves, $textos);

    expect($chaves)->not->toContain('solucao')
        ->not->toContain('fim')
        ->not->toContain('terminal')
        ->not->toContain('pistas')
        ->not->toContain('testes_arquivo')
        ->not->toContain('testes_escondidos');

    foreach (app(CatalogoDeTarefas::class)->fase($fase)->tarefas as $tarefa) {
        foreach (segredosDe($tarefa) as $segredo) {
            foreach ($textos as $texto) {
                expect(str_contains($texto, $segredo))->toBeFalse("{$tarefa->id} vazou: ".substr($segredo, 0, 40));
            }
        }
    }
})->with([1, 2, 3, 4, 5, 6]);

it('também fica de fora o que o corretor sabe de cada teste (entradas e saídas esperadas)', function () {
    // `mesa` é a conversa escrita para o jogador (tests/Feature/Mensagens prova que ela só traz o que já chegou).
    $props = json_decode((string) json_encode($this->get('/fase/1')->viewData('page')['props']), true);
    unset($props['mesa']);
    $json = json_encode($props, JSON_UNESCAPED_UNICODE);

    foreach (['A5A5', 'terminal', 'solucao', 'AX=0037', 'DEBUG HELLO.EXE'] as $proibido) {
        expect($json)->not->toContain($proibido);
    }
    expect($json)->toContain('soma da lista de exemplo');
});

it('a tentativa reprovada não devolve solução, terminal esperado nem dados dos testes', function () {
    $this->post('/visitante');
    $tarefa = app(CatalogoDeTarefas::class)->tarefa('asm-5');

    $resposta = $this->postJson('/tarefas/asm-5/tentativas', ['codigo' => $tarefa->code, 'chave' => 'k1'])->assertCreated();
    $corpo = $resposta->getContent();

    expect($resposta->json('situacao'))->toBe('reprovada')->and($resposta->json())->not->toHaveKey('fim')->and($resposta->json('etapas_concluidas'))->toBe(0);
    foreach (segredosDe($tarefa) as $segredo) {
        expect($corpo)->not->toContain(trim(json_encode($segredo, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), '"'));
    }
    foreach (['A5A5', '42405', 'solucao', 'testes_arquivo', 'asm-5-e1-t1'] as $proibido) {
        expect($corpo)->not->toContain($proibido);
    }
});

it('a tentativa aprovada também não devolve fim, solução nem terminal esperado', function () {
    $this->post('/visitante');
    $tarefa = app(CatalogoDeTarefas::class)->tarefa('asm-1');

    $r = $this->postJson('/tarefas/asm-1/tentativas', ['codigo' => solucao('asm-1'), 'chave' => 'k2'])->assertCreated();
    $corpo = $r->getContent();

    expect($r->json('situacao'))->toBe('aprovada')->and($r->json())->not->toHaveKey('fim');
    foreach (segredosDe($tarefa) as $segredo) {
        expect($corpo)->not->toContain(trim(json_encode($segredo, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), '"'));
    }
    foreach (['solucao', 'testes_arquivo', 'pistas', 'terminal', 'A5A5'] as $proibido) {
        expect($corpo)->not->toContain($proibido);
    }
});
