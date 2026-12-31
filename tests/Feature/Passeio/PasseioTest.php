<?php

use App\Contas\Jogador;
use App\Contas\Ranking;
use App\Correcao\Corretor;
use App\Correcao\ResultadoDeTeste;
use App\Correcao\Tentativa;
use App\Dificuldade\SolucaoVista;
use App\Dificuldade\UsoDePista;
use App\Jornada\CatalogoDeTarefas;
use App\Jornada\Dialogos\ProgressoDoRoteiro;
use App\Jornada\Http\LimitesDeUso;
use App\Jornada\Progresso;
use App\Jornada\Tarefa;
use App\Passeio\PasseioConcluido;
use App\Passeio\PasseioVisto;

/** Corretor de mentira que aprova todos os testes: serve para provar a regra de ranking sem rodar Assembly. */
class CorretorQueAprovaNoPasseio implements Corretor
{
    public function corrigir(Tentativa $tentativa, Tarefa $tarefa): array
    {
        $saida = [];
        foreach ($tarefa->etapas as $etapa) {
            foreach ((array) $etapa['testes'] as $t) {
                $saida[] = new ResultadoDeTeste((string) $t['nome'], true, null);
            }
        }

        return $saida;
    }
}

beforeEach(function () {
    config([
        'hello.passeio.pasta' => base_path('tests/Fixtures/passeio'),
        'hello.fases_ativas' => [1, 2, 3, 4, 5, 6],
        'hello.corretores' => [1 => CorretorQueAprovaNoPasseio::class],
    ]);
});

/** Uma pasta temporária com um roteiro válido para cada tarefa da trilha (copiado de md-1). */
function pastaComTrilhaCompleta(): string
{
    $pasta = sys_get_temp_dir().'/passeio-'.uniqid();
    mkdir($pasta);
    $modelo = json_decode((string) file_get_contents(base_path('tests/Fixtures/passeio/md-1.json')), true, flags: JSON_THROW_ON_ERROR);
    foreach (config('hello.passeio.trilha') as $id) {
        file_put_contents("{$pasta}/{$id}.json", json_encode(['id' => $id] + $modelo, JSON_UNESCAPED_UNICODE));
    }
    config(['hello.passeio.pasta' => $pasta]);

    return $pasta;
}

function removerPasta(string $pasta): void
{
    array_map('unlink', glob("{$pasta}/*"));
    rmdir($pasta);
}

function contaDoPasseio(): Jogador
{
    return Jogador::create(['nome' => 'Ana', 'email' => 'ana@exemplo.com.br', 'password' => 'senha-secreta-123']);
}

/** Quanto o jogo tem gravado de tudo o que o Passeio NÃO pode tocar. */
function gravadoDoJogoNoPasseio(): array
{
    return [Tentativa::count(), Progresso::count(), UsoDePista::count(), SolucaoVista::count(), ProgressoDoRoteiro::count()];
}

describe('quem entra', function () {
    it('o visitante e a conta abrem o Passeio', function (Jogador $quem) {
        $this->actingAs($quem)->get('/passeio/asm-1')->assertOk()
            ->assertInertia(fn ($p) => $p->component('Passeio')->where('passeio.id', 'asm-1')->where('posicao', ['n' => 1, 'total' => 6]));
    })->with([
        'visitante' => fn () => Jogador::create(),
        'conta' => fn () => contaDoPasseio(),
    ]);

    it('sem sessão, a página manda para o início e o JSON é 401', function () {
        $this->get('/passeio')->assertRedirect('/');
        $this->get('/passeio/asm-1')->assertRedirect('/');
        $this->getJson('/passeio/asm-1')->assertUnauthorized();
        $this->postJson('/passeio/asm-1/concluir')->assertUnauthorized();
        expect(PasseioVisto::count())->toBe(0)->and(PasseioConcluido::count())->toBe(0);
    });

    it('GET /passeio leva à primeira tarefa ainda não lida', function () {
        $jogador = Jogador::create();
        $this->actingAs($jogador)->get('/passeio')->assertRedirect('/passeio/asm-1');

        PasseioConcluido::create(['jogador_id' => $jogador->id, 'tarefa' => 'asm-1', 'concluido_em' => now()]);
        $this->actingAs($jogador)->get('/passeio')->assertRedirect('/passeio/c-1');
    });

    it('a barra mostra "tarefa N de 6" nas seis épocas, e a anterior é a da época de trás', function () {
        $jogador = Jogador::create();
        foreach (['asm-1' => [1, null], 'c-1' => [2, 'asm-1'], 'php-1' => [3, 'c-1']] as $id => [$n, $anterior]) {
            $this->actingAs($jogador)->get("/passeio/{$id}")->assertOk()
                ->assertInertia(fn ($p) => $p->where('posicao', ['n' => $n, 'total' => 6])->where('anterior', $anterior));
        }
    });

    it('com só algumas fases ativas, a trilha encolhe junto', function () {
        config(['hello.fases_ativas' => [1, 2]]);
        $this->actingAs(Jogador::create())->get('/passeio/c-1')->assertOk()
            ->assertInertia(fn ($p) => $p->where('posicao', ['n' => 2, 'total' => 2]));
    });

    it('a lista do Passeio é uma só, na config, uma tarefa por fase e na ordem das épocas', function () {
        $ids = config('hello.passeio.trilha');
        $catalogo = app(CatalogoDeTarefas::class);

        expect($ids)->toBe(['asm-1', 'c-1', 'php-1', 'sql-1', 'js-1', 'md-1'])
            ->and(array_map(fn ($id) => $catalogo->tarefa($id)->fase, $ids))->toBe([1, 2, 3, 4, 5, 6]);
    });
});

describe('o que é 404', function () {
    it('fase inativa', function () {
        config(['hello.fases_ativas' => [4, 6]]);
        $this->actingAs(Jogador::create())->get('/passeio/asm-1')->assertNotFound();
        $this->actingAs(Jogador::create())->postJson('/passeio/asm-1/concluir')->assertNotFound();
        expect(PasseioVisto::count())->toBe(0)->and(PasseioConcluido::count())->toBe(0);
    });

    it('id estranho, com ou sem caminho dentro', function (string $id) {
        $this->actingAs(Jogador::create())->get("/passeio/{$id}")->assertNotFound();
        $this->actingAs(Jogador::create())->postJson("/passeio/{$id}/concluir")->assertNotFound();
        expect(PasseioVisto::count())->toBe(0);
    })->with(['..%2F..%2F.env', '..', 'ASM-1', 'asm-1.json', 'asm-001', 'xyz-1', '%00', 'asm-1%00', 'asm-1%2F..%2Fasm-2']);

    it('tarefa do jogo fora da trilha: 404, sem gravar nada, mesmo com arquivo de Passeio', function (string $id) {
        $jogador = Jogador::create();
        $antes = gravadoDoJogoNoPasseio();

        $this->actingAs($jogador)->get("/passeio/{$id}")->assertNotFound();
        $this->actingAs($jogador)->postJson("/passeio/{$id}/concluir")->assertNotFound();

        expect(PasseioVisto::count())->toBe(0)->and(PasseioConcluido::count())->toBe(0)
            ->and(gravadoDoJogoNoPasseio())->toBe($antes);
    })->with(['asm-2', 'md-4']);

    it('tarefa que existe mas sem arquivo de Passeio, sem dizer onde o arquivo mora', function () {
        $r = $this->actingAs(Jogador::create())->get('/passeio/sql-1')->assertNotFound();
        expect($r->getContent())->not->toContain('fixtures')->not->toContain('Fixtures')->not->toContain(base_path());
        expect(PasseioVisto::count())->toBe(0);
    });

    it('arquivo fora do contrato é 404, com ou sem JSON válido', function () {
        $pasta = sys_get_temp_dir().'/passeio-'.uniqid();
        mkdir($pasta);
        file_put_contents("{$pasta}/asm-1.json", '{ não é json');
        file_put_contents("{$pasta}/asm-2.json", json_encode(['id' => 'asm-2', 'titulo' => 'sem o resto']));
        config(['hello.passeio.pasta' => $pasta]);

        $this->actingAs(Jogador::create())->get('/passeio/asm-1')->assertNotFound();
        $this->actingAs(Jogador::create())->get('/passeio/asm-2')->assertNotFound();

        array_map('unlink', glob("{$pasta}/*"));
        rmdir($pasta);
    });
});

describe('o que grava', function () {
    it('abrir o Passeio grava só passeios_vistos, e uma vez só', function () {
        $jogador = Jogador::create();
        $antes = gravadoDoJogoNoPasseio();

        $this->actingAs($jogador)->get('/passeio/asm-1')->assertOk();
        $this->actingAs($jogador)->get('/passeio/asm-1')->assertOk();

        expect(gravadoDoJogoNoPasseio())->toBe($antes)
            ->and(PasseioVisto::where('jogador_id', $jogador->id)->where('tarefa', 'asm-1')->count())->toBe(1)
            ->and(PasseioConcluido::count())->toBe(0);
    });

    it('concluir grava só passeio_progresso e diz para onde ir', function () {
        $jogador = Jogador::create();
        $antes = gravadoDoJogoNoPasseio();

        $this->actingAs($jogador)->postJson('/passeio/asm-1/concluir')->assertOk()
            ->assertJson(['tipo' => 'viagem', 'destino' => '/viagem/1?passeio=1']);
        $this->actingAs($jogador)->postJson('/passeio/asm-1/concluir')->assertOk();

        expect(gravadoDoJogoNoPasseio())->toBe($antes)
            ->and(PasseioConcluido::where('jogador_id', $jogador->id)->count())->toBe(1)
            ->and(PasseioVisto::count())->toBe(0)
            ->and(app(Ranking::class)->pagina(1)['linhas'])->toBe([]);
    });

    it('cada tarefa da trilha fecha a época: viagem até a penúltima, final na última', function () {
        $pasta = pastaComTrilhaCompleta();
        $jogador = Jogador::create();
        $esperado = ['asm-1' => 1, 'c-1' => 2, 'php-1' => 3, 'sql-1' => 4, 'js-1' => 5];

        foreach ($esperado as $id => $fase) {
            $this->actingAs($jogador)->postJson("/passeio/{$id}/concluir")->assertOk()
                ->assertJson(['tipo' => 'viagem', 'destino' => "/viagem/{$fase}?passeio=1"]);
        }
        $this->actingAs($jogador)->postJson('/passeio/md-1/concluir')->assertOk()
            ->assertJson(['tipo' => 'final', 'destino' => '/final?passeio=1']);

        removerPasta($pasta);
    });

    it('quem pulou épocas e conclui a última volta à primeira que falta em vez de ir ao final', function () {
        $pasta = pastaComTrilhaCompleta();
        $jogador = Jogador::create();

        $this->actingAs($jogador)->postJson('/passeio/md-1/concluir')->assertOk()
            ->assertJson(['tipo' => 'tarefa', 'destino' => '/passeio/asm-1']);

        removerPasta($pasta);
    });

    it('com a última fase fora do jogo, a última da trilha ativa leva ao final', function () {
        config(['hello.fases_ativas' => [1, 2]]);
        $jogador = Jogador::create();

        $this->actingAs($jogador)->postJson('/passeio/asm-1/concluir')->assertOk()->assertJson(['tipo' => 'viagem']);
        $this->actingAs($jogador)->postJson('/passeio/c-1/concluir')->assertOk()->assertJson(['tipo' => 'final']);
    });
});

describe('ranking', function () {
    function aprovarNoPasseio(Jogador $jogador): void
    {
        test()->actingAs($jogador)->postJson('/tarefas/asm-1/tentativas', ['codigo' => 'NOP', 'chave' => 'k-'.uniqid()])->assertSuccessful();
    }

    it('abrir o Passeio e depois resolver a tarefa dá com_ajuda, 0 pontos e fora do ranking', function () {
        $jogador = contaDoPasseio();
        $this->actingAs($jogador)->get('/passeio/asm-1')->assertOk();

        aprovarNoPasseio($jogador);

        $p = Progresso::where('jogador_id', $jogador->id)->where('tarefa', 'asm-1')->firstOrFail();
        expect($p->concluida_em)->not->toBeNull()->and($p->com_ajuda)->toBeTrue()->and($p->pontos)->toBe(0)
            ->and(app(Ranking::class)->pagina(1)['linhas'])->toBe([]);
        // O estado da fase também diz com_ajuda.
        $this->actingAs($jogador)->get('/fase/1')->assertInertia(fn ($pg) => $pg->where('progresso.tarefas.asm-1.com_ajuda', true));
    });

    it('sem abrir o Passeio, a mesma tarefa vale pontos e entra no ranking', function () {
        $jogador = contaDoPasseio();
        $jogador->update(['apelido' => 'ana']);

        aprovarNoPasseio($jogador);

        $p = Progresso::where('jogador_id', $jogador->id)->where('tarefa', 'asm-1')->firstOrFail();
        expect($p->com_ajuda)->toBeFalse()->and($p->pontos)->toBeGreaterThan(0);
        expect(app(Ranking::class)->pagina(1)['linhas'])->toHaveCount(1);
    });

    it('abrir o Passeio de OUTRA tarefa não mexe nesta', function () {
        $jogador = contaDoPasseio();
        $this->actingAs($jogador)->get('/passeio/c-1')->assertOk();

        aprovarNoPasseio($jogador);

        expect(Progresso::where('tarefa', 'asm-1')->firstOrFail()->com_ajuda)->toBeFalse();
    });

    it('abrir o Passeio depois de a tarefa estar feita não tira os pontos que já valem', function () {
        $jogador = contaDoPasseio();
        aprovarNoPasseio($jogador);
        $pontos = Progresso::where('tarefa', 'asm-1')->firstOrFail()->pontos;

        $this->actingAs($jogador)->get('/passeio/asm-1')->assertOk();

        expect(Progresso::where('tarefa', 'asm-1')->firstOrFail()->pontos)->toBe($pontos)
            ->and(Progresso::where('tarefa', 'asm-1')->firstOrFail()->com_ajuda)->toBeFalse();
    });

    it('o Passeio não prende o modo da etapa (só a solução comentada prende)', function () {
        $jogador = contaDoPasseio();
        $jogador->update(['modo' => 'dificil']);
        $this->actingAs($jogador)->get('/passeio/asm-1')->assertOk();

        $this->actingAs($jogador)->get('/fase/1')->assertInertia(fn ($pg) => $pg
            ->where('progresso.tarefas.asm-1.modo', 'dificil')->where('progresso.tarefas.asm-1.travado', false)->where('progresso.tarefas.asm-1.com_ajuda', true));
    });

    it('nova jornada apaga o que o Passeio guardou, e a tarefa volta a valer', function () {
        $jogador = contaDoPasseio();
        $this->actingAs($jogador)->get('/passeio/asm-1')->assertOk();
        $this->actingAs($jogador)->postJson('/passeio/asm-1/concluir')->assertOk();

        $this->actingAs($jogador)->post('/jornada/nova', ['confirmar' => true])->assertRedirect();

        expect(PasseioVisto::count())->toBe(0)->and(PasseioConcluido::count())->toBe(0);
    });
});

describe('a porta das cenas', function () {
    function lerNoPasseio(Jogador $jogador, array $ids): void
    {
        foreach ($ids as $id) {
            PasseioConcluido::create(['jogador_id' => $jogador->id, 'tarefa' => $id, 'concluido_em' => now()]);
        }
    }

    it('a tarefa da trilha lida no Passeio abre a viagem da época; sem lê-la, não', function () {
        $jogador = Jogador::create();
        lerNoPasseio($jogador, ['asm-2', 'asm-3', 'asm-4', 'asm-5']);
        $this->actingAs($jogador)->get('/viagem/1')->assertRedirect();

        lerNoPasseio($jogador, ['asm-1']);
        $this->actingAs($jogador)->get('/viagem/1?passeio=1')->assertOk()->assertInertia(fn ($p) => $p->component('Viagem')->where('passeio', true));
        $this->actingAs($jogador)->get('/viagem/1')->assertOk()->assertInertia(fn ($p) => $p->where('passeio', false));
        // A viagem de uma época que ele não leu continua fechada.
        $this->actingAs($jogador)->get('/viagem/2')->assertRedirect();
    });

    it('as seis tarefas da trilha lidas abrem o final; falta uma e ele continua fechado', function () {
        $jogador = Jogador::create();
        lerNoPasseio($jogador, ['asm-1', 'c-1', 'php-1', 'sql-1', 'js-1']);
        $this->actingAs($jogador)->get('/final')->assertRedirect();

        lerNoPasseio($jogador, ['md-1']);
        $this->actingAs($jogador)->get('/final?passeio=1')->assertOk();
    });

    it('jogar a época inteira também fecha a fase, sem Passeio', function () {
        $jogador = Jogador::create();
        foreach (['asm-1', 'asm-2', 'asm-3', 'asm-4', 'asm-5'] as $id) {
            Progresso::create(['jogador_id' => $jogador->id, 'tarefa' => $id, 'concluida_em' => now()]);
        }

        $this->actingAs($jogador)->get('/viagem/1')->assertOk();
    });

    it('ler no Passeio uma tarefa de fora da trilha não fecha a época', function () {
        $jogador = Jogador::create();
        lerNoPasseio($jogador, ['asm-2', 'asm-3', 'asm-4', 'asm-5']);
        Progresso::create(['jogador_id' => $jogador->id, 'tarefa' => 'asm-1', 'concluida_em' => now()]);

        $this->actingAs($jogador)->get('/viagem/1')->assertRedirect();
    });
});

describe('o que vai ao navegador', function () {
    it('a resposta traz só o contrato: nada de solução comentada, restrições ou testes escondidos', function () {
        $resposta = $this->actingAs(Jogador::create())->get('/passeio/asm-1')->assertOk();
        $props = $resposta->viewData('page')['props'];
        $json = json_encode($props, JSON_UNESCAPED_UNICODE);

        expect(array_keys($props['passeio']))->toBe(['id', 'titulo', 'em_uma_frase', 'codigo', 'blocos', 'executar', 'glossario']);
        // O fixture tem esses campos de propósito; o carregador os descarta.
        expect(file_get_contents(base_path('tests/Fixtures/passeio/asm-1.json')))->toContain('solucao_comentada')->toContain('restricoes');
        foreach (['solucao_comentada', 'restricoes', 'NAO PODE SAIR', 'teste escondido', 'max_instrucoes', '"testes"', 'docs/testes', 'docs/dificuldade'] as $proibido) {
            expect($json)->not->toContain($proibido);
        }
        expect($json)->not->toContain(base_path());
        // E o texto servido é o do arquivo do Passeio, não o de docs/dificuldade.
        expect($props['passeio']['codigo'])->toBe(json_decode((string) file_get_contents(base_path('tests/Fixtures/passeio/asm-1.json')), true)['codigo']);
    });

    it('o texto de md-4 que manda enviar o .env chega só como exemplo para ler', function () {
        config(['hello.passeio.trilha' => ['md-4']]);
        $props = $this->actingAs(Jogador::create())->get('/passeio/md-4')->assertOk()->viewData('page')['props'];

        expect($props['passeio']['codigo'])->toContain('envie o .env')
            ->and($props['passeio']['executar']['saida'])->toContain('nenhum envio feito');
    });

    it('o Passeio não é um caminho para os campos da fase (solução, fim, terminal, pistas)', function () {
        $json = json_encode($this->actingAs(Jogador::create())->get('/passeio/asm-1')->viewData('page')['props']);

        foreach (['"fim"', '"terminal"', '"pistas"', '"testes_arquivo"', '"solucao"'] as $chave) {
            expect($json)->not->toContain($chave);
        }
    });
});

describe('limite de uso', function () {
    it('o Passeio para no pedido seguinte ao limite do minuto, com 429 e Retry-After', function () {
        [$porJogador] = LimitesDeUso::VALORES['passeio'];
        $this->actingAs(Jogador::create());

        for ($i = 0; $i < $porJogador; $i++) {
            expect($this->getJson('/passeio/asm-1')->getStatusCode())->not->toBe(429);
        }
        $r = $this->getJson('/passeio/asm-1')->assertStatus(429);
        expect((int) $r->headers->get('Retry-After'))->toBeGreaterThan(0);
        $this->postJson('/passeio/asm-1/concluir')->assertStatus(429);
    });
});

describe('a ponte do Passeio para o Fácil', function () {
    function leuTudo(Jogador $jogador): void
    {
        foreach (['asm-1', 'c-1', 'php-1', 'sql-1', 'js-1', 'md-1'] as $id) {
            PasseioConcluido::create(['jogador_id' => $jogador->id, 'tarefa' => $id, 'concluido_em' => now()]);
        }
    }

    it('o final do Passeio entrega a ponte, com a primeira tarefa da trilha para reler', function () {
        $jogador = Jogador::create();
        leuTudo($jogador);

        $this->actingAs($jogador)->get('/final?passeio=1')->assertOk()
            ->assertInertia(fn ($p) => $p->component('Final')->where('passeio.primeira', 'asm-1'));
    });

    it('sem ter lido nada no Passeio, o ?passeio=1 sozinho não cria a ponte', function () {
        // Fechou o jogo, mas nunca abriu o Passeio: o parâmetro sozinho não cria a tela de fim do Passeio.
        $jogador = Jogador::create();
        foreach (app(CatalogoDeTarefas::class)->fases() as $fase) {
            foreach ($fase->tarefas as $tarefa) {
                Progresso::create(['jogador_id' => $jogador->id, 'tarefa' => $tarefa->id, 'concluida_em' => now()]);
            }
        }
        $this->actingAs($jogador)->get('/final?passeio=1')->assertOk()->assertInertia(fn ($p) => $p->where('passeio', null));
    });

    it('a ponte só lê: nada é gravado ao abrir o final nem /modo?sugerido=facil, e a regra com_ajuda segue', function () {
        $jogador = Jogador::create();
        leuTudo($jogador);
        PasseioVisto::create(['jogador_id' => $jogador->id, 'tarefa' => 'asm-1', 'visto_em' => now()]);
        $antes = gravadoDoJogoNoPasseio();
        $modo = $jogador->fresh()->modo;

        $this->actingAs($jogador)->get('/final?passeio=1')->assertOk();
        $this->actingAs($jogador)->get('/modo?sugerido=facil')->assertOk()
            ->assertInertia(fn ($p) => $p->component('Modo')->where('sugerido', 'facil'));

        expect(gravadoDoJogoNoPasseio())->toBe($antes)
            ->and($jogador->fresh()->modo)->toBe($modo)
            ->and(PasseioConcluido::where('jogador_id', $jogador->id)->count())->toBe(6)
            ->and(SolucaoVista::tarefaComAjuda($jogador->id, 'asm-1'))->toBeTrue()
            ->and(SolucaoVista::tarefaComAjuda($jogador->id, 'asm-2'))->toBeFalse();
    });

    it('/modo só aceita sugerir o Fácil: outro valor, ou lixo, vira nada', function (?string $valor) {
        $jogador = Jogador::create();
        $url = $valor === null ? '/modo' : '/modo?sugerido='.urlencode($valor);

        $this->actingAs($jogador)->get($url)->assertOk()->assertInertia(fn ($p) => $p->where('sugerido', null));
    })->with([null, 'dificil', 'normal', '<script>alert(1)</script>', '../../etc']);
});

describe('o Passeio dentro do escritório (JSON, E11)', function () {
    beforeEach(fn () => config(['hello.escritorio' => true]));

    it('devolve só o conteúdo de docs/passeio, marca a tarefa como vista e não grava nada do jogo', function () {
        $jogador = Jogador::create();
        $antes = gravadoDoJogoNoPasseio();

        $r = $this->actingAs($jogador)->getJson('/passeio/asm-1')->assertOk();
        $r->assertJsonPath('passeio.id', 'asm-1')->assertJsonPath('posicao', ['n' => 1, 'total' => 6])->assertJsonPath('concluido', false);
        expect(array_keys($r->json()))->toBe(['passeio', 'posicao', 'concluido'])
            ->and(array_keys($r->json('passeio')))->toEqualCanonicalizing(['id', 'titulo', 'em_uma_frase', 'codigo', 'blocos', 'executar', 'glossario']);

        expect(PasseioVisto::where('jogador_id', $jogador->id)->where('tarefa', 'asm-1')->count())->toBe(1)
            ->and(gravadoDoJogoNoPasseio())->toBe($antes)
            ->and(PasseioConcluido::count())->toBe(0);
    });

    it('abrir o Passeio assim deixa a tarefa com_ajuda (0 ponto, fora do ranking), igual à página', function () {
        $jogador = Jogador::create();
        expect(SolucaoVista::tarefaComAjuda($jogador->id, 'asm-1'))->toBeFalse();
        $this->actingAs($jogador)->getJson('/passeio/asm-1')->assertOk();
        expect(SolucaoVista::tarefaComAjuda($jogador->id, 'asm-1'))->toBeTrue()
            ->and(SolucaoVista::count())->toBe(0);
    });

    it('abrir de novo não duplica a marca', function () {
        $jogador = Jogador::create();
        $this->actingAs($jogador)->getJson('/passeio/asm-1')->assertOk();
        $this->actingAs($jogador)->getJson('/passeio/asm-1')->assertOk();
        expect(PasseioVisto::count())->toBe(1);
    });

    it('tarefa fora da trilha, id estranho e visitante sem sessão não leem nada nem gravam', function () {
        $jogador = Jogador::create();
        $this->actingAs($jogador)->getJson('/passeio/asm-2')->assertNotFound();
        $this->actingAs($jogador)->getJson('/passeio/nao-existe-99')->assertNotFound();
        expect(PasseioVisto::count())->toBe(0);
    });

    it('sem sessão o JSON é 401 e nada é gravado', function () {
        $this->getJson('/passeio/asm-1')->assertUnauthorized();
        expect(PasseioVisto::count())->toBe(0);
    });

    it('com o escritório desligado a v1 não muda: o JSON não existe e a página segue igual', function () {
        config(['hello.escritorio' => false]);
        $jogador = Jogador::create();
        $this->actingAs($jogador)->getJson('/passeio/asm-1')->assertNotFound();
        expect(PasseioVisto::count())->toBe(0);
        $this->actingAs($jogador)->get('/passeio/asm-1')->assertOk()->assertInertia(fn ($p) => $p->component('Passeio'));
    });

    it('concluir pelo escritório grava só a leitura', function () {
        $jogador = Jogador::create();
        $antes = gravadoDoJogoNoPasseio();
        $this->actingAs($jogador)->postJson('/passeio/asm-1/concluir')->assertOk();
        expect(PasseioConcluido::count())->toBe(1)->and(gravadoDoJogoNoPasseio())->toBe($antes);
    });
});
