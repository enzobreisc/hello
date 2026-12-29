<?php

use App\BancoDescartavel\Limites;
use App\Contas\Jogador;
use App\Correcao\CorretorRestringivel;
use App\Correcao\ResultadoDeTeste;
use App\Correcao\Tentativa;
use App\Dificuldade\ErrosDidaticos;
use App\Dificuldade\Modo;
use App\Dificuldade\Restricoes;
use App\Dificuldade\SolucaoVista;
use App\Dificuldade\UsoDePista;
use App\Jornada\CatalogoDeTarefas;
use App\Jornada\Progresso;
use App\Jornada\Tarefa;
use App\Montador\CorretorAssembly;
use Illuminate\Support\Facades\Cache;

/**
 * Corretor de mentira: passa as N primeiras etapas e reprova o resto com a mensagem escolhida.
 * Guarda as restrições que recebeu, para provar o que o servidor repassa em cada modo.
 */
class CorretorDeModoTeste implements CorretorRestringivel
{
    public static int $etapasQuePassam = 0;

    public static string $mensagem = 'AX não terminou com o valor esperado.';

    public static ?Restricoes $recebida = null;

    public ?Restricoes $minhas = null;

    public static function reiniciar(): void
    {
        self::$etapasQuePassam = 0;
        self::$mensagem = 'AX não terminou com o valor esperado.';
        self::$recebida = null;
    }

    public function comRestricoes(Restricoes $restricoes): static
    {
        $copia = clone $this;
        $copia->minhas = $restricoes;
        self::$recebida = $restricoes;

        return $copia;
    }

    public function corrigir(Tentativa $tentativa, Tarefa $tarefa): array
    {
        $saida = [];
        foreach ($tarefa->etapas as $i => $etapa) {
            foreach ((array) $etapa['testes'] as $t) {
                $passou = $i < self::$etapasQuePassam;
                $saida[] = new ResultadoDeTeste((string) $t['nome'], $passou, $passou ? null : self::$mensagem);
            }
        }

        return $saida;
    }
}

const SEGREDOS_DO_FIXTURE = ['SEGREDO-SOL-1', 'SEGREDO-SOL-2', 'SEGREDO-SOL-3', '73317', '4242', '9191', '2717', 'restricoes', 'max_instrucoes', 'cota_pedidos', 'solucao_comentada', 'linhas_maximas', 'max_tentativas_por_etapa'];

beforeEach(function () {
    CorretorDeModoTeste::reiniciar();
    config([
        'hello.corretores' => [1 => CorretorDeModoTeste::class],
        'hello.dificuldade.pasta' => base_path('tests/Fixtures/dificuldade'),
    ]);
    $this->n = 0;
});

function jogadorNoModo(Modo $modo): Jogador
{
    // Um jogador novo por chamada: o modo de uma etapa em andamento não se mistura com o do teste anterior.
    // Visitante só sai confirmando (`apagar`), e sair apaga o jogador antigo.
    test()->post('/sair', ['apagar' => true]);
    test()->post('/visitante');

    return mudarPreferencia($modo);
}

/** Muda a preferência direto no banco. O guard guarda o jogador entre os pedidos de um mesmo teste, então esquece-o. */
function mudarPreferencia(Modo $modo): Jogador
{
    $jogador = Jogador::query()->latest('id')->firstOrFail();
    $jogador->update(['modo' => $modo]);
    auth()->forgetGuards();

    return $jogador;
}

function enviarNoModo(string $tarefa = 'asm-1', string $codigo = 'NOP')
{
    static $contador = 0;

    return test()->postJson("/tarefas/{$tarefa}/tentativas", ['codigo' => $codigo, 'chave' => 'k'.++$contador.'-'.uniqid()]);
}

function paginaDaFase(int $fase = 1): array
{
    return test()->get("/fase/{$fase}")->viewData('page')['props'];
}

function estadoDe(string $tarefa = 'asm-1'): array
{
    return paginaDaFase()['progresso']['tarefas'][$tarefa];
}

function semSegredos(string $corpo, string $onde): void
{
    foreach (SEGREDOS_DO_FIXTURE as $segredo) {
        expect(str_contains($corpo, $segredo))->toBeFalse("{$onde} vazou '{$segredo}'");
    }
}

// ---------------------------------------------------------------- escolha e guarda do modo

it('o modo começa em normal e a escolha fica guardada no jogador (visitante e conta)', function () {
    $this->post('/visitante');
    $jogador = Jogador::query()->latest('id')->firstOrFail();
    expect($jogador->modo)->toBe(Modo::Normal);

    $this->postJson('/modo', ['modo' => 'facil'])->assertOk()->assertJsonPath('modo', 'facil');
    expect($jogador->fresh()->modo)->toBe(Modo::Facil);

    // Virar conta mantém o mesmo registro, e a escolha vai junto.
    $jogador->fresh()->virarConta('Ana', 'ana@exemplo.com.br', 'segredo-forte');
    expect(Jogador::find($jogador->id)->modo)->toBe(Modo::Facil)
        ->and(Jogador::find($jogador->id)->ehVisitante())->toBeFalse();

    $this->get('/fase/1')->assertInertia(fn ($p) => $p->where('dificuldade.modo', 'facil')->where('jogador.modo', 'facil'));
});

it('quem ainda não entrou deixa a escolha na sessão e ela vale quando o visitante nasce', function () {
    $this->postJson('/modo', ['modo' => 'dificil'])->assertOk()->assertJsonPath('guardado', 'sessao');
    $this->get('/modo')->assertInertia(fn ($p) => $p->component('Modo')->where('atual', 'dificil')->has('modos', 3));

    $this->post('/visitante');
    expect(Jogador::query()->latest('id')->firstOrFail()->modo)->toBe(Modo::Dificil);
});

it('modo desconhecido é recusado e a tela de escolha lista os três cartões', function () {
    jogadorNoModo(Modo::Normal);
    $this->postJson('/modo', ['modo' => 'impossivel'])->assertStatus(422);
    $this->get('/modo')->assertInertia(fn ($p) => $p
        ->where('modos.0.id', 'facil')->where('modos.1.id', 'normal')->where('modos.2.id', 'dificil')
        ->where('modos.0.multiplicador', 0.5)->where('modos.2.multiplicador', 1.5)
        ->where('primeiraFase', 1));
});

// ---------------------------------------------------------------- o que cada modo entrega na página

it('Fácil: código inicial guiado, passos, glossário, guia e nenhuma restrição na página', function () {
    jogadorNoModo(Modo::Facil);
    $props = paginaDaFase();
    $tarefa = $props['fase']['tarefas'][0];

    expect($tarefa['code'])->toBe('; FACIL etapa 1 ____')->and($tarefa['hl'])->toBe(-1);
    expect($props['dificuldade']['tarefas']['asm-1'])
        ->toMatchArray(['modo' => 'facil', 'guia' => true, 'desafio_extra' => null])
        ->and($props['dificuldade']['tarefas']['asm-1']['facil']['passos'])->toHaveCount(2)
        ->and($props['dificuldade']['tarefas']['asm-1']['facil']['glossario'][0]['termo'])->toBe('registrador');
    // Os testes mostram o nome no Fácil.
    expect($tarefa['etapas'][0]['testes'][0]['nome'])->toBe('soma da lista de exemplo');
    semSegredos(json_encode($props, JSON_UNESCAPED_UNICODE), 'props do Fácil');
});

it('Normal: o código da tarefa, guia disponível e nada do conteúdo dos outros modos', function () {
    jogadorNoModo(Modo::Normal);
    $props = paginaDaFase();
    $tarefa = $props['fase']['tarefas'][0];

    expect($tarefa['code'])->not->toContain('FACIL')->and($tarefa['hl'])->toBeGreaterThanOrEqual(0)
        ->and($props['dificuldade']['tarefas']['asm-1'])->toMatchArray(['modo' => 'normal', 'guia' => true, 'facil' => null, 'desafio_extra' => null]);
    semSegredos(json_encode($props, JSON_UNESCAPED_UNICODE), 'props do Normal');
});

it('Difícil: código mínimo, desafio extra, sem guia e testes sem nome nos escondidos', function () {
    jogadorNoModo(Modo::Dificil);
    $props = paginaDaFase();
    $tarefa = $props['fase']['tarefas'][0];

    expect($tarefa['code'])->toBe('')
        ->and($props['dificuldade']['tarefas']['asm-1'])->toMatchArray(['modo' => 'dificil', 'guia' => false, 'facil' => null, 'desafio_extra' => 'DESAFIO-EXTRA: faça com poucas instruções.'])
        ->and($tarefa['etapas'][0]['testes'][0]['nome'])->toBe('Teste 1');
    // Nenhum teste escondido tem o nome na página (o texto do objetivo da etapa, esse sim, é público).
    foreach ($tarefa['etapas'] as $etapa) {
        foreach ($etapa['testes'] as $teste) {
            expect($teste['nome'])->toMatch('/^Teste \d+$/')->and($teste['id'])->toMatch('/^e\d+-t\d+$/');
        }
    }
    semSegredos(json_encode($props, JSON_UNESCAPED_UNICODE), 'props do Difícil');
    $this->getJson('/guias/asm')->assertNotFound();
});

// ---------------------------------------------------------------- guia da linguagem

it('o guia vem no Fácil e no Normal, nunca no Difícil, e só para as seis linguagens', function () {
    jogadorNoModo(Modo::Facil);
    $this->getJson('/guias/asm')->assertOk()->assertJsonPath('guia.titulo', 'Assembly 8086 em 10 minutos')
        ->assertJsonPath('guia.secoes.0.itens.0.codigo', 'MOV AX, 5')->assertJsonPath('guia.armadilhas.0', 'Esquecer de zerar o AX');
    mudarPreferencia(Modo::Normal);
    $this->getJson('/guias/asm')->assertOk();
    $this->getJson('/guias/sql')->assertNotFound(); // sem arquivo: cai para sem guia, sem erro
    $this->getJson('/guias/qualquer')->assertNotFound();
    $this->getJson('/guias/..%2F..%2F.env')->assertNotFound();
    mudarPreferencia(Modo::Dificil);
    $this->getJson('/guias/asm')->assertNotFound();
});

// ---------------------------------------------------------------- pistas

it('Fácil: todas as pistas, sem custo e sem tentar antes', function () {
    jogadorNoModo(Modo::Facil);
    foreach ([1, 2, 3] as $nivel) {
        $this->postJson('/tarefas/asm-1/pistas')->assertCreated()->assertJsonPath('nivel', $nivel)->assertJsonPath('dicas.gasto', 0);
    }
    $this->postJson('/tarefas/asm-1/pistas')->assertStatus(422)->assertJsonPath('erro', 'todas_liberadas');
    expect(estadoDe()['dicas']['liberadas'])->toHaveCount(3)->and(estadoDe()['dicas']['livres'])->toBeTrue();
});

it('Normal: uma por vez, depois de tentar, com custo', function () {
    jogadorNoModo(Modo::Normal);
    $this->postJson('/tarefas/asm-1/pistas')->assertStatus(409)->assertJsonPath('erro', 'tente_antes');
    enviarNoModo();
    $this->postJson('/tarefas/asm-1/pistas')->assertCreated()->assertJsonPath('dicas.gasto', 10);
});

it('Difícil: pista bloqueada, e as abertas em outro modo não aparecem', function () {
    jogadorNoModo(Modo::Facil);
    $this->postJson('/tarefas/asm-1/pistas')->assertCreated();
    // A pista abriu a etapa: o Difícil só vale depois de vencê-la. Em outra tarefa, sem registro, já vale.
    mudarPreferencia(Modo::Dificil);
    expect(estadoDe()['modo'])->toBe('facil'); // preso ao Fácil
    $this->postJson('/tarefas/asm-2/pistas')->assertForbidden()->assertJsonPath('erro', 'bloqueada');
    expect(estadoDe('asm-2')['dicas'])->toMatchArray(['total' => 0, 'liberadas' => []]);
});

it('tarefa concluída não libera mais pista: nada a pagar depois do fim', function () {
    $jogador = jogadorNoModo(Modo::Facil);
    Progresso::create(['jogador_id' => $jogador->id, 'tarefa' => 'asm-1', 'concluida_em' => now()]);

    $this->postJson('/tarefas/asm-1/pistas')->assertStatus(422)->assertJsonPath('erro', 'concluida');
    expect(UsoDePista::where('jogador_id', $jogador->id)->count())->toBe(0);
});

// ---------------------------------------------------------------- testes e erros por modo

it('Fácil: cada teste traz o que confere e o erro explicado quando a mensagem casa', function () {
    jogadorNoModo(Modo::Facil);
    $r = enviarNoModo()->assertCreated();
    $r->assertJsonPath('modo', 'facil')
        ->assertJsonPath('resultados.0.nome', 'soma da lista de exemplo')
        ->assertJsonPath('resultados.0.explicacao', 'EXPLICA-T1: confere a soma da lista de exemplo.')
        ->assertJsonPath('resultados.0.didatico.como_corrigir', 'Zere AX antes do laço')
        ->assertJsonPath('resultados.0.mensagem', 'AX não terminou com o valor esperado.');
    // Sem fixture para o teste, a explicação cai para o objetivo da etapa.
    expect($r->json('resultados.1.explicacao'))->toContain('Este teste confere');
    semSegredos($r->getContent(), 'resposta do Fácil');
});

it('Fácil: mensagem sem padrão conhecido não inventa explicação', function () {
    jogadorNoModo(Modo::Facil);
    CorretorDeModoTeste::$mensagem = 'Algo que ninguém previu.';
    enviarNoModo()->assertJsonPath('resultados.0.didatico', null);
});

it('Normal: nome, passou e a mensagem do corretor, sem explicação extra', function () {
    jogadorNoModo(Modo::Normal);
    $r = enviarNoModo()->assertCreated();
    $r->assertJsonPath('modo', 'normal')->assertJsonPath('resultados.0.mensagem', 'AX não terminou com o valor esperado.');
    expect($r->json('resultados.0'))->not->toHaveKey('explicacao')->not->toHaveKey('didatico');
    semSegredos($r->getContent(), 'resposta do Normal');
});

it('Difícil: só passou ou falhou e a categoria do erro, sem nome nem a mensagem', function () {
    jogadorNoModo(Modo::Dificil);
    $r = enviarNoModo()->assertCreated();
    expect($r->json('resultados.0'))->toBe(['nome' => 'Teste 1', 'passou' => false, 'mensagem' => 'resultado diferente do esperado'])
        ->and($r->json('resultados'))->not->toHaveCount(9) // as etapas futuras ficam bloqueadas
        ->and($r->json('etapas_bloqueadas'))->not->toBeEmpty();
    expect(collect($r->json('resultados'))->pluck('nome')->all())->each->toMatch('/^Teste \d$/');
    expect($r->getContent())->not->toContain('AX não terminou');
    semSegredos($r->getContent(), 'resposta do Difícil');
});

// ---------------------------------------------------------------- tentativas e restrições do Difícil

it('Difícil: o limite de tentativas por etapa vale no servidor e a recusa não grava tentativa', function () {
    $jogador = jogadorNoModo(Modo::Dificil);
    foreach ([1, 2, 3] as $_) {
        enviarNoModo()->assertCreated();
    }
    expect(estadoDe()['tentativas'])->toBe(['usadas' => 3, 'limite' => 3, 'restantes' => 0]);

    $antes = Tentativa::count();
    enviarNoModo()->assertStatus(422)->assertJsonPath('situacao', 'sem_tentativas');
    expect(Tentativa::count())->toBe($antes);
});

it('Difícil: esgotadas as tentativas, trocar de modo destrava e a tarefa continua', function () {
    jogadorNoModo(Modo::Dificil);
    foreach ([1, 2, 3] as $_) {
        enviarNoModo();
    }
    expect(estadoDe()['travado'])->toBeFalse();
    $this->postJson('/modo', ['modo' => 'normal', 'tarefa' => 'asm-1'])->assertOk();
    $r = enviarNoModo()->assertCreated()->assertJsonPath('modo', 'normal');
    expect($r->json('estado.modo'))->toBe('normal')->and(estadoDe()['travado'])->toBeTrue();
});

it('o Difícil repassa as restrições ao corretor; Fácil e Normal não', function () {
    foreach ([Modo::Facil, Modo::Normal] as $modo) {
        CorretorDeModoTeste::reiniciar();
        jogadorNoModo($modo);
        enviarNoModo('asm-1');
        expect(CorretorDeModoTeste::$recebida)->toBeNull();
    }

    CorretorDeModoTeste::reiniciar();
    jogadorNoModo(Modo::Dificil);
    enviarNoModo('asm-1');
    $r = CorretorDeModoTeste::$recebida;
    expect($r)->toBeInstanceOf(Restricoes::class)
        ->and($r->asmMaxInstrucoes)->toBe(73317)->and($r->sqlTempoMs)->toBe(4242)->and($r->sqlLinhasMaximas)->toBe(9191)
        ->and($r->mdPassos)->toBe(3)->and($r->mdCotaPedidos)->toBe(2717)->and($r->maxTentativasPorEtapa)->toBe(3);
});

// ---------------------------------------------------------------- travas: modo no meio da etapa

it('no meio da etapa o servidor recusa trocar de modo (409) e o modo da tarefa continua o mesmo', function () {
    $jogador = jogadorNoModo(Modo::Facil);
    enviarNoModo()->assertCreated();
    expect(estadoDe()['travado'])->toBeTrue();

    $this->postJson('/modo', ['modo' => 'dificil', 'tarefa' => 'asm-1'])->assertStatus(409)->assertJsonPath('erro', 'travado');
    expect($jogador->fresh()->modo)->toBe(Modo::Facil);

    // Burlar trocando a preferência sem avisar a tarefa também não vale: a etapa segue no Fácil.
    $this->postJson('/modo', ['modo' => 'dificil'])->assertOk();
    $r = enviarNoModo()->assertCreated();
    expect($r->json('modo'))->toBe('facil');
    expect(Tentativa::latest('id')->first()->modo)->toBe(Modo::Facil);
    // E outra tarefa, ainda sem registro, já vale a preferência nova.
    expect(estadoDe('asm-2')['modo'])->toBe('dificil');
});

it('pedir pista ou ver a solução também começa a etapa', function () {
    jogadorNoModo(Modo::Facil);
    $this->postJson('/tarefas/asm-1/pistas')->assertCreated();
    $this->postJson('/modo', ['modo' => 'dificil', 'tarefa' => 'asm-1'])->assertStatus(409);
});

it('entre uma etapa e outra o modo pode mudar, e a tarefa fica no modo mais fácil usado', function () {
    $jogador = jogadorNoModo(Modo::Facil);
    CorretorDeModoTeste::$etapasQuePassam = 1;
    enviarNoModo()->assertCreated(); // vence a etapa 1, reprova a 2
    expect(estadoDe())->toMatchArray(['etapa' => 2, 'travado' => false]);

    $this->postJson('/modo', ['modo' => 'dificil', 'tarefa' => 'asm-1'])->assertOk();
    expect(estadoDe()['modo'])->toBe('dificil');

    CorretorDeModoTeste::$etapasQuePassam = 3;
    $r = enviarNoModo()->assertCreated();
    expect($r->json('concluida'))->toBeTrue();
    // 100 de base x 0,5 do Fácil: o modo que vale é o mais fácil usado na tarefa.
    expect(Progresso::where('tarefa', 'asm-1')->first())->modo->toBe(Modo::Facil)->pontos->toBe(50);
    expect($jogador->id)->toBeGreaterThan(0);
});

// ---------------------------------------------------------------- solução comentada

it('Fácil: a solução comentada só abre depois de 5 falhas, por pedido, e só a da etapa atual', function () {
    $jogador = jogadorNoModo(Modo::Facil);
    $this->postJson('/tarefas/asm-1/solucao')->assertStatus(409)->assertJsonPath('erro', 'ainda_nao');
    foreach (range(1, 4) as $_) {
        enviarNoModo();
    }
    $this->postJson('/tarefas/asm-1/solucao')->assertStatus(409)->assertJsonPath('falhas', 4);
    expect(estadoDe()['ajuda_final_disponivel'])->toBeFalse();
    enviarNoModo();
    expect(estadoDe()['ajuda_final_disponivel'])->toBeTrue();
    // Disponível não é entregue: nada na página nem na resposta da tentativa.
    semSegredos(json_encode(paginaDaFase(), JSON_UNESCAPED_UNICODE), 'props com a solução liberada');

    $r = $this->postJson('/tarefas/asm-1/solucao')->assertOk()->assertJsonPath('etapa', 1)->assertJsonPath('com_ajuda', true);
    expect($r->json('solucao'))->toContain('SEGREDO-SOL-1')->not->toContain('SEGREDO-SOL-2')->not->toContain('SEGREDO-SOL-3');
    expect(SolucaoVista::where('jogador_id', $jogador->id)->where('tarefa', 'asm-1')->where('etapa', 1)->count())->toBe(1);

    // Pedir de novo não duplica o registro, e depois do pedido a página só diz que houve ajuda.
    $this->postJson('/tarefas/asm-1/solucao')->assertOk();
    expect(SolucaoVista::count())->toBe(1)->and(estadoDe()['com_ajuda'])->toBeTrue();
    semSegredos(json_encode(paginaDaFase(), JSON_UNESCAPED_UNICODE), 'props depois de ver a solução');
});

it('com a solução vista a tarefa conclui com 0 ponto, marcada com_ajuda e fora do ranking', function () {
    jogadorNoModo(Modo::Facil);
    foreach (range(1, 5) as $_) {
        enviarNoModo();
    }
    $this->postJson('/tarefas/asm-1/solucao')->assertOk();
    CorretorDeModoTeste::$etapasQuePassam = 3;
    $r = enviarNoModo()->assertCreated();

    $r->assertJsonPath('resumo.com_ajuda', true)->assertJsonPath('resumo.pontos', 0)->assertJsonPath('resumo.modo', 'facil');
    $linha = Progresso::where('tarefa', 'asm-1')->firstOrFail();
    expect($linha->com_ajuda)->toBeTrue()->and($linha->pontos)->toBe(0);
    semSegredos($r->getContent(), 'resposta da conclusão com ajuda');
});

it('Normal e Difícil nunca recebem a solução comentada', function (Modo $modo) {
    jogadorNoModo($modo);
    foreach (range(1, 6) as $_) {
        enviarNoModo();
    }
    $r = $this->postJson('/tarefas/asm-1/solucao')->assertForbidden();
    semSegredos($r->getContent(), 'recusa da solução');
    expect(SolucaoVista::count())->toBe(0);
})->with([Modo::Normal, Modo::Dificil]);

it('o pedido da solução exige estar logado', function () {
    $this->postJson('/tarefas/asm-1/solucao')->assertUnauthorized();
});

// ---------------------------------------------------------------- pontos

it('os pontos seguem o multiplicador do modo, o custo das pistas e o extra do Difícil', function (Modo $modo, int $esperado) {
    jogadorNoModo($modo);
    CorretorDeModoTeste::$etapasQuePassam = 3;
    $r = enviarNoModo()->assertCreated();
    $r->assertJsonPath('resumo.pontos', $esperado);
    expect($r->json('resumo.multiplicador'))->toEqual($modo->multiplicador());
    expect(paginaDaFase()['progresso']['pontos_total'])->toBe($esperado)
        ->and(estadoDe()['pontos'])->toBe($esperado);
})->with([
    'facil' => [Modo::Facil, 50],
    'normal' => [Modo::Normal, 100],
    'dificil' => [Modo::Dificil, 170], // 100 x 1,5 + 20 do arquivo
]);

it('pistas do Normal descontam antes do multiplicador', function () {
    jogadorNoModo(Modo::Normal);
    enviarNoModo();
    $this->postJson('/tarefas/asm-1/pistas')->assertCreated(); // -10
    CorretorDeModoTeste::$etapasQuePassam = 3;
    enviarNoModo()->assertJsonPath('resumo.pontos', 90)->assertJsonPath('resumo.custo_dicas', 10);
});

it('o desafio de fase vale mais', function () {
    jogadorNoModo(Modo::Normal);
    CorretorDeModoTeste::$etapasQuePassam = 3;
    enviarNoModo('asm-5')->assertJsonPath('resumo.pontos', 150);
});

// ---------------------------------------------------------------- arquivos ausentes e quebrados

it('sem arquivo da tarefa, o jogo segue: código da tarefa, sem conteúdo, e as regras do modo ainda valem', function (Modo $modo) {
    jogadorNoModo($modo);
    $tarefa = paginaDaFase()['fase']['tarefas'][1]; // asm-2 não tem arquivo
    expect($tarefa['code'])->not->toBe('')->and($tarefa['hl'])->toBeGreaterThanOrEqual(0)
        ->and(paginaDaFase()['dificuldade']['tarefas']['asm-2']['tem_conteudo'])->toBeFalse()
        ->and(paginaDaFase()['dificuldade']['tarefas']['asm-2']['facil'])->toBeNull();
    enviarNoModo('asm-2')->assertCreated();
})->with([Modo::Facil, Modo::Normal, Modo::Dificil]);

it('arquivo com JSON quebrado cai para o comportamento normal, sem erro 500', function () {
    jogadorNoModo(Modo::Facil);
    $tarefa = paginaDaFase()['fase']['tarefas'][2]; // asm-3 está quebrado
    expect($tarefa['code'])->not->toContain('FACIL')
        ->and(paginaDaFase()['dificuldade']['tarefas']['asm-3']['facil'])->toBeNull();
    $this->postJson('/tarefas/asm-3/solucao')->assertStatus(409);
});

it('Difícil sem arquivo usa o limite padrão de tentativas', function () {
    config(['hello.dificuldade.max_tentativas_padrao' => 2]);
    jogadorNoModo(Modo::Dificil);
    enviarNoModo('asm-2')->assertCreated();
    enviarNoModo('asm-2')->assertCreated();
    enviarNoModo('asm-2')->assertStatus(422);
});

// ---------------------------------------------------------------- restrições só apertam

it('uma restrição maior que o limite da fase é ignorada, e 0 usa o padrão', function () {
    expect(Restricoes::apertar(10000, 999999))->toBe(10000)
        ->and(Restricoes::apertar(10000, 0))->toBe(10000)
        ->and(Restricoes::apertar(10000, -5))->toBe(10000)
        ->and(Restricoes::apertar(10000, 50))->toBe(50);

    $r = Restricoes::deArray(['asm' => ['max_instrucoes_executadas' => 999999], 'md' => ['passos' => 99, 'cota_pedidos' => 1]]);
    expect($r->instrucoes(10000))->toBe(10000)->and($r->passosDoAgente(6))->toBe(1);
    expect(Restricoes::vazias()->passosDoAgente(6))->toBe(6);
});

it('o limite de instruções do Assembly aperta no Difícil e não passa do padrão', function () {
    $corretor = new CorretorAssembly;
    $tentativa = new Tentativa(['codigo' => solucao('asm-1')]);
    $tarefa = app(CatalogoDeTarefas::class)->tarefa('asm-1');

    $normal = collect($corretor->corrigir($tentativa, $tarefa))->every(fn ($r) => $r->passou);
    $apertado = collect($corretor->comRestricoes(new Restricoes(asmMaxInstrucoes: 3))->corrigir($tentativa, $tarefa))->contains(fn ($r) => ! $r->passou);
    $frouxo = collect($corretor->comRestricoes(new Restricoes(asmMaxInstrucoes: 9_999_999))->corrigir($tentativa, $tarefa))->every(fn ($r) => $r->passou);

    expect($normal)->toBeTrue()->and($apertado)->toBeTrue()->and($frouxo)->toBeTrue();
});

it('os limites de SQL só apertam', function () {
    $base = Limites::daConfig();
    $apertado = $base->restringir(new Restricoes(sqlTempoMs: 1000, sqlLinhasMaximas: 10));
    $frouxo = $base->restringir(new Restricoes(sqlTempoMs: 999_999, sqlLinhasMaximas: 999_999, sqlComandosMaximos: 999_999, sqlTamanhoMaximo: 999_999));
    $comandos = $base->restringir(new Restricoes(sqlComandosMaximos: 6, sqlTamanhoMaximo: 900));

    expect($apertado->tempoMs)->toBe(1000)->and($apertado->linhasMaximas)->toBe(10)
        ->and($frouxo->tempoMs)->toBe($base->tempoMs)->and($frouxo->linhasMaximas)->toBe($base->linhasMaximas)
        ->and($frouxo->comandosMaximos)->toBe($base->comandosMaximos)->and($frouxo->tamanhoMaximo)->toBe($base->tamanhoMaximo)
        ->and($comandos->comandosMaximos)->toBe(6)->and($comandos->tamanhoMaximo)->toBe(900)
        ->and($frouxo->tempoTotalMs)->toBe($base->tempoTotalMs)->and($frouxo->conexoes)->toBe($base->conexoes);
});

it('o padrão do erro aceita ... como "qualquer coisa", como nos arquivos de conteúdo', function () {
    $erros = [
        ['padrao' => 'O rótulo ... não foi definido', 'sintoma' => 's1', 'causa' => 'c', 'como_corrigir' => 'k'],
        ['padrao' => 'Falta a seção "## ..."', 'sintoma' => 's2', 'causa' => 'c', 'como_corrigir' => 'k'],
        ['padrao' => '/limite de \\d+ instru/i', 'sintoma' => 's3', 'causa' => 'c', 'como_corrigir' => 'k'],
    ];
    expect(ErrosDidaticos::casar($erros, 'O programa não foi montado. O rótulo FIM não foi definido (linha 4)')['sintoma'])->toBe('s1')
        ->and(ErrosDidaticos::casar($erros, 'Falta a seção "## Riscos" no plano')['sintoma'])->toBe('s2')
        ->and(ErrosDidaticos::casar($erros, 'passou do Limite de 10000 instruções')['sintoma'])->toBe('s3')
        ->and(ErrosDidaticos::casar($erros, 'algo que ninguém previu'))->toBeNull()
        ->and(ErrosDidaticos::casar($erros, null))->toBeNull();
});

it('a solução comentada só abre se o arquivo traz a solução daquela etapa', function () {
    jogadorNoModo(Modo::Facil);
    foreach (range(1, 5) as $_) {
        enviarNoModo('asm-2'); // sem arquivo de conteúdo
    }
    expect(estadoDe('asm-2')['falhas_na_etapa'])->toBe(5)->and(estadoDe('asm-2')['ajuda_final_disponivel'])->toBeFalse();
    $this->postJson('/tarefas/asm-2/solucao')->assertStatus(409);
});

it('os pontos do jogador somam todas as fases e a fase mostra a sua parte', function () {
    jogadorNoModo(Modo::Normal);
    CorretorDeModoTeste::$etapasQuePassam = 3;
    enviarNoModo('asm-1');
    enviarNoModo('asm-2');
    expect(paginaDaFase()['progresso'])->toMatchArray(['pontos_da_fase' => 200, 'pontos_total' => 200]);
});

// ---------------------------------------------------------------- vazamento zero, nos três modos

it('solução comentada, restrições e testes escondidos não aparecem em nenhuma resposta, em nenhum modo', function (Modo $modo) {
    jogadorNoModo($modo);
    $corpos = [];

    $corpos['pagina'] = json_encode(paginaDaFase(), JSON_UNESCAPED_UNICODE);
    $corpos['tentativa'] = enviarNoModo()->getContent();
    $corpos['tentativa 2'] = enviarNoModo()->getContent();
    $corpos['pista'] = $this->postJson('/tarefas/asm-1/pistas')->getContent();
    $corpos['guia'] = $this->getJson('/guias/asm')->getContent();
    $corpos['modo'] = $this->postJson('/modo', ['modo' => $modo->value, 'tarefa' => 'asm-1'])->getContent();
    $corpos['tela de escolha'] = json_encode($this->get('/modo')->viewData('page')['props'], JSON_UNESCAPED_UNICODE);
    $corpos['pagina depois'] = json_encode(paginaDaFase(), JSON_UNESCAPED_UNICODE);

    foreach ($corpos as $onde => $corpo) {
        semSegredos((string) $corpo, "{$modo->value}/{$onde}");
        expect(str_contains((string) $corpo, 'terminal'))->toBeFalse("{$modo->value}/{$onde} vazou 'terminal'");
    }
})->with([Modo::Facil, Modo::Normal, Modo::Dificil]);

it('nenhuma chave de props carrega solução ou restrição, para os três modos e depois de pedir ajuda', function () {
    jogadorNoModo(Modo::Facil);
    foreach (range(1, 5) as $_) {
        enviarNoModo();
    }
    $this->postJson('/tarefas/asm-1/solucao')->assertOk();

    foreach ([Modo::Facil, Modo::Normal, Modo::Dificil] as $modo) {
        mudarPreferencia($modo);
        $chaves = [];
        $achar = function ($d) use (&$achar, &$chaves) {
            if (is_array($d)) {
                foreach ($d as $k => $v) {
                    if (is_string($k)) {
                        $chaves[] = $k;
                    }
                    $achar($v);
                }
            }
        };
        $achar(paginaDaFase());
        expect($chaves)->not->toContain('solucao_comentada')->not->toContain('restricoes')->not->toContain('solucao')
            ->not->toContain('erros_comuns')->not->toContain('testes_escondidos');
    }
});

it('a tentativa com cache de pistas antigo não quebra a página (uso de Cache não é mais a fonte)', function () {
    jogadorNoModo(Modo::Normal);
    Cache::forever('pistas:1:asm-1', 3);
    expect(estadoDe()['dicas']['liberadas'])->toBe([]);
});

it('as pistas liberadas saem do servidor recortadas até a etapa do jogador, e a "quase a resposta" fica retida', function () {
    jogadorNoModo(Modo::Facil);
    $this->postJson('/tarefas/asm-1/pistas')->assertCreated();
    $this->postJson('/tarefas/asm-1/pistas')->assertCreated();
    $this->postJson('/tarefas/asm-1/pistas')->assertCreated();

    $r = enviarNoModo()->assertCreated();
    $pistas = collect($r->json('estado.dicas.liberadas'))->keyBy('nivel');

    expect($pistas)->toHaveCount(3)
        ->and($pistas[2]['texto'])->toContain('Etapa 1:')->not->toContain('Etapa 2:')->not->toContain('Etapa 3:')
        ->and($pistas[3]['retida'])->toBeTrue()
        ->and($pistas[3]['texto'])->not->toContain('XOR AX, AX')->not->toContain('JCXZ')
        ->and($pistas[1]['retida'])->toBeFalse();
    $solucao = app(CatalogoDeTarefas::class)->tarefa('asm-1')->extras['pistas'];
    expect($r->getContent())->not->toContain(substr($solucao['quase'], 0, 40));
});

it('depois de vencer a etapa 2, a resposta traz só os testes das etapas 1 e 2 e a etapa 3 vem como bloqueada (R2-1)', function () {
    jogadorNoModo(Modo::Facil);
    CorretorDeModoTeste::$etapasQuePassam = 2;

    $r = enviarNoModo()->assertCreated();

    expect($r->json('etapas_concluidas'))->toBe(2)
        ->and($r->json('resultados'))->toHaveCount(6)
        ->and(collect($r->json('resultados'))->every(fn ($t) => $t['passou']))->toBeTrue()
        ->and($r->json('etapas_bloqueadas'))->toBe([['n' => 3, 'testes' => 3]])
        // Nada de explicação de erro (a da etapa 1, por exemplo) colada num teste da etapa que ainda nem abriu.
        ->and(collect($r->json('resultados'))->pluck('didatico')->filter()->all())->toBe([]);
});

it('a tela de modo só abre com a pergunta na primeira vez; depois de escolher, vai direto aos cartões', function () {
    $this->get('/modo')->assertInertia(fn ($p) => $p->component('Modo')->where('jaEscolheu', false));

    $this->postJson('/modo', ['modo' => 'normal'])->assertOk();
    $this->get('/modo')->assertInertia(fn ($p) => $p->where('jaEscolheu', true)->where('atual', 'normal'));
});

it('conta com modo diferente do padrão também vê os cartões direto', function () {
    jogadorNoModo(Modo::Dificil);
    $this->get('/modo')->assertInertia(fn ($p) => $p->where('jaEscolheu', true));
});

it('a resposta de "Você já programou?" fica na conta: outra sessão (outro aparelho) não repete a pergunta', function () {
    $this->post('/visitante');
    $this->postJson('/modo', ['modo' => 'normal'])->assertOk();
    $jogador = Jogador::query()->latest('id')->firstOrFail();

    // Outro aparelho: sessão nova, mesmo jogador (modo continua o padrão, Normal).
    $this->flushSession();
    expect(session()->has('modo_escolhido'))->toBeFalse();

    $this->actingAs($jogador)->get('/modo')
        ->assertInertia(fn ($p) => $p->where('atual', 'normal')->where('jaEscolheu', true));
});

it('conta que ainda não respondeu a pergunta continua vendo a pergunta em qualquer aparelho', function () {
    $jogador = Jogador::create([]);

    $this->actingAs($jogador)->get('/modo')->assertInertia(fn ($p) => $p->where('jaEscolheu', false));
});

it('o visitante que escolheu o modo antes de existir já nasce com a pergunta respondida', function () {
    $this->postJson('/modo', ['modo' => 'normal'])->assertOk();
    $this->post('/visitante');
    $jogador = Jogador::query()->latest('id')->firstOrFail();

    $this->flushSession();

    $this->actingAs($jogador)->get('/modo')->assertInertia(fn ($p) => $p->where('jaEscolheu', true));
});
