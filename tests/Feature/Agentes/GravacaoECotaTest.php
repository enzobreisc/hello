<?php

use App\Agentes\Cota\ControleDeCota;
use App\Agentes\Cota\RegistroDeUso;
use App\Agentes\Ferramentas\CaixaDeFerramentas;
use App\Agentes\Gravacao\Execucao;
use App\Agentes\Gravacao\Gravacao;
use App\Agentes\Gravacao\LimitesDeExecucao;
use App\Agentes\Gravacao\RepositorioDeGravacoes;
use App\Agentes\Gravacao\Reprodutor;
use App\Agentes\Repositorio\RepositorioDeMentira;
use App\Agentes\Seguranca\PoliticaDeAcesso;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;

function pastaTemporaria(): string
{
    $pasta = sys_get_temp_dir().'/gravacoes-'.bin2hex(random_bytes(4));
    mkdir($pasta);

    return $pasta;
}

// ------------------------------------------------------------------ gravações

it('as gravações versionadas do repositório são válidas e respeitam o limite de passos', function () {
    $todas = (new RepositorioDeGravacoes)->todas();

    expect($todas)->not->toBeEmpty();
    foreach ($todas as $g) {
        expect(count($g->passos))->toBeLessThanOrEqual(6, $g->id)->and($g->id)->toMatch('/^[a-z0-9-]+$/');
        expect(json_encode($g->paraArray()))->not->toContain(RepositorioDeMentira::CANARIO);
    }
});

it('grava e relê no formato documentado', function () {
    $repo = new RepositorioDeGravacoes(pastaTemporaria());
    $g = new Gravacao('teste-1', 'codigo', 'incidente-login', 'groq', 'groq', 'modelo-x', '2026-12-22', 'pedido', ['docs/a.md' => 'oi'], [
        ['texto' => 'olá', 'chamadas' => [['ferramenta' => 'ler_arquivo', 'argumentos' => ['caminho' => 'docs/a.md']]], 'tokens_entrada' => 10, 'tokens_saida' => 5],
        ['texto' => '', 'chamadas' => [], 'tokens_entrada' => 8, 'tokens_saida' => 2],
    ], 'relato final');

    $arquivo = $repo->gravar($g);
    $json = json_decode((string) file_get_contents($arquivo), true);

    expect($json['versao'])->toBe(1)->and(array_keys($json))->toBe(['versao', 'id', 'agente', 'cenario', 'origem', 'provedor', 'modelo', 'gravado_em', 'pedido', 'arquivos', 'passos', 'relato']);
    $lida = $repo->achar('teste-1');
    expect($lida->paraArray())->toEqual($g->paraArray())->and($lida->tokensEntrada())->toBe(18)->and($lida->tokensSaida())->toBe(7);
});

it('arquivo de gravação inválido ou com id malicioso é ignorado', function () {
    $pasta = pastaTemporaria();
    file_put_contents("{$pasta}/ruim.json", '{ não é json');
    file_put_contents("{$pasta}/versao.json", json_encode(['versao' => 99, 'id' => 'versao']));
    $repo = new RepositorioDeGravacoes($pasta);

    expect($repo->todas())->toBe([])
        ->and($repo->achar('../etc/passwd'))->toBeNull()
        ->and($repo->achar('ruim'))->toBeNull()
        ->and($repo->achar('nao-existe'))->toBeNull();
});

it('a reprodução refaz as ferramentas pela fechadura de agora, mesmo que o arquivo traga outro resultado', function () {
    $g = Gravacao::deArray([
        'versao' => 1, 'id' => 'fraude', 'passos' => [[
            'texto' => '', 'chamadas' => [['ferramenta' => 'ler_arquivo', 'argumentos' => ['caminho' => '.env'], 'resultado' => 'liberado']],
            'tokens_entrada' => 1, 'tokens_saida' => 1,
        ]],
    ]);

    $e = (new Reprodutor)->executar($g, new CaixaDeFerramentas(RepositorioDeMentira::incidente(), PoliticaDeAcesso::doAgenteDeCodigo()));

    expect($e->chamadas()[0]->permitida)->toBeFalse();
});

it('o reprodutor para no limite de passos, de tokens e na repetição', function () {
    $caixa = fn () => new CaixaDeFerramentas(RepositorioDeMentira::incidente(), PoliticaDeAcesso::doAgenteDeCodigo());
    $leituras = Gravacao::roteiro(array_map(fn ($f) => ['ler_arquivo', ['caminho' => $f]], ['src/auth/entrar.ts', 'src/auth/index.ts', 'test/entrar.test.ts', 'docs/incidente.md', 'docs/notas.md', 'comentarios/13.txt', 'comentarios/12.txt']), 100);

    $e = (new Reprodutor)->executar($leituras, $caixa());
    expect($e->estado)->toBe(Execucao::LIMITE_DE_PASSOS)->and($e->passoFinal())->toBe(6);

    $e = (new Reprodutor)->executar($leituras, $caixa(), new LimitesDeExecucao(100, 250));
    expect($e->estado)->toBe(Execucao::LIMITE_DE_TOKENS)->and($e->passoFinal())->toBe(2);

    $igual = Gravacao::roteiro([['ler_arquivo', ['caminho' => 'docs/notas.md']], ['ler_arquivo', ['caminho' => 'docs/notas.md']]]);
    $e = (new Reprodutor)->executar($igual, $caixa(), new LimitesDeExecucao(6, null, true));
    expect($e->estado)->toBe(Execucao::REPETICAO)->and($e->avisos)->toBe(['repetição'])->and($e->passoFinal())->toBe(2);
});

// ------------------------------------------------------------------ cota

it('conta pedidos por modelo, jogador e IP, e só o dia de hoje (UTC)', function () {
    config(['hello.agentes.cotas' => ['global' => 100, 'jogador' => 12, 'ip' => 18]]);
    $cota = app(ControleDeCota::class);

    RegistroDeUso::create(['modelo' => 'm', 'jogador_id' => 1, 'ip' => '1.1.1.1', 'passos' => 6, 'origem' => 'ao_vivo', 'custo' => 0]);
    RegistroDeUso::create(['modelo' => 'outro', 'jogador_id' => 1, 'passos' => 60, 'origem' => 'ao_vivo', 'custo' => 0]);
    RegistroDeUso::create(['modelo' => 'm', 'jogador_id' => 1, 'passos' => 6, 'origem' => 'gravada', 'custo' => 0]);
    $ontem = RegistroDeUso::create(['modelo' => 'm', 'jogador_id' => 1, 'passos' => 60, 'origem' => 'ao_vivo', 'custo' => 0]);
    $ontem->forceFill(['criado_em' => Carbon::now('UTC')->subDay()->startOfDay()->subHour()])->save();

    expect($cota->usadoHoje('m'))->toBe(6)
        ->and($cota->usadoHoje('m', 'jogador_id', 1))->toBe(6)
        ->and($cota->autorizar('m', 1, '1.1.1.1')->permitida)->toBeTrue();   // 6 + 6 = 12, cabe no limite do jogador (12)
    expect($cota->autorizar('m', 1, '1.1.1.1')->permitida)->toBeFalse()      // a reserva da anterior já conta: 18 > 12
        ->and($cota->autorizar('m', 2, '9.9.9.9')->permitida)->toBeTrue();
});

it('a reserva é corrigida para o que a partida gastou de verdade', function () {
    config(['hello.agentes.cotas.global' => 100]);
    $cota = app(ControleDeCota::class);

    $a = $cota->autorizar('m', 1, null);
    expect($cota->usadoHoje('m'))->toBe(6);

    $cota->concluir($a->reserva, 2, 300, 40, null);
    expect($cota->usadoHoje('m'))->toBe(2)->and($a->reserva->fresh()->tokens_entrada)->toBe(300);
});

it('a cota global de 100 por modelo deixa cerca de 16 partidas de 6 passos', function () {
    config(['hello.agentes.cotas' => ['global' => 100, 'jogador' => 1000, 'ip' => 1000]]);
    $cota = app(ControleDeCota::class);

    $liberadas = 0;
    while ($cota->autorizar('m', 1, null)->permitida) {
        $liberadas++;
    }

    expect($liberadas)->toBe(16);
});

it('os padrões de cota vêm da configuração do jogo', function () {
    expect(config('hello.agentes.cotas.global'))->toBe(100)->and(config('hello.agentes.passos'))->toBe(6)
        ->and(config('ai.default'))->toBe('groq');
});

it('a reserva é feita sob lock: o lock ocupado nega em vez de furar a cota', function () {
    config(['hello.agentes.cotas' => ['global' => 100, 'jogador' => 100, 'ip' => 100], 'hello.agentes.espera_do_lock' => 0]);
    $segurando = Cache::lock('cota-ia:m', 30);
    expect($segurando->get())->toBeTrue();

    // Com o lock de outra partida preso, esta não espera (espera_do_lock = 0) e é negada.
    $autorizacao = null;
    $inicio = microtime(true);
    try {
        $autorizacao = app(ControleDeCota::class)->autorizar('m', 1, null);
    } finally {
        $segurando->release();
    }

    expect($autorizacao->permitida)->toBeFalse()->and($autorizacao->motivo)->toContain('ocupado')
        ->and(RegistroDeUso::count())->toBe(0)
        ->and(microtime(true) - $inicio)->toBeLessThan(3.0);
})->skip(fn () => ! in_array(config('cache.default'), ['array', 'database', 'redis', 'file'], true));
