<?php

use App\Contas\Jogador;
use App\Correcao\Corretor;
use App\Correcao\ResultadoDeTeste;
use App\Correcao\Tentativa;
use App\Jornada\CatalogoDeTarefas;
use App\Jornada\Mensagens\CarregadorDeMensagens;
use App\Jornada\Mensagens\EntregaDeMensagens;
use App\Jornada\Mensagens\EstadoDeMensagem;
use App\Jornada\Mensagens\MensagensInvalidas;
use App\Jornada\Mensagens\ValidadorDeMensagens;
use App\Jornada\Progresso;
use App\Jornada\RotaDaJornada;
use App\Jornada\Tarefa;

/** Passa as N primeiras etapas (as tarefas de exemplo têm uma etapa por teste; aqui só importa a contagem). */
class CorretorDaMesa implements Corretor
{
    public static int $passam = 0;

    public function corrigir(Tentativa $tentativa, Tarefa $tarefa): array
    {
        $saida = [];
        foreach ($tarefa->etapas as $i => $etapa) {
            foreach ((array) $etapa['testes'] as $t) {
                $saida[] = new ResultadoDeTeste((string) $t['nome'], $i < self::$passam, $i < self::$passam ? null : 'AX errado.');
            }
        }

        return $saida;
    }
}

beforeEach(function () {
    CorretorDaMesa::$passam = 0;
    config(['hello.mensagens.pasta' => base_path('tests/Fixtures/mensagens'), 'hello.corretores' => [1 => CorretorDaMesa::class]]);
});

function mesaDaFase(int $fase = 1): ?array
{
    return json_decode((string) json_encode(test()->get("/fase/{$fase}")->viewData('page')['props']['mesa']), true);
}

function idsDe(?array $mensagens): array
{
    return array_column($mensagens ?? [], 'id');
}

function enviarParaMesa(string $tarefa = 'asm-1')
{
    static $n = 0;

    return test()->postJson("/tarefas/{$tarefa}/tentativas", ['codigo' => 'NOP', 'chave' => 'mesa-'.++$n.uniqid()]);
}

// ---------------------------------------------------------------- entrega por etapa

it('entrega a demanda e a etapa 1 juntas, e guarda o resto', function () {
    $this->post('/visitante');

    $mesa = mesaDaFase();
    expect(idsDe($mesa['tarefas']['asm-1']))->toBe(['asm-1-demanda', 'asm-1-e1']);

    $json = json_encode($mesa, JSON_UNESCAPED_UNICODE);
    foreach (['SEGREDO-E2', 'SEGREDO-E3', 'SEGREDO-FIM', 'SEGREDO-REACAO-SECO', 'SEGREDO-TOM-FIM'] as $segredo) {
        expect(str_contains($json, $segredo))->toBeFalse("a mesa vazou {$segredo}");
    }
});

it('cada etapa vencida traz a mensagem seguinte na resposta da tentativa, e o fechamento só ao concluir', function () {
    $this->post('/visitante');

    CorretorDaMesa::$passam = 0;
    expect(idsDe(enviarParaMesa()->json('mensagens')))->toBe(['asm-1-demanda', 'asm-1-e1']);

    CorretorDaMesa::$passam = 1;
    $r = enviarParaMesa()->json();
    expect(idsDe($r['mensagens']))->toBe(['asm-1-demanda', 'asm-1-e1', 'asm-1-e2'])
        ->and(json_encode($r))->not->toContain('SEGREDO-E3')->not->toContain('SEGREDO-FIM');

    CorretorDaMesa::$passam = 2;
    expect(idsDe(enviarParaMesa()->json('mensagens')))->toBe(['asm-1-demanda', 'asm-1-e1', 'asm-1-e2', 'asm-1-e3']);

    CorretorDaMesa::$passam = 3;
    $r = enviarParaMesa()->json();
    expect($r['concluida'])->toBeTrue()
        ->and(idsDe($r['mensagens']))->toBe(['asm-1-demanda', 'asm-1-e1', 'asm-1-e2', 'asm-1-e3', 'asm-1-fim']);

    // Recarregar a página depois de concluir dá a mesma conversa.
    expect(idsDe(mesaDaFase()['tarefas']['asm-1']))->toBe(idsDe($r['mensagens']));
});

it('tarefa sem arquivo de mensagens fica fora da mesa e a tentativa manda null', function () {
    $this->post('/visitante');

    expect(array_keys(mesaDaFase()['tarefas']))->toBe(['asm-1']);
    CorretorDaMesa::$passam = 0;
    expect(enviarParaMesa('asm-2')->json('mensagens'))->toBeNull();
});

it('sem nenhum arquivo, a mesa é nula e a fase segue com o enunciado', function () {
    config(['hello.mensagens.pasta' => base_path('tests/Fixtures/dificuldade')]);
    $this->post('/visitante');

    $this->get('/fase/4')->assertOk()->assertInertia(fn ($p) => $p->where('mesa', null));
});

// ---------------------------------------------------------------- abertura e pontes

it('a primeira fase recebe a abertura; as outras, a ponte, dividida por época', function () {
    $this->post('/visitante');

    $abertura = mesaDaFase(1)['chegada'];
    expect($abertura)->toHaveCount(1)
        ->and($abertura[0]['id'])->toBe('abertura')
        ->and($abertura[0]['era'])->toBe(1985);

    $jogador = Jogador::latest('id')->firstOrFail();
    foreach (app(CatalogoDeTarefas::class)->fase(1)->tarefas as $t) {
        Progresso::create(['jogador_id' => $jogador->id, 'tarefa' => $t->id, 'concluida_em' => now()]);
    }

    $ponte = mesaDaFase(4)['chegada'];
    // memorando e bilhete são de 1985; o mensageiro abre 2005 e o e-mail seguinte fica em 2005.
    expect(array_column($ponte, 'era'))->toBe([1985, 2005])
        ->and(idsDe($ponte[0]['mensagens']))->toBe(['ponte_asm_sql-m1', 'ponte_asm_sql-m2'])
        ->and(idsDe($ponte[1]['mensagens']))->toBe(['ponte_asm_sql-m3', 'ponte_asm_sql-m4'])
        // Só as mensagens da ponte desta fase: a outra ponte vive no mesmo arquivo e não vem junto.
        ->and(json_encode($ponte))->not->toContain('ponte_sql_md');
});

it('quem vai direto a uma época sem fazer a anterior não recebe a despedida dela', function () {
    $this->post('/visitante');

    $ponte = mesaDaFase(4)['chegada'];
    expect(array_column($ponte, 'era'))->toBe([2005])
        ->and(idsDe($ponte[0]['mensagens']))->toBe(['ponte_asm_sql-m3', 'ponte_asm_sql-m4'])
        ->and(json_encode($ponte))->not->toContain('ponte_asm_sql-m1');
});

it('fase sem ponte configurada não recebe chegada', function () {
    $this->post('/visitante');
    config(['hello.pontes' => []]);

    expect(mesaDaFase(4))->toBeNull();
});

// ---------------------------------------------------------------- lidas, respostas e nome

it('guarda as mensagens lidas e devolve na página', function () {
    $jogador = entrarComoDaMesa();

    $this->postJson('/mensagens/lidas', ['conversa' => 'asm-1', 'ids' => ['asm-1-demanda', 'asm-1-e1', 'nao-existe']])
        ->assertOk()->assertJsonPath('lidas', ['asm-1-demanda', 'asm-1-e1']);

    expect(EstadoDeMensagem::where('jogador_id', $jogador->id)->count())->toBe(2)
        ->and(mesaDaFase()['lidas'])->toBe(['asm-1-demanda', 'asm-1-e1']);

    // Ler de novo não duplica.
    $this->postJson('/mensagens/lidas', ['conversa' => 'asm-1', 'ids' => ['asm-1-demanda']])->assertOk();
    expect(EstadoDeMensagem::count())->toBe(2);
});

it('lidas recusa conversa que não existe e quem não entrou', function () {
    $this->postJson('/mensagens/lidas', ['conversa' => 'asm-1', 'ids' => ['asm-1-demanda']])->assertUnauthorized();
    entrarComoDaMesa();
    $this->postJson('/mensagens/lidas', ['conversa' => '../../.env', 'ids' => ['x']])->assertNotFound();
    $this->postJson('/mensagens/lidas', ['conversa' => 'asm-9', 'ids' => ['x']])->assertNotFound();
    $this->postJson('/mensagens/lidas', ['conversa' => 'asm-1', 'ids' => []])->assertUnprocessable();
});

it('a resposta escolhida fica guardada, vale a primeira e libera a réplica do remetente', function () {
    entrarComoDaMesa();

    expect(idsDe(mesaDaFase()['tarefas']['asm-1']))->not->toContain('asm-1-demanda-reacao');

    $this->postJson('/mensagens/asm-1-demanda/resposta', ['conversa' => 'asm-1', 'resposta' => 'asm-1-demanda-r1'])
        ->assertOk()->assertJsonPath('resposta', 'asm-1-demanda-r1')
        // A réplica do remetente já vem na resposta, no lugar certo.
        ->assertJsonPath('mensagens.1.id', 'asm-1-demanda-reacao');
    // Responder de novo não troca a escolha.
    $this->postJson('/mensagens/asm-1-demanda/resposta', ['conversa' => 'asm-1', 'resposta' => 'asm-1-demanda-r2'])
        ->assertOk()->assertJsonPath('resposta', 'asm-1-demanda-r1');

    $mesa = mesaDaFase();
    expect($mesa['respostas'])->toBe(['asm-1-demanda' => 'asm-1-demanda-r1'])
        ->and(idsDe($mesa['tarefas']['asm-1']))->toBe(['asm-1-demanda', 'asm-1-demanda-reacao', 'asm-1-e1']);
});

it('não deixa responder ao que ainda não chegou, nem com resposta de outra mensagem', function () {
    entrarComoDaMesa();

    $this->postJson('/mensagens/asm-1-e2/resposta', ['conversa' => 'asm-1', 'resposta' => 'x'])->assertUnprocessable();
    $this->postJson('/mensagens/asm-1-e1/resposta', ['conversa' => 'asm-1', 'resposta' => 'asm-1-demanda-r1'])->assertUnprocessable();
    $this->postJson('/mensagens/asm-1-fantasma/resposta', ['conversa' => 'asm-1', 'resposta' => 'x'])->assertNotFound();
    expect(EstadoDeMensagem::count())->toBe(0);
});

it('o nome do jogador é editável, limpo e limitado', function () {
    $jogador = entrarComoDaMesa();

    $this->patchJson('/jogador/nome', ['nome' => "  Ana \n  Beatriz\t "])->assertOk()->assertJsonPath('nome', 'Ana Beatriz');
    expect($jogador->fresh()->nome)->toBe('Ana Beatriz')
        ->and(mesaDaFase()['nome'])->toBe('Ana Beatriz');

    $this->patchJson('/jogador/nome', ['nome' => '   '])->assertUnprocessable();
    $this->patchJson('/jogador/nome', ['nome' => str_repeat('a', 41)])->assertUnprocessable();
    expect($jogador->fresh()->nome)->toBe('Ana Beatriz');
});

it('o nome exige quem entrou', function () {
    $this->patchJson('/jogador/nome', ['nome' => 'Ana'])->assertUnauthorized();
});

function entrarComoDaMesa(): Jogador
{
    test()->post('/visitante');

    return Jogador::query()->latest('id')->firstOrFail();
}

// ---------------------------------------------------------------- carregador e validação

it('carrega e valida os arquivos de verdade em docs/mensagens', function () {
    $carregador = new CarregadorDeMensagens(base_path('docs/mensagens'));
    $ids = [];
    foreach (['asm', 'sql', 'md'] as $linguagem) {
        foreach (range(1, 5) as $n) {
            $conversa = $carregador->conversa("{$linguagem}-{$n}");
            expect($conversa)->not->toBeNull("{$linguagem}-{$n} não carregou")
                ->and(count($conversa))->toBeGreaterThanOrEqual(5);
            array_push($ids, ...array_column($conversa, 'id'));
        }
    }
    expect($carregador->conversa('abertura'))->not->toBeNull()
        ->and($carregador->conversa('ponte_asm_sql'))->toHaveCount(6)
        ->and($carregador->conversa('ponte_sql_md'))->toHaveCount(5)
        ->and(count($ids))->toBe(count(array_unique($ids)));
});

it('com os arquivos de verdade, a demanda de cada tarefa chega sem o que vem depois', function () {
    $entrega = new EntregaDeMensagens(new CarregadorDeMensagens(base_path('docs/mensagens')), app(RotaDaJornada::class), app(CatalogoDeTarefas::class));

    foreach (['asm-3', 'sql-2', 'md-5'] as $tarefa) {
        expect(idsDe($entrega->daTarefa($tarefa, 0, false)))->toBe(["{$tarefa}-demanda", "{$tarefa}-e1"])
            ->and(idsDe($entrega->daTarefa($tarefa, 2, false)))->toBe(["{$tarefa}-demanda", "{$tarefa}-e1", "{$tarefa}-e2", "{$tarefa}-e3"])
            ->and(idsDe($entrega->daTarefa($tarefa, 3, true)))->toContain("{$tarefa}-fim");
    }
});

it('arquivo quebrado ou fora do contrato vira null, sem derrubar a página', function () {
    $carregador = new CarregadorDeMensagens(base_path('tests/Fixtures/mensagens'));

    expect($carregador->arquivo('quebrado'))->toBeNull()
        ->and($carregador->arquivo('nao-existe'))->toBeNull()
        ->and($carregador->arquivo('../../.env'))->toBeNull();
});

it('o validador recusa o que quebra o contrato', function (array $troca, string $trecho) {
    $base = json_decode((string) file_get_contents(base_path('tests/Fixtures/mensagens/asm-1.json')), true);
    $base[0] = array_merge($base[0], $troca);

    expect(fn () => (new ValidadorDeMensagens)->validar($base, 'asm-1.json'))->toThrow(MensagensInvalidas::class, $trecho);
})->with([
    'tipo desconhecido' => [['tipo' => 'ameaça'], 'tipo'],
    'etapa 4' => [['etapa' => 4], 'etapa'],
    'cor ruim' => [['de' => ['id' => 'x', 'nome' => 'X', 'papel' => 'p', 'cor' => 'vermelho']], 'cor'],
    'corpo vazio' => [['corpo' => ''], 'corpo'],
    'anexo estranho' => [['anexos' => [['tipo' => 'script', 'titulo' => 't']]], 'anexo'],
    'resposta de réplica inexistente' => [['respondeA' => 'nada'], 'nada'],
    'id repetido' => [['id' => 'asm-1-e1'], 'repetido'],
]);

it('o validador só deixa passar os campos conhecidos', function () {
    $base = json_decode((string) file_get_contents(base_path('tests/Fixtures/mensagens/asm-1.json')), true);
    $base[0]['segredo'] = 'SEGREDO-EXTRA';
    $base[0]['anexos'] = [['tipo' => 'imagem', 'titulo' => 'img', 'descricao' => 'd', 'svg' => '<svg onload=alert(1)>', 'extra' => 'x']];

    $limpa = (new ValidadorDeMensagens)->validar($base, 'asm-1.json');

    expect($limpa[0])->not->toHaveKey('segredo')
        ->and($limpa[0]['anexos'][0])->toBe(['tipo' => 'imagem', 'titulo' => 'img', 'descricao' => 'd']);
});

it('o fechamento muda de tom com a resposta escolhida: a variante chega com ele, e só para quem escolheu', function () {
    entrarComoDaMesa();
    $this->postJson('/mensagens/asm-1-demanda/resposta', ['conversa' => 'asm-1', 'resposta' => 'asm-1-demanda-r1'])->assertOk();

    // Antes de concluir a variante não existe para o navegador.
    expect(json_encode(mesaDaFase()))->not->toContain('SEGREDO-TOM-FIM');

    CorretorDaMesa::$passam = 3;
    expect(idsDe(enviarParaMesa()->json('mensagens')))->toBe(['asm-1-demanda', 'asm-1-demanda-reacao', 'asm-1-e1', 'asm-1-e2', 'asm-1-e3', 'asm-1-fim', 'asm-1-fim-r1']);
});

it('quem escolheu outra resposta, ou nenhuma, recebe o fechamento sem a variante', function () {
    entrarComoDaMesa();
    CorretorDaMesa::$passam = 3;
    expect(idsDe(enviarParaMesa()->json('mensagens')))->toBe(['asm-1-demanda', 'asm-1-e1', 'asm-1-e2', 'asm-1-e3', 'asm-1-fim']);

    $this->postJson('/mensagens/asm-1-demanda/resposta', ['conversa' => 'asm-1', 'resposta' => 'asm-1-demanda-r2'])->assertOk();
    expect(idsDe(mesaDaFase()['tarefas']['asm-1']))->not->toContain('asm-1-fim-r1');
});
