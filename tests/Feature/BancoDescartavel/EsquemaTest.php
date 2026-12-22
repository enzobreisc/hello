<?php

use App\BancoDescartavel\Esquema;
use App\BancoDescartavel\ExecutorSql;
use App\BancoDescartavel\Limites;
use App\BancoDescartavel\Servidor;

beforeEach(fn () => exigirBancoDescartavel());
afterEach(fn () => apagarEsquemasDeTeste());

it('cria um esquema e um role próprios, sem poderes, com os padrões de tempo', function () {
    $e = novoEsquema();
    $admin = Servidor::daConfig()->admin();

    $role = $admin->query("SELECT rolsuper, rolcreaterole, rolcreatedb, rolreplication, rolbypassrls, rolcanlogin, rolconnlimit, rolconfig FROM pg_roles WHERE rolname = '{$e->papel}'")->fetch(PDO::FETCH_ASSOC);
    expect((bool) $role['rolsuper'])->toBeFalse()
        ->and((bool) $role['rolcreaterole'])->toBeFalse()
        ->and((bool) $role['rolcreatedb'])->toBeFalse()
        ->and((bool) $role['rolreplication'])->toBeFalse()
        ->and((bool) $role['rolbypassrls'])->toBeFalse()
        ->and((bool) $role['rolcanlogin'])->toBeTrue()
        ->and((int) $role['rolconnlimit'])->toBe(8)
        ->and($role['rolconfig'])->toContain("search_path={$e->nome}")->toContain('statement_timeout=5000ms')->toContain('lock_timeout=2000ms');

    $r = (new ExecutorSql($e))->executar('SELECT current_user, current_schema(), current_setting(\'search_path\')');
    expect($r->ok())->toBeTrue()
        ->and($r->comandos[0]->linhas[0][0])->toBe($e->papel)
        ->and($r->comandos[0]->linhas[0][1])->toBe($e->nome);
});

it('nomes têm o instante da criação (usado pela limpeza) e vêm só do servidor', function () {
    $e = novoEsquema();
    expect($e->nome)->toMatch('/^t_\d{10}_[0-9a-f]{12}$/')
        ->and($e->papel)->toMatch('/^r_\d{10}_[0-9a-f]{12}$/')
        ->and(substr($e->nome, 2))->toBe(substr($e->papel, 2));
});

it('apagar remove esquema, role, objetos grandes e sessões', function () {
    $antes = restosNoBanco();
    $e = novoEsquema();
    $x = new ExecutorSql($e);
    expect($x->executar('CREATE TABLE segredo (i int); INSERT INTO segredo VALUES (1); SELECT lo_create(0)')->ok())->toBeTrue();
    $papel = $e->papel;
    $e->pdo()->query('SELECT 1'); // sessão aberta
    $e->apagar();

    $admin = Servidor::daConfig()->admin();
    expect(restosNoBanco())->toBe($antes)
        ->and($admin->query("SELECT count(*) FROM pg_roles WHERE rolname = '{$papel}'")->fetchColumn())->toBe('0')
        ->and($admin->query("SELECT count(*) FROM pg_stat_activity WHERE usename = '{$papel}'")->fetchColumn())->toBe('0')
        ->and($admin->query("SELECT count(*) FROM pg_class WHERE relname = 'segredo'")->fetchColumn())->toBe('0');
});

it('apagar apaga mesmo com um comando travado em andamento (sessão encerrada à força)', function () {
    $e = novoEsquema(vigiar: false);
    $antes = restosNoBanco();
    $pdo = $e->pdo();
    $pdo->exec('BEGIN');
    $pdo->exec('CREATE TABLE a (i int)');
    $e->apagar();
    expect(restosNoBanco()['roles'])->toBe($antes['roles'] - 1);
});

it('limpa esquemas e roles com mais de 10 minutos a cada nova tentativa, e só eles', function () {
    $admin = Servidor::daConfig()->admin();
    $velho = (time() - 11 * 60).'_aaaaaaaaaaaa';
    $novo = (time() - 60).'_bbbbbbbbbbbb';
    $orfao = (time() - 3600).'_cccccccccccc'; // role sem esquema
    foreach ([$velho, $novo] as $s) {
        $admin->exec("CREATE ROLE \"r_{$s}\" LOGIN NOSUPERUSER NOINHERIT");
        $admin->exec("CREATE SCHEMA \"t_{$s}\"");
        $admin->exec("GRANT USAGE, CREATE ON SCHEMA \"t_{$s}\" TO \"r_{$s}\"");
    }
    $admin->exec("CREATE ROLE \"r_{$orfao}\" LOGIN NOSUPERUSER NOINHERIT");

    novoEsquema(vigiar: false); // a nova tentativa dispara a limpeza

    $existe = fn (string $sql) => $admin->query($sql)->fetchColumn() === '1';
    expect($existe("SELECT count(*) FROM pg_namespace WHERE nspname = 't_{$velho}'"))->toBeFalse()
        ->and($existe("SELECT count(*) FROM pg_roles WHERE rolname = 'r_{$velho}'"))->toBeFalse()
        ->and($existe("SELECT count(*) FROM pg_roles WHERE rolname = 'r_{$orfao}'"))->toBeFalse()
        ->and($existe("SELECT count(*) FROM pg_namespace WHERE nspname = 't_{$novo}'"))->toBeTrue()
        ->and($existe("SELECT count(*) FROM pg_roles WHERE rolname = 'r_{$novo}'"))->toBeTrue();

    Esquema::limparAntigos(Servidor::daConfig(), Limites::daConfig(), time() + 3600); // limpa o "novo" também
    expect($existe("SELECT count(*) FROM pg_namespace WHERE nspname = 't_{$novo}'"))->toBeFalse();
});

it('o banco descartável é outro banco, com outro usuário e outra senha que o do jogo', function () {
    $jogo = config('database.connections.pgsql');
    $desc = config('database.connections.descartavel');

    expect($desc['database'])->not->toBe($jogo['database'])
        ->and($desc['username'])->not->toBe($jogo['username'])
        ->and($desc['password'])->not->toBe($jogo['password']);
});

it('o módulo nunca usa a conexão do jogo (DB:: / conexão padrão do Laravel)', function () {
    $achados = [];
    foreach (glob(app_path('BancoDescartavel/{,Testes/}*.php'), GLOB_BRACE) as $arquivo) {
        $texto = (string) file_get_contents($arquivo);
        if (preg_match('/\bDB::|Illuminate\\\\Support\\\\Facades\\\\DB|->connection\(|\bEloquent|Illuminate\\\\Database\\\\Eloquent/', $texto) === 1) {
            $achados[] = basename($arquivo);
        }
    }
    expect($achados)->toBe([]);
});
