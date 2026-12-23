<?php

require_once __DIR__.'/Ajudas.php';

use App\Contas\Jogador;
use App\Correcao\Tentativa;
use App\Dificuldade\Modo;
use App\Jornada\Progresso;

/**
 * Um jogador não lê tentativas, mensagens, progresso nem solução de outro. Não há rota "por id da tentativa":
 * o teste prova que nada do jogador A chega ao B em nenhuma página nem resposta, e que o corpo do pedido
 * não escolhe de quem é o registro.
 */
const MARCA_DO_A = 'MARCADOR-SO-DO-A-7731';

beforeEach(function () {
    config([
        'hello.corretores' => [1 => SegCorretorQueReprova::class],
        'hello.dificuldade.pasta' => base_path('tests/Fixtures/dificuldade'),
    ]);
});

/** @return array{0: Jogador, 1: Jogador} */
function doisJogadores(): array
{
    $a = Jogador::create(['apelido' => 'ana-a', 'modo' => Modo::Facil]);
    $b = Jogador::create(['apelido' => 'bia-b', 'modo' => Modo::Normal]);

    return [$a, $b];
}

function jogadaDoA(Jogador $a): void
{
    segComo($a);
    foreach (range(1, 5) as $i) {
        test()->postJson('/tarefas/asm-1/tentativas', ['codigo' => 'NOP ; '.MARCA_DO_A, 'chave' => 'chave-do-a-'.$i])->assertCreated();
    }
    test()->postJson('/tarefas/asm-1/pistas')->assertCreated();
    test()->postJson('/tarefas/asm-1/solucao')->assertOk();
    test()->postJson('/roteiros/abertura/progresso', ['no' => 'inicio', 'escolhas' => []]);
    Progresso::create(['jogador_id' => $a->id, 'tarefa' => 'asm-2', 'concluida_em' => now(), 'pontos' => 77, 'modo' => 'facil']);
}

it('o que o A fez não aparece em nenhuma página do B', function () {
    [$a, $b] = doisJogadores();
    jogadaDoA($a);
    $solucaoDoA = 'SEGREDO-SOL-1';

    segComo($b);
    foreach (['/', '/abertura', '/fase/1', '/fase/4', '/fase/6', '/viagem/1', '/final', '/modo', '/ranking', '/perfil'] as $url) {
        foreach ([[], ['X-Inertia' => 'true', 'X-Requested-With' => 'XMLHttpRequest']] as $cabecalhos) {
            $corpo = $this->withHeaders($cabecalhos)->get($url)->getContent();
            expect($corpo)->not->toContain(MARCA_DO_A)->not->toContain($solucaoDoA);
        }
    }

    $this->flushHeaders();
    $props = $this->get('/fase/1')->viewData('page')['props'];
    expect($props['progresso']['tarefas']['asm-1']['concluida'] ?? false)->toBeFalse()
        ->and($props['progresso']['tarefas']['asm-1']['dicas']['liberadas'] ?? [])->toBe([])
        ->and($props['progresso']['tarefas']['asm-1']['com_ajuda'] ?? false)->toBeFalse()
        ->and($props['progresso']['tarefas']['asm-2']['concluida'] ?? false)->toBeFalse()
        ->and($props['progresso']['pontos_total'] ?? 0)->toBe(0);
});

it('o B não recebe a solução, a pista nem o estado do A pelas rotas de ação', function () {
    [$a, $b] = doisJogadores();
    jogadaDoA($a);

    segComo($b);
    $solucao = $this->postJson('/tarefas/asm-1/solucao');
    expect($solucao->getStatusCode())->toBeIn([403, 409])->and($solucao->getContent())->not->toContain('SEGREDO-SOL');

    $pista = $this->postJson('/tarefas/asm-1/pistas');
    expect($pista->getStatusCode())->toBe(409);

    $roteiro = $this->get('/abertura')->viewData('page')['props'];
    expect($roteiro['progresso'])->toBeNull();
});

it('reusar a chave de envio do A dá 409 e não devolve a tentativa dele', function () {
    [$a, $b] = doisJogadores();
    jogadaDoA($a);

    segComo($b);
    $r = $this->postJson('/tarefas/asm-1/tentativas', ['codigo' => 'NOP', 'chave' => 'chave-do-a-1']);

    expect($r->getStatusCode())->toBe(409)->and($r->getContent())->not->toContain(MARCA_DO_A);
    expect(Tentativa::where('jogador_id', $b->id)->count())->toBe(0);
});

it('o corpo do pedido não escolhe o dono: jogador_id e id são ignorados', function () {
    [$a, $b] = doisJogadores();

    segComo($b);
    $this->postJson('/tarefas/asm-1/tentativas', ['codigo' => 'NOP', 'chave' => 'k-b', 'jogador_id' => $a->id, 'id' => $a->id, 'pontos' => 999, 'modo' => 'dificil', 'etapa' => 3])->assertCreated();
    $this->postJson('/modo', ['modo' => 'dificil', 'jogador_id' => $a->id]);

    $tentativa = Tentativa::first();
    expect($tentativa->jogador_id)->toBe($b->id)->and($tentativa->modo)->toBe(Modo::Normal)->and($tentativa->etapa)->toBe(1)
        ->and($a->refresh()->modo)->toBe(Modo::Facil);
    expect(Progresso::count())->toBe(0);
});

it('o perfil público do A mostra números e nomes de tarefa, nunca o código, as pistas nem a solução', function () {
    [$a, $b] = doisJogadores();
    jogadaDoA($a);
    Progresso::where('jogador_id', $a->id)->update(['com_ajuda' => false]);

    segComo($b);
    $corpo = $this->get('/jogador/ana-a')->assertOk()->getContent();

    expect($corpo)->not->toContain(MARCA_DO_A)->not->toContain('SEGREDO-SOL')->not->toContain('chave-do-a')->not->toContain('codigo');
});

it('não existe rota que receba id de tentativa, de progresso ou de jogador (só o perfil público, por apelido)', function () {
    foreach (app('router')->getRoutes()->getRoutes() as $rota) {
        foreach ($rota->parameterNames() as $parametro) {
            expect($parametro)->not->toMatch('/tentativa|progresso_id|jogador_id|^id$|^jogador$/', 'a rota '.$rota->uri().' recebe '.$parametro);
        }
    }
});

it('sem jogador as rotas de ação recusam e as páginas não trazem dados de ninguém', function () {
    [$a] = doisJogadores();
    jogadaDoA($a);
    auth()->forgetGuards();
    $this->flushSession();
    $this->app['auth']->forgetGuards();

    foreach (['/tarefas/asm-1/tentativas', '/tarefas/asm-1/pistas', '/tarefas/asm-1/solucao', '/agentes/partida'] as $url) {
        $this->postJson($url, ['codigo' => 'x', 'chave' => 'y'])->assertUnauthorized();
    }
    $this->getJson('/guias/asm')->assertUnauthorized();
    $this->putJson('/perfil', ['apelido' => 'xx', 'fora_do_ranking' => false])->assertUnauthorized();
    expect($this->get('/fase/1')->getContent())->not->toContain(MARCA_DO_A);
});

it('a resposta e as mensagens lidas do A não aparecem para o B, e o nome que o A escolheu não vai ao ranking nem ao perfil', function () {
    [$a, $b] = doisJogadores();
    segComo($a);
    $this->patchJson('/jogador/nome', ['nome' => 'NOME-DO-PERSONAGEM-A'])->assertOk();
    $this->postJson('/mensagens/lidas', ['conversa' => 'asm-1', 'ids' => ['asm-1-demanda']])->assertOk();
    $this->postJson('/mensagens/asm-1-demanda/resposta', ['conversa' => 'asm-1', 'resposta' => 'asm-1-demanda-r1'])->assertOk();
    Progresso::create(['jogador_id' => $a->id, 'tarefa' => 'asm-1', 'concluida_em' => now(), 'pontos' => 50, 'modo' => 'facil']);

    segComo($b);
    $fase = json_encode($this->get('/fase/1')->viewData('page')['props']);
    expect($fase)->not->toContain('asm-1-demanda-reacao')->not->toContain('NOME-DO-PERSONAGEM-A');
    expect(json_encode($this->get('/fase/1')->viewData('page')['props']['mesa'] ?? null))->not->toContain('"resposta":"asm-1-demanda-r1"');

    foreach (['/ranking', '/jogador/ana-a'] as $url) {
        expect($this->get($url)->getContent())->not->toContain('NOME-DO-PERSONAGEM-A');
    }
});
