<?php

use App\Contas\Jogador;
use App\Contas\PerfilDoJogador;
use App\Contas\Ranking;
use App\Contas\TrocaDeProgresso;
use App\Correcao\Tentativa;
use App\Jornada\Progresso;

/** Um jogador com tarefas concluídas. `$feitas`: id da tarefa => pontos (ou [pontos, modo, com_ajuda, minutos desde 2026-12-20]). */
function jogadorComProgresso(string $apelido, array $feitas, array $extra = []): Jogador
{
    $jogador = Jogador::create(['apelido' => $apelido, 'nome' => 'Nome Verdadeiro '.$apelido, 'email' => $apelido.'@exemplo.com.br', 'password' => 'senha-secreta-123'] + $extra);
    foreach ($feitas as $tarefa => $dado) {
        [$pontos, $modo, $ajuda, $minuto] = array_pad((array) $dado, 4, null);
        Progresso::create([
            'jogador_id' => $jogador->id,
            'tarefa' => $tarefa,
            'concluida_em' => now()->setDate(2026, 12, 20)->setTime(10, 0)->addMinutes($minuto ?? 0),
            'modo' => $modo ?? 'normal',
            'com_ajuda' => $ajuda ?? false,
            'pontos' => $pontos,
        ]);
    }

    return $jogador;
}

function ordemDoRanking(): array
{
    return array_map(fn ($l) => $l['jogador'], app(Ranking::class)->pagina(1)['linhas']);
}

it('conta só as tarefas das fases com corretor no servidor (versão 1)', function () {
    $ids = app(Ranking::class)->tarefasQueContam();

    expect($ids)->toContain('asm-1', 'sql-3', 'md-5')
        ->and($ids)->not->toContain('c-1', 'php-1', 'js-1')
        ->and($ids)->toHaveCount(15);
});

it('soma os pontos já calculados no progresso (modo e pistas) e ignora o que não vale', function () {
    jogadorComProgresso('ana', ['asm-1' => 100, 'asm-2' => 150, 'sql-1' => 50]);
    jogadorComProgresso('bia', ['asm-1' => 100, 'asm-2' => [100, 'normal', true], 'c-1' => 100, 'js-1' => 100]);
    jogadorComProgresso('caio', ['asm-1' => 100], ['fora_do_ranking' => true]);
    $sem = jogadorComProgresso('dani', []);
    Progresso::create(['jogador_id' => $sem->id, 'tarefa' => 'asm-1', 'concluida_em' => null, 'pontos' => 999]);

    $linhas = app(Ranking::class)->pagina(1)['linhas'];

    expect($linhas)->toBe([
        ['posicao' => 1, 'jogador' => 'ana', 'pontos' => 300, 'tarefas' => 3],
        ['posicao' => 2, 'jogador' => 'bia', 'pontos' => 100, 'tarefas' => 1],
    ]);
});

it('desempata por pontos, depois tarefas, depois quem concluiu a última tarefa primeiro, depois o mais antigo', function () {
    jogadorComProgresso('f-tarde', ['asm-1' => [100, 'normal', false, 30]]);
    jogadorComProgresso('e-cedo', ['asm-1' => [100, 'normal', false, 10]]);
    jogadorComProgresso('d-duas', ['asm-1' => 50, 'asm-2' => [50, 'normal', false, 99]]);
    jogadorComProgresso('c-pontos', ['asm-1' => 101]);
    jogadorComProgresso('b-igual-1', ['sql-1' => [100, 'normal', false, 20]]);
    jogadorComProgresso('a-igual-2', ['sql-2' => [100, 'normal', false, 20]]);

    // 101 > 100; entre os de 100: 2 tarefas > 1; entre os de 1 tarefa, a que terminou mais cedo; depois o id menor.
    expect(ordemDoRanking())->toBe(['c-pontos', 'd-duas', 'e-cedo', 'b-igual-1', 'a-igual-2', 'f-tarde']);
});

it('mostra a posição certa de cada jogador, a mesma da lista', function () {
    $ordem = ['c-pontos' => 101, 'e-cedo' => 100, 'x-baixo' => 10];
    foreach ($ordem as $apelido => $pontos) {
        jogadorComProgresso($apelido, ['asm-1' => $pontos]);
    }

    foreach (array_keys($ordem) as $i => $apelido) {
        $id = Jogador::where('apelido', $apelido)->value('id');
        expect(app(Ranking::class)->situacaoDe($id)['posicao'])->toBe($i + 1);
    }
});

it('pagina de 25 em 25 com posições seguidas, e corrige página fora do limite', function () {
    foreach (range(1, 30) as $n) {
        jogadorComProgresso(sprintf('dev%02d', $n), ['asm-1' => 1000 - $n]);
    }

    $um = app(Ranking::class)->pagina(1);
    $dois = app(Ranking::class)->pagina(2);

    expect($um['linhas'])->toHaveCount(25)->and($um['total'])->toBe(30)->and($um['paginas'])->toBe(2)
        ->and($um['linhas'][0])->toMatchArray(['posicao' => 1, 'jogador' => 'dev01'])
        ->and($dois['linhas'])->toHaveCount(5)
        ->and($dois['linhas'][0])->toMatchArray(['posicao' => 26, 'jogador' => 'dev26'])
        ->and(app(Ranking::class)->pagina(99)['pagina'])->toBe(2)
        ->and(app(Ranking::class)->pagina(-4)['pagina'])->toBe(1);
});

it('a tela do ranking nunca traz e-mail, nome, id nem senha', function () {
    jogadorComProgresso('ana', ['asm-1' => 100]);
    $semApelido = Jogador::create(['nome' => 'Fulano Verdadeiro', 'email' => 'fulano@exemplo.com.br', 'password' => 'outra-senha-123']);
    Progresso::create(['jogador_id' => $semApelido->id, 'tarefa' => 'asm-1', 'concluida_em' => now(), 'pontos' => 90]);

    $resposta = $this->get('/ranking')->assertOk()->assertInertia(fn ($p) => $p->component('Ranking')->has('linhas', 2));
    $corpo = $resposta->getContent();

    expect($corpo)->not->toContain('exemplo.com.br')->not->toContain('Verdadeiro')->not->toContain('senha')->not->toContain('password')
        ->and($corpo)->toContain($semApelido->codigo_publico);
    expect($semApelido->codigo_publico)->toMatch('/^dev-[a-z0-9]{6}$/');
});

it('a posição do próprio jogador aparece mesmo em outra página', function () {
    foreach (range(1, 30) as $n) {
        jogadorComProgresso(sprintf('dev%02d', $n), ['asm-1' => 1000 - $n]);
    }
    $this->actingAs(Jogador::where('apelido', 'dev28')->first());

    $this->get('/ranking?pagina=1')->assertInertia(fn ($p) => $p->where('eu.situacao.posicao', 28)->where('eu.jogador', 'dev28'));
});

describe('perfil', function () {
    it('mostra tarefas por modo, pontos e tempo, sem dados pessoais', function () {
        $j = jogadorComProgresso('ana', [
            'asm-1' => [50, 'facil'],
            'asm-2' => [100, 'normal'],
            'asm-3' => [225, 'dificil'],
            'asm-4' => [0, 'facil', true],
        ]);
        // Primeiro envio 5 minutos antes de concluir a asm-2.
        $envio = Tentativa::create(['jogador_id' => $j->id, 'tarefa' => 'asm-2', 'chave' => 'k1', 'codigo' => 'SEGREDO-DO-CODIGO', 'modo' => 'normal']);
        $envio->forceFill(['criado_em' => now()->setDate(2026, 12, 20)->setTime(9, 55)])->save();

        $resposta = $this->get('/jogador/ana')->assertOk();
        $perfil = $resposta->viewData('page')['props']['perfil'];

        expect($perfil['jogador'])->toBe('ana')
            ->and($perfil['resumo'])->toMatchArray(['tarefas' => 3, 'pontos' => 375, 'com_ajuda' => 1, 'tempo_s' => 300])
            ->and($perfil['por_modo']['facil'])->toMatchArray(['tarefas' => 1, 'pontos' => 50])
            ->and($perfil['por_modo']['normal'])->toMatchArray(['tarefas' => 1, 'pontos' => 100])
            ->and($perfil['por_modo']['dificil'])->toMatchArray(['tarefas' => 1, 'pontos' => 225])
            ->and($perfil['ranking']['posicao'])->toBe(1)
            // Na versão 1 as fases ativas são 3, com cinco tarefas cada: o total do jogo é o das ativas, não o das que contam.
            ->and($perfil['resumo']['de'])->toBe(15)
            ->and($perfil['resumo']['total_do_jogo'])->toBe(15);

        $corpo = $resposta->getContent();
        expect($corpo)->not->toContain('exemplo.com.br')->not->toContain('Verdadeiro')->not->toContain('SEGREDO-DO-CODIGO');
    });

    it('lista só os campos previstos (nada a mais pode vazar sem quebrar este teste)', function () {
        jogadorComProgresso('ana', ['asm-1' => 100]);
        $perfil = app(PerfilDoJogador::class)->montar(Jogador::where('apelido', 'ana')->first());

        expect(array_keys($perfil))->toBe(['jogador', 'ranking', 'resumo', 'por_modo', 'fases', 'navegador'])
            ->and(array_keys($perfil['fases'][0]['tarefas'][0]))->toBe(['id', 'nome', 'modo', 'pontos', 'com_ajuda', 'tempo_s']);
    });

    it('mostra as fases na ordem das épocas, não na ordem dos corretores', function () {
        jogadorComProgresso('ana', ['asm-1' => 100]);
        $perfil = app(PerfilDoJogador::class)->montar(Jogador::where('apelido', 'ana')->first());

        expect(array_column($perfil['fases'], 'ano'))->toBe([1985, 2005, 2026]);
    });

    it('abre pelo código público de quem não escolheu apelido', function () {
        $j = Jogador::create([]);
        Progresso::create(['jogador_id' => $j->id, 'tarefa' => 'asm-1', 'concluida_em' => now(), 'pontos' => 100]);

        $this->get('/jogador/'.$j->codigo_publico)->assertOk()->assertInertia(fn ($p) => $p->where('perfil.jogador', $j->codigo_publico));
        $this->get('/jogador/'.$j->id)->assertNotFound();
    });

    it('quem ficou fora do ranking tem perfil público 404, mas vê o próprio', function () {
        $j = jogadorComProgresso('ana', ['asm-1' => 100], ['fora_do_ranking' => true]);

        $this->get('/jogador/ana')->assertNotFound();
        $this->actingAs($j)->get('/perfil')->assertOk()->assertInertia(fn ($p) => $p->component('Perfil')->where('perfil.jogador', 'ana')->where('meu.fora_do_ranking', true));
    });

    it('apelido inexistente é 404, e /perfil sem jogador volta ao início', function () {
        $this->get('/jogador/ninguem')->assertNotFound();
        $this->get('/perfil')->assertRedirect('/');
    });
});

describe('preferências', function () {
    it('guarda apelido em minúsculas e a escolha de ficar fora, e o ranking acompanha', function () {
        $j = jogadorComProgresso('ana', ['asm-1' => 100]);

        $this->actingAs($j)->put('/perfil', ['apelido' => '  Ana_Dev  ', 'fora_do_ranking' => false])->assertRedirect('/perfil');
        expect($j->refresh()->apelido)->toBe('ana_dev')->and(ordemDoRanking())->toBe(['ana_dev']);

        $this->put('/perfil', ['apelido' => 'ana_dev', 'fora_do_ranking' => true])->assertRedirect('/perfil');
        expect(ordemDoRanking())->toBe([]);
    });

    it('apelido vazio volta ao código público', function () {
        $j = jogadorComProgresso('ana', ['asm-1' => 100]);

        $this->actingAs($j)->put('/perfil', ['apelido' => '', 'fora_do_ranking' => false])->assertRedirect('/perfil');

        expect($j->refresh()->apelido)->toBeNull()->and(ordemDoRanking())->toBe([$j->codigo_publico]);
    });

    it('recusa apelido ruim', function (string $apelido) {
        $j = Jogador::create([]);

        $this->actingAs($j)->put('/perfil', ['apelido' => $apelido, 'fora_do_ranking' => false])->assertSessionHasErrors('apelido');

        expect($j->refresh()->apelido)->toBeNull();
    })->with([
        'curto' => 'ab',
        'longo' => str_repeat('a', 21),
        'com arroba' => 'ana@exemplo.com.br',
        'com ponto' => 'ana.dev',
        'com espaço' => 'ana dev',
        'acento' => 'ação',
        'html' => '<b>ana</b>',
        'reservado' => 'admin',
        'imita código' => 'dev-abc123',
        'começa com traço' => '-ana',
        'palavrão' => 'porra',
        'palavrão disfarçado' => 'c4r4lh0_dev',
    ]);

    it('apelido gravado antes do filtro que cai nele volta ao código público', function () {
        $ruim = jogadorComProgresso('p0rr4', ['asm-1' => 100]);
        $bom = jogadorComProgresso('cuscuz', ['asm-1' => 90]);

        $this->artisan('apelidos:limpar --listar')->expectsOutputToContain('1 apelido(s) cairiam')->assertExitCode(0);
        expect($ruim->refresh()->apelido)->toBe('p0rr4');

        $this->artisan('apelidos:limpar')->assertExitCode(0);
        expect($ruim->refresh()->apelido)->toBeNull()
            ->and($bom->refresh()->apelido)->toBe('cuscuz')
            ->and(ordemDoRanking())->toBe([$ruim->codigo_publico, 'cuscuz'])
            ->and($ruim->codigo_publico)->toMatch('/^dev-[a-z0-9]{6}$/');
    });

    it('recusa apelido repetido, mesmo com outras maiúsculas', function () {
        jogadorComProgresso('ana', []);
        $outro = Jogador::create([]);

        $this->actingAs($outro)->put('/perfil', ['apelido' => 'ANA', 'fora_do_ranking' => false])->assertSessionHasErrors('apelido');
        $this->put('/perfil', ['apelido' => 'ana', 'fora_do_ranking' => false])->assertSessionHasErrors('apelido');
    });

    it('o jogador pode salvar o próprio apelido de novo', function () {
        $j = jogadorComProgresso('ana', []);

        $this->actingAs($j)->put('/perfil', ['apelido' => 'ana', 'fora_do_ranking' => false])->assertSessionHasNoErrors();
    });

    it('sem jogador não muda nada', function () {
        $this->put('/perfil', ['apelido' => 'ana', 'fora_do_ranking' => false])->assertRedirect('/');
    });

    it('ignora campos que não são do formulário (id, pontos, e-mail)', function () {
        $a = jogadorComProgresso('ana', ['asm-1' => 100]);
        $b = jogadorComProgresso('bia', []);

        $this->actingAs($b)->put('/perfil', ['apelido' => 'bia2', 'fora_do_ranking' => false, 'id' => $a->id, 'jogador_id' => $a->id, 'email' => 'x@y.com', 'pontos' => 9999])->assertSessionHasNoErrors();

        expect($a->refresh()->apelido)->toBe('ana')->and($b->refresh()->apelido)->toBe('bia2')->and($b->email)->toBe('bia@exemplo.com.br');
    });
});

it('um jogo de verdade: a tarefa aprovada no Normal rende 100 e entra no ranking', function () {
    $this->post('/visitante');
    $this->postJson('/tarefas/asm-1/tentativas', ['codigo' => solucao('asm-1'), 'chave' => 'k-real'])->assertCreated()->assertJsonPath('concluida', true);

    expect(Progresso::first()->pontos)->toBe(100)
        ->and(app(Ranking::class)->pagina(1)['linhas'][0])->toMatchArray(['pontos' => 100, 'tarefas' => 1]);
});

it('ao manter o progresso do visitante, o apelido e a escolha de ranking da conta vêm junto', function () {
    $conta = jogadorComProgresso('ana_conta', [], ['fora_do_ranking' => true]);
    $visitante = Jogador::create(['email' => null]);
    $semApelido = new TrocaDeProgresso;

    $assumiu = $semApelido->manterVisitante($visitante, $conta);

    expect($assumiu->apelido)->toBe('ana_conta')->and($assumiu->fora_do_ranking)->toBeTrue()->and($assumiu->email)->toBe('ana_conta@exemplo.com.br');
});

it('o perfil próprio traz o nome da conta (só para o dono); visitante não tem', function () {
    $conta = Jogador::create(['nome' => 'Celular Teste', 'email' => 'c@exemplo.com', 'password' => 'senha-forte-1', 'apelido' => 'celular']);
    $this->actingAs($conta)->get('/perfil')->assertInertia(fn ($p) => $p->where('meu.nome', 'Celular Teste')->where('perfil.jogador', 'celular'));

    $visitante = Jogador::create();
    $this->actingAs($visitante)->get('/perfil')->assertInertia(fn ($p) => $p->where('meu.nome', null));

    $this->get('/jogador/celular')->assertInertia(fn ($p) => $p->where('meu', null));
});
