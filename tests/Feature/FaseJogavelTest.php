<?php

use App\Contas\Jogador;
use App\Correcao\Corretor;
use App\Correcao\ResultadoDeTeste;
use App\Correcao\Tentativa;
use App\Jornada\CatalogoDeTarefas;
use App\Jornada\Pistas\RegistroDePistas;
use App\Jornada\Progresso;
use App\Jornada\Tarefa;
use Illuminate\Support\Arr;

/** Reprova tudo na etapa 1; serve para testar pistas e progresso sem o interpretador. */
class CorretorQueReprova implements Corretor
{
    public function corrigir(Tentativa $tentativa, Tarefa $tarefa): array
    {
        return [new ResultadoDeTeste('soma da lista de exemplo', false, 'AX não terminou com o valor esperado.')];
    }
}

function entrarComo(): Jogador
{
    test()->post('/visitante');

    return Jogador::query()->latest('id')->firstOrFail();
}

it('a página da fase manda o estado de partida de SQL e de IA, e nada do "depois"', function () {
    $sql = $this->get('/fase/4')->viewData('page')['props']['fase']['tarefas'];
    expect($sql[0]['tela'])->toHaveKeys(['res', 'msg'])
        ->and($sql[0]['tela']['msg'])->toBe('Faltam pedidos e itens')
        ->and($sql[4]['chefe'])->toBeTrue()
        ->and($sql[0]['chefe'])->toBeFalse();

    $ia = $this->get('/fase/6')->viewData('page')['props']['fase']['tarefas'];
    expect($ia[0]['tela'])->toHaveKeys(['hora', 'tok', 'acao', 'mid', 'tit', 'ags']);

    $asm = $this->get('/fase/1')->viewData('page')['props']['fase']['tarefas'];
    expect($asm[0]['tela'])->toBeNull();

    $catalogo = app(CatalogoDeTarefas::class);
    $json = json_encode($this->get('/fase/6')->viewData('page')['props'], JSON_UNESCAPED_UNICODE);
    foreach ($catalogo->fase(6)->tarefas as $t) {
        // `fim.mid` e `fim.ags` são o "depois" encenado: não saem do servidor.
        $linhas = array_filter(explode("\n", (string) ($t->fim['mid'] ?? '')));
        $ultima = trim((string) end($linhas));
        expect($ultima === '' || ! str_contains($json, trim(json_encode($ultima, JSON_UNESCAPED_UNICODE), '"')))->toBeTrue();
    }
});

it('sem jogador a página não traz progresso; com jogador traz o que ele fez', function () {
    $this->get('/fase/1')->assertInertia(fn ($p) => $p->where('progresso', null));

    $jogador = entrarComo();
    Progresso::create(['jogador_id' => $jogador->id, 'tarefa' => 'asm-1', 'concluida_em' => now()]);

    $this->get('/fase/1')->assertInertia(fn ($p) => $p
        ->where('progresso.concluida', false)
        ->where('progresso.tarefas.asm-1.concluida', true)
        ->where('progresso.tarefas.asm-1.etapas', 3)
        ->where('progresso.tarefas.asm-2.concluida', false)
        ->where('progresso.tarefas.asm-2.dicas.total', 3));
});

it('a fase só conta como concluída com as 5 tarefas feitas', function () {
    $jogador = entrarComo();
    foreach (['asm-1', 'asm-2', 'asm-3', 'asm-4'] as $id) {
        Progresso::create(['jogador_id' => $jogador->id, 'tarefa' => $id, 'concluida_em' => now()]);
    }
    $this->get('/fase/1')->assertInertia(fn ($p) => $p->where('progresso.concluida', false));

    Progresso::create(['jogador_id' => $jogador->id, 'tarefa' => 'asm-5', 'concluida_em' => now()]);
    $this->get('/fase/1')->assertInertia(fn ($p) => $p->where('progresso.concluida', true));
});

it('a resposta da tentativa traz a próxima etapa e se a fase acabou, sem texto escondido', function () {
    config(['hello.corretores' => [1 => CorretorQueReprova::class]]);
    entrarComo();

    $r = $this->postJson('/tarefas/asm-1/tentativas', ['codigo' => 'NOP', 'chave' => 'c-1'])->assertCreated();
    $r->assertJsonPath('tarefa', 'asm-1')
        ->assertJsonPath('concluida', false)
        ->assertJsonPath('etapas_total', 3)
        ->assertJsonPath('etapas_concluidas', 0)
        ->assertJsonPath('proxima_etapa.n', 1)
        ->assertJsonPath('proxima_etapa.titulo', 'Fazer somar')
        ->assertJsonPath('fase_concluida', false);
    expect($r->json())->not->toHaveKey('fim')// `mensagens` é a conversa que o autor escreveu para o jogador (o DEBUG de exemplo é dela); o resto não pode ter.
        ->and(json_encode(Arr::except($r->json(), 'mensagens')))->not->toContain('AX=0037');
});

it('clique duplo (mesma chave) não conta duas tentativas', function () {
    config(['hello.corretores' => [1 => CorretorQueReprova::class]]);
    entrarComo();

    $this->postJson('/tarefas/asm-1/tentativas', ['codigo' => 'NOP', 'chave' => 'dupla'])->assertCreated();
    $this->postJson('/tarefas/asm-1/tentativas', ['codigo' => 'NOP', 'chave' => 'dupla'])->assertOk();

    expect(Tentativa::count())->toBe(1);
});

it('tarefa de fase inativa não recebe tentativa nem pista', function () {
    entrarComo();
    $this->postJson('/tarefas/c-1/tentativas', ['codigo' => 'x', 'chave' => 'k'])->assertNotFound();
    $this->postJson('/tarefas/c-1/pistas')->assertNotFound();
});

describe('pistas', function () {
    it('exige jogador', function () {
        $this->postJson('/tarefas/asm-1/pistas')->assertUnauthorized();
    });

    it('só libera depois de tentar, uma por vez, em ordem, e nunca manda as outras', function () {
        config(['hello.corretores' => [1 => CorretorQueReprova::class]]);
        $jogador = entrarComo();
        $textos = app(CatalogoDeTarefas::class)->tarefa('asm-1')->extras['pistas'];

        // Sem tentativa, nada de pista.
        $this->postJson('/tarefas/asm-1/pistas')->assertStatus(409)->assertJsonPath('erro', 'tente_antes');

        $this->postJson('/tarefas/asm-1/tentativas', ['codigo' => 'NOP', 'chave' => 'p1'])->assertCreated();
        $um = $this->postJson('/tarefas/asm-1/pistas')->assertCreated()->assertJsonPath('nivel', 1);
        $um->assertJsonPath('dicas.liberadas.0.texto', $textos['sutil'])
            ->assertJsonPath('dicas.proxima.nivel', 2)
            ->assertJsonPath('dicas.gasto', 10);
        expect($um->getContent())->not->toContain($textos['media'])->not->toContain($textos['quase']);

        // A segunda pista pede a segunda tentativa.
        $this->postJson('/tarefas/asm-1/pistas')->assertStatus(409)->assertJsonPath('erro', 'tente_antes');
        $this->postJson('/tarefas/asm-1/tentativas', ['codigo' => 'NOP', 'chave' => 'p2'])->assertCreated();
        $this->postJson('/tarefas/asm-1/pistas')->assertCreated()->assertJsonPath('nivel', 2)->assertJsonPath('dicas.gasto', 35);

        $this->postJson('/tarefas/asm-1/tentativas', ['codigo' => 'NOP', 'chave' => 'p3'])->assertCreated();
        $tres = $this->postJson('/tarefas/asm-1/pistas')->assertCreated()->assertJsonPath('nivel', 3)->assertJsonPath('dicas.proxima', null);
        expect($tres->json('dicas.gasto'))->toBe(85);

        $this->postJson('/tarefas/asm-1/pistas')->assertStatus(422)->assertJsonPath('erro', 'todas_liberadas');

        // A página só leva as pistas já liberadas por este jogador.
        $this->get('/fase/1')->assertInertia(fn ($p) => $p->has('progresso.tarefas.asm-1.dicas.liberadas', 3));
        expect(app(RegistroDePistas::class)->nivel($jogador->id, 'asm-1'))->toBe(3);
    });

    it('as pistas de um jogador não aparecem para outro', function () {
        config(['hello.corretores' => [1 => CorretorQueReprova::class]]);
        // Uma conta, para sair sem apagar o jogador (sair como visitante apaga, e o id poderia ser reaproveitado).
        $this->actingAs(Jogador::create(['nome' => 'Ana', 'email' => 'ana@exemplo.com.br', 'password' => 'segredo-forte']));
        $this->postJson('/tarefas/asm-1/tentativas', ['codigo' => 'NOP', 'chave' => 'q1'])->assertCreated();
        $this->postJson('/tarefas/asm-1/pistas')->assertCreated();

        $this->post('/sair');
        entrarComo();
        $this->get('/fase/1')->assertInertia(fn ($p) => $p->has('progresso.tarefas.asm-1.dicas.liberadas', 0));
        $this->postJson('/tarefas/asm-1/pistas')->assertStatus(409);
    });
});

it('o limite de tentativas por minuto responde 429 com Retry-After', function () {
    config(['hello.corretores' => [1 => CorretorQueReprova::class]]);
    entrarComo();

    for ($i = 0; $i < 30; $i++) {
        $this->postJson('/tarefas/asm-1/tentativas', ['codigo' => 'NOP', 'chave' => "t{$i}"])->assertCreated();
    }
    $this->postJson('/tarefas/asm-1/tentativas', ['codigo' => 'NOP', 'chave' => 't31'])
        ->assertStatus(429)
        ->assertHeader('Retry-After');
});

it('a tentativa de Assembly devolve o traço do exemplo e nunca o fim nem a solução', function () {
    entrarComo();
    $solucao = (string) app(CatalogoDeTarefas::class)->tarefa('asm-1')->extras['solucao'];

    $json = $this->postJson('/tarefas/asm-1/tentativas', ['codigo' => $solucao, 'chave' => 'asm-traco-1'])
        ->assertCreated()
        ->assertJsonPath('concluida', true)
        ->assertJsonStructure(['resultados' => [['nome', 'passou', 'mensagem']], 'exemplo' => ['status', 'instrucoes', 'passos', 'inicial']])
        ->json();

    expect($json)->not->toHaveKeys(['fim', 'solucao', 'pistas', 'testes_arquivo']);
    expect(json_encode($json))->not->toContain('A5A5');
});

it('"Fechar a fase" leva à viagem da fase, e a última fase ativa leva ao final', function () {
    $this->get('/fase/1')->assertInertia(fn ($p) => $p->where('proxima', '/viagem/1'));
    $this->get('/fase/6')->assertInertia(fn ($p) => $p->where('proxima', '/final'));
});
