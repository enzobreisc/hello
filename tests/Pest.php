<?php

use App\BancoDescartavel\Ambiente;
use App\BancoDescartavel\Esquema;
use App\BancoDescartavel\Limites;
use App\BancoDescartavel\Servidor;
use App\Contas\Jogador;
use App\Jornada\CatalogoDeTarefas;
use App\Jornada\Progresso;
use App\Jornada\Tarefa;
use App\Montador\Execucao;
use App\Montador\Maquina;
use App\Montador\Montador;
use App\Montador\Parser;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

pest()->extend(TestCase::class)
    ->use(RefreshDatabase::class)
    ->in('Feature');

pest()->extend(TestCase::class)->in('Unit');

// Nenhum teste fala com a rede: um pedido HTTP sem simulação explode em vez de chegar ao Groq.
pest()->beforeEach(fn () => Http::preventStrayRequests())->in('Feature', 'Unit');

/**
 * Monta e roda um programa pequeno. `$corpo` vai depois de `INICIO:`; `$dados` dentro de DADOS.
 *
 * @param  array<string, int>  $registradores
 */
function asm(string $corpo, string $dados = '', array $registradores = [], int $limite = Maquina::LIMITE_PADRAO): Execucao
{
    return (new Maquina(Montador::montar(Parser::analisar(asmFonte($corpo, $dados))), $registradores, $limite))->executar();
}

function asmFonte(string $corpo, string $dados = ''): string
{
    return "DADOS SEGMENT\n{$dados}\nDADOS ENDS\nCODIGO SEGMENT\n  ASSUME CS:CODIGO, DS:DADOS\nINICIO:\n{$corpo}\nCODIGO ENDS\n  END INICIO\n";
}

/** @return list<Tarefa> */
function tarefasDeAssembly(): array
{
    return array_values(array_filter(
        app(CatalogoDeTarefas::class)->fase(1)->tarefas,
        fn ($t) => str_starts_with($t->id, 'asm-'),
    ));
}

function solucao(string $id): string
{
    return (string) app(CatalogoDeTarefas::class)->tarefa($id)->extras['solucao'];
}

/**
 * Testes de integração do banco descartável rodam contra um PostgreSQL de verdade. Sem ele eles
 * são pulados com uma mensagem clara, a menos que HELLO_EXIGIR_DESCARTAVEL=1 (CI): aí é falha.
 */
function exigirBancoDescartavel(): void
{
    static $disponivel = null;
    $servidor = Servidor::daConfig();
    $disponivel ??= $servidor->disponivel();
    if ($disponivel) {
        return;
    }
    $d = $servidor->destino();
    $msg = "PostgreSQL descartável indisponível em {$d['host']}:{$d['port']} (banco {$d['dbname']}). "
        .'Suba o banco (docker compose up -d) e ajuste DB_DESCARTAVEL_* no .env (a porta local é 5433 no compose).';
    if (config('hello.sql.exigir')) {
        test()->fail($msg);
    }
    test()->markTestSkipped($msg);
}

/** Esquemas criados pelo teste: apagados no fim, mesmo se o teste falhar. @var list<Esquema> */
$GLOBALS['esquemasDeTeste'] = [];

function novoEsquema(?Limites $limites = null, bool $vigiar = true): Esquema
{
    $e = Esquema::criar(Servidor::daConfig(), $limites ?? Limites::daConfig());
    $GLOBALS['esquemasDeTeste'][] = $e;
    if ($vigiar) {
        $e->vigiar();
    }

    return $e;
}

function novoAmbiente(?Limites $limites = null): Ambiente
{
    return new Ambiente(novoEsquema($limites));
}

function apagarEsquemasDeTeste(): void
{
    foreach ($GLOBALS['esquemasDeTeste'] as $e) {
        $e->apagar();
    }
    $GLOBALS['esquemasDeTeste'] = [];
}

/** @return array{esquemas: int, roles: int} o que de tentativa existe agora no banco descartável */
function restosNoBanco(): array
{
    $admin = Servidor::daConfig()->admin();

    return [
        'esquemas' => (int) $admin->query("SELECT count(*) FROM pg_namespace WHERE nspname ~ '^t_[0-9]{10}_[0-9a-f]{12}$'")->fetchColumn(),
        'roles' => (int) $admin->query("SELECT count(*) FROM pg_roles WHERE rolname ~ '^r_[0-9]{10}_[0-9a-f]{12}$'")->fetchColumn(),
    ];
}

/** Marca como feitas todas as tarefas das fases dadas (todas, se não disser quais). */
function fecharFases(Jogador $jogador, ?array $fases = null): Jogador
{
    foreach ($fases ?? [1, 2, 3, 4, 5, 6] as $n) {
        foreach (app(CatalogoDeTarefas::class)->fase($n)->tarefas as $tarefa) {
            Progresso::firstOrCreate(['jogador_id' => $jogador->id, 'tarefa' => $tarefa->id], ['concluida_em' => now()]);
        }
    }

    return $jogador;
}

/** Entra como um jogador que já fechou todas as fases: as viagens e o final abrem por URL. */
function entrarComTudoFechado(): Jogador
{
    $jogador = fecharFases(Jogador::create());
    test()->actingAs($jogador);

    return $jogador;
}
