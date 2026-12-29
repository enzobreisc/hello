<?php

use App\Contas\Jogador;
use App\Contas\Ranking;
use App\Correcao\Tentativa;
use App\Jornada\CatalogoDeTarefas;
use App\Jornada\Dialogos\ProgressoDoRoteiro;
use App\Jornada\Progresso;
use App\Jornada\RotaDaJornada;

/**
 * A rota da versão 2: as seis fases ativas, as cinco viagens, o final. As fases de Assembly, SQL e IA são corrigidas no
 * servidor (aqui entram como concluídas, o corretor delas tem teste próprio); C, PHP e JavaScript passam pelo fluxo
 * de verdade do navegador: casos, selo e resultados.
 */
beforeEach(function () {
    config(['hello.fases_ativas' => [1, 2, 3, 4, 5, 6]]);
});

function enviarPeloNavegador(string $tarefa): void
{
    $t = app(CatalogoDeTarefas::class)->tarefa($tarefa);
    $selo = test()->getJson("/tarefas/{$tarefa}/casos")->assertOk()->json('selo');
    $resultados = collect($t->etapasParaNavegador())->flatMap(fn ($e) => $e['testes'])
        ->map(fn ($x) => ['id' => $x['id'], 'passou' => true, 'mensagem' => null])->all();

    test()->postJson("/tarefas/{$tarefa}/tentativas", ['codigo' => '/* solução */', 'chave' => 'k-'.uniqid(), 'selo' => $selo, 'resultados' => $resultados])
        ->assertCreated()->assertJsonPath('situacao', 'aprovada')->assertJsonPath('concluida', true);
}

function fecharNoServidor(Jogador $jogador, int $fase): void
{
    foreach (app(CatalogoDeTarefas::class)->fase($fase)->tarefas as $tarefa) {
        Progresso::create(['jogador_id' => $jogador->id, 'tarefa' => $tarefa->id, 'concluida_em' => now(), 'pontos' => 100]);
    }
}

it('todas as fases e viagens existem na rota padrão da versão 2', function () {
    entrarComTudoFechado();
    $rota = RotaDaJornada::daConfig();

    expect($rota->ativas())->toBe([1, 2, 3, 4, 5, 6]);
    foreach ([1, 2, 3, 4, 5] as $n) {
        expect($rota->roteiroDaViagem($n))->toBe("viagem{$n}")->and($rota->proximaDe($n))->toBe($n + 1);
    }
    expect($rota->proximaDe(6))->toBeNull();
    foreach ([1, 2, 3, 4, 5, 6] as $n) {
        $proxima = $n === 6 ? '/final' : "/viagem/{$n}";
        $this->get("/fase/{$n}")->assertOk()->assertInertia(fn ($p) => $p->component('Fase')->where('fase.numero', $n)->where('proxima', $proxima));
    }
    $this->get('/final')->assertOk();
});

it('cada viagem sai da época da fase de onde vem e chega na da fase seguinte', function () {
    entrarComTudoFechado();
    $anos = [1 => 1985, 2 => 1989, 3 => 2000, 4 => 2005, 5 => 2015, 6 => 2026];
    foreach ([1, 2, 3, 4, 5] as $n) {
        $this->get("/viagem/{$n}")->assertOk()->assertInertia(fn ($p) => $p
            ->component('Viagem')
            ->where('roteiro.id', "viagem{$n}")
            ->where('roteiro.de_ano', $anos[$n])
            ->where('roteiro.para_ano', $anos[$n + 1])
            ->where('numero', $n)
            ->where('proxima.fase', $n + 1)
            ->where('proxima.linguagem', app(CatalogoDeTarefas::class)->fase($n + 1)->linguagem));
    }
    $this->get('/viagem/6')->assertNotFound();
});

it('joga as seis fases: progresso, pontos, viagens e final, com o navegador fora do ranking', function () {
    $this->post('/visitante');
    $jogador = Jogador::sole();
    $this->postJson('/modo', ['modo' => 'normal'])->assertSuccessful();

    foreach ([1, 2, 3, 4, 5, 6] as $fase) {
        // A viagem da fase anterior já foi vista (fim do laço): o jogo leva direto à fase.
        $esperado = $fase === 1 ? '/introducao' : "/fase/{$fase}";
        expect($this->get('/')->viewData('page')['props']['jornada']['destino'])->toBe($esperado);

        if (in_array($fase, [2, 3, 5], true)) {
            foreach (app(CatalogoDeTarefas::class)->fase($fase)->tarefas as $tarefa) {
                enviarPeloNavegador($tarefa->id);
            }
        } else {
            fecharNoServidor($jogador, $fase);
        }
        // Fase fechada: a cena que leva à seguinte é a viagem (ou o final); depois de vista, o jogo vai para a fase.
        if ($fase < 6) {
            expect($this->get('/')->viewData('page')['props']['jornada']['destino'])->toBe("/viagem/{$fase}");
            ProgressoDoRoteiro::create(['jogador_id' => $jogador->id, 'roteiro' => "viagem{$fase}", 'no' => 'fim', 'escolhas' => [], 'concluido_em' => now()]);
        }
    }

    expect($this->get('/')->viewData('page')['props']['jornada']['destino'])->toBe('/final');

    // C, PHP e JavaScript: 15 tarefas com pontos, todas de origem "navegador" e fora do ranking.
    $navegador = Progresso::whereIn('tarefa', collect([2, 3, 5])->flatMap(fn ($f) => collect(app(CatalogoDeTarefas::class)->fase($f)->tarefas)->pluck('id'))->all())->get();
    expect($navegador)->toHaveCount(15)
        ->and($navegador->every(fn ($p) => $p->conta_no_ranking === false && $p->pontos > 0))->toBeTrue()
        ->and(Tentativa::where('origem', 'navegador')->count())->toBe(15);

    $contam = app(Ranking::class)->tarefasQueContam();
    foreach ($navegador as $p) {
        expect($contam)->not->toContain($p->tarefa);
    }

    $perfil = $this->get('/perfil')->assertOk()->viewData('page')['props']['perfil'];
    expect(array_column($perfil['navegador'], 'numero'))->toBe([2, 3, 5])
        ->and(array_column($perfil['navegador'], 'feitas'))->toBe([5, 5, 5])
        ->and(array_sum(array_column($perfil['navegador'], 'pontos')))->toBe((int) $navegador->sum('pontos'))
        ->and($perfil['resumo']['pontos'])->toBe(1500); // só as 15 tarefas do servidor (3 fases x 5 x 100)
});

it('o padrão da config, sem HELLO_FASES_ATIVAS, são as seis fases', function () {
    $antes = [$_ENV['HELLO_FASES_ATIVAS'] ?? null, $_SERVER['HELLO_FASES_ATIVAS'] ?? null, getenv('HELLO_FASES_ATIVAS')];
    unset($_ENV['HELLO_FASES_ATIVAS'], $_SERVER['HELLO_FASES_ATIVAS']);
    putenv('HELLO_FASES_ATIVAS');
    try {
        $config = require config_path('hello.php');
    } finally {
        if ($antes[0] !== null) {
            $_ENV['HELLO_FASES_ATIVAS'] = $antes[0];
        }
        if ($antes[1] !== null) {
            $_SERVER['HELLO_FASES_ATIVAS'] = $antes[1];
        }
        if ($antes[2] !== false) {
            putenv("HELLO_FASES_ATIVAS={$antes[2]}");
        }
    }

    expect($config['fases_ativas'])->toBe([1, 2, 3, 4, 5, 6])
        ->and(array_keys($config['corretores_navegador']))->toBe([2, 3, 5])
        ->and(array_keys($config['corretores']))->not->toContain(2, 3, 5);
});
