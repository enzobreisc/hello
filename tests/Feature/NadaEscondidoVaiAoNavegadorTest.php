<?php

use App\Contas\Ranking;
use App\Correcao\Navegador\PacoteDeCasos;
use App\Dificuldade\CarregadorDeDificuldade;
use App\Jornada\CatalogoDeTarefas;
use App\Jornada\Progresso;

/*
 * Duas regras, uma por versão (docs/v2-navegador.md):
 *  - Versão 1 (Assembly, SQL, IA): o corretor é do servidor e os testes escondidos nunca vão ao navegador.
 *  - Versão 2 (C, PHP, JavaScript): o corretor é o navegador, então os testes VÃO ao navegador (no pacote da página ou em
 *    GET /tarefas/{id}/casos) e o resultado vale só como progresso, fora do ranking. Mesmo assim a solução, o `fim`, o terminal,
 *    as pistas e o arquivo de testes de nenhuma fase saem nas páginas e nas respostas.
 */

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
    config(['hello.fases_ativas' => [1, 2, 3, 4, 5, 6]]); // vale para as seis, inclusive as que rodam no navegador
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

it('versão 2: C, PHP e JavaScript mandam os testes ao navegador, mas só valem como progresso e nunca entregam a solução', function () {
    config(['hello.fases_ativas' => [1, 2, 3, 4, 5, 6]]);
    $this->post('/visitante');
    $contam = app(Ranking::class)->tarefasQueContam();

    foreach (['c-1', 'php-1', 'js-1'] as $id) {
        $tarefa = app(CatalogoDeTarefas::class)->tarefa($id);
        $r = $this->getJson("/tarefas/{$id}/casos")->assertOk()->assertJsonPath('conta_no_ranking', false);

        // Os testes estão no navegador: o pacote da página (C e PHP) ou o texto dos casos (JS).
        expect(PacoteDeCasos::casosNoPacote($tarefa->fase) || $r->json('casos') !== '')->toBeTrue();
        expect($r->json('testes'))->not->toBeEmpty();
        foreach (segredosDe($tarefa) as $segredo) {
            expect($r->getContent())->not->toContain(trim(json_encode($segredo, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), '"'));
        }
        expect($r->getContent())->not->toContain('solucao_comentada')->not->toContain('"solucao"');
        expect($contam)->not->toContain($id);
    }

    $selo = $this->getJson('/tarefas/js-1/casos')->json('selo');
    $t = app(CatalogoDeTarefas::class)->tarefa('js-1');
    $resultados = collect($t->etapasParaNavegador())->flatMap(fn ($e) => $e['testes'])->map(fn ($x) => ['id' => $x['id'], 'passou' => true, 'mensagem' => null])->all();
    $this->postJson('/tarefas/js-1/tentativas', ['codigo' => 'x', 'chave' => 'nada-escondido', 'selo' => $selo, 'resultados' => $resultados])->assertCreated();

    expect(Progresso::where('tarefa', 'js-1')->sole()->conta_no_ranking)->toBeFalse();
});

it('o Passeio é a única rota que serve solução, e só a de docs/passeio: nunca a comentada de docs/dificuldade', function () {
    // O Passeio (docs/passeio.md) mostra o código pronto de propósito. Por isso ele é o único caso, e tem regra própria:
    // sai só o que está no arquivo docs/passeio/<id>.json, campo a campo, e nada de docs/dificuldade ou docs/testes.
    config([
        'hello.fases_ativas' => [1, 2, 3, 4, 5, 6],
        'hello.passeio.pasta' => base_path('tests/Fixtures/passeio'),
        'hello.passeio.trilha' => ['asm-1', 'md-4'],
    ]);
    $this->post('/visitante');
    $conteudos = app(CarregadorDeDificuldade::class);

    foreach (['asm-1', 'md-4'] as $id) {
        $props = $this->get("/passeio/{$id}")->assertOk()->viewData('page')['props'];
        $chaves = [];
        $textos = [];
        folhas($props, $chaves, $textos);
        $arquivo = json_decode((string) file_get_contents(base_path("tests/Fixtures/passeio/{$id}.json")), true);

        expect($props['passeio']['codigo'])->toBe($arquivo['codigo'])
            ->and($chaves)->not->toContain('solucao_comentada')->not->toContain('restricoes')->not->toContain('solucao')
            ->not->toContain('testes')->not->toContain('testes_escondidos')->not->toContain('fim')->not->toContain('pistas');

        // A solução comentada e as restrições de docs/dificuldade não pegam carona no Passeio.
        foreach ($conteudos->tarefa($id)?->solucaoComentada ?? [] as $solucao) {
            foreach ($textos as $texto) {
                expect($texto === $solucao)->toBeFalse("o Passeio de {$id} serviu a solução comentada de docs/dificuldade");
            }
        }
    }
});

it('as telas da fase e as respostas de tentativa continuam sem solução, mesmo para quem abriu o Passeio', function () {
    config(['hello.passeio.pasta' => base_path('tests/Fixtures/passeio')]);
    $this->post('/visitante');
    $this->get('/passeio/asm-1')->assertOk();

    $json = json_encode($this->get('/fase/1')->viewData('page')['props'], JSON_UNESCAPED_UNICODE);
    foreach (['NAO PODE SAIR', 'solucao_comentada', '"solucao"', 'em_uma_frase'] as $proibido) {
        expect($json)->not->toContain($proibido);
    }
});
