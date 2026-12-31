<?php

use App\Escritorio\Catalogo;
use Illuminate\Support\Facades\DB;

/**
 * A prop `escritorio` de GET /fase/{n} (docs/v2/arquitetura.md): nula com o flag desligado, a época montada com o flag
 * ligado, e sempre nula quando a época não tem arquivo válido (a fase cai na mesa de hoje).
 */
function pastaDeEscritorioCom(array $arquivos): string
{
    $pasta = sys_get_temp_dir().'/escritorio-feature-'.uniqid();
    mkdir($pasta);
    foreach ($arquivos as $nome => $conteudo) {
        file_put_contents("{$pasta}/{$nome}", $conteudo);
    }
    register_shutdown_function(function () use ($pasta) {
        array_map('unlink', glob("{$pasta}/*") ?: []);
        @rmdir($pasta);
    });

    return $pasta;
}

it('com o flag desligado a prop é nula', function () {
    config(['hello.escritorio' => false]);
    entrarComTudoFechado();

    $this->get('/fase/1')->assertOk()->assertInertia(fn ($page) => $page->where('escritorio', null));
});

it('com o flag ligado a fase 1 recebe o escritório de 1985, sem mudar o resto da página', function () {
    config(['hello.escritorio' => true]);
    entrarComTudoFechado();

    $this->get('/fase/1')->assertOk()->assertInertia(fn ($page) => $page
        ->component('Fase')
        ->where('fase.numero', 1)
        ->where('proxima', '/viagem/1')
        ->where('escritorio.ano', 1985)
        ->where('escritorio.fase', 1)
        ->has('escritorio.waypoints', 7)
        ->has('escritorio.objetos', 14)
        ->has('escritorio.npcs', 3)
        ->where('escritorio.porta.fechamento', 'asm-5-fim')
        ->where('escritorio.passeio_tarefas', ['asm-1', 'c-1', 'php-1', 'sql-1', 'js-1', 'md-1'])
        ->where('escritorio.marcaveis', Catalogo::de(1)));
});

it('fase sem arquivo de escritório continua sendo a fase de hoje, com o flag ligado', function () {
    config(['hello.escritorio' => true, 'hello.escritorio_pasta' => pastaDeEscritorioCom([])]);
    entrarComTudoFechado();

    // As fases cujo arquivo ainda não existe em docs/escritorios (a lista encolhe a cada época entregue) e que o jogo serve.
    $semArquivo = array_filter(array_keys(Catalogo::ANO_DA_FASE), fn (int $fase) => in_array($fase, config('hello.fases_ativas'), true) && ! is_file(base_path('docs/escritorios/'.Catalogo::ANO_DA_FASE[$fase].'.json')));
    foreach ($semArquivo as $fase) {
        $url = "/fase/{$fase}";
        $this->get($url)->assertOk()->assertInertia(fn ($page) => $page->component('Fase')->where('escritorio', null));
    }
});

it('arquivo quebrado ou fora do contrato não derruba a página: a prop é nula', function (string $conteudo) {
    config(['hello.escritorio' => true, 'hello.escritorio_pasta' => pastaDeEscritorioCom(['1985.json' => $conteudo])]);
    entrarComTudoFechado();

    $this->get('/fase/1')->assertOk()->assertInertia(fn ($page) => $page->component('Fase')->where('escritorio', null)->has('fase.tarefas', 5));
})->with([
    'JSON quebrado' => ['{"ano": 1985,'],
    'fora do contrato' => ['{"ano": 1985, "fase": 1}'],
    'lista em vez de objeto' => ['[1, 2, 3]'],
]);

it('fase inativa continua 404, com ou sem escritório', function () {
    config(['hello.escritorio' => true]);
    entrarComTudoFechado();

    $this->get('/fase/2')->assertNotFound();
});

it('a página da fase com o escritório faz no máximo 4 consultas a mais que a versão 1 (o estado do jogador)', function () {
    entrarComTudoFechado();

    config(['hello.escritorio' => false]);
    DB::flushQueryLog();
    DB::enableQueryLog();
    $this->get('/fase/1')->assertOk();
    $sem = count(DB::getQueryLog());

    config(['hello.escritorio' => true]);
    DB::flushQueryLog();
    $this->get('/fase/1')->assertOk();
    $com = count(DB::getQueryLog());

    expect($com)->toBeLessThanOrEqual($sem + 4);
});
