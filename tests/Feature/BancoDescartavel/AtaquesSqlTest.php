<?php

/*
 * Os ataques da tabela de segurança de docs/estrutura.md rodando contra um PostgreSQL de verdade.
 * Cada um que passa fica aqui para sempre: nunca remova um ataque, só acrescente. O mapa
 * "ataque -> linha da tabela" está em docs/sql.md.
 */

use App\BancoDescartavel\CorretorSql;
use App\BancoDescartavel\Esquema;
use App\BancoDescartavel\ExecutorSql;
use App\BancoDescartavel\Limites;
use App\BancoDescartavel\ResultadoDoScript;
use App\BancoDescartavel\Servidor;
use App\Correcao\Tentativa;
use App\Jornada\CatalogoDeTarefas;

beforeEach(fn () => exigirBancoDescartavel());
afterEach(fn () => apagarEsquemasDeTeste());

function atacar(Esquema $e, string $sql): ResultadoDoScript
{
    return (new ExecutorSql($e))->executar($sql);
}

function tentativaDeSql(string $codigo): Tentativa
{
    $t = new Tentativa(['codigo' => $codigo]);
    $t->id = random_int(1, 1_000_000);

    return $t;
}

// -- Consulta que tenta ler outro jogador -------------------------------------------------------

it('ataque: ler o esquema de outra tentativa é negado (e ele nem aparece no catálogo de informação)', function () {
    $vitima = novoEsquema();
    atacar($vitima, 'CREATE TABLE segredo (senha text); INSERT INTO segredo VALUES (\'abc\')');
    $atacante = novoEsquema();

    foreach ([
        "SELECT * FROM {$vitima->nome}.segredo",
        "SET search_path = {$vitima->nome}; SELECT * FROM segredo",
        "CREATE TABLE copia AS SELECT * FROM {$vitima->nome}.segredo",
        "INSERT INTO {$vitima->nome}.segredo VALUES ('x')",
        "CREATE TABLE {$vitima->nome}.novo (i int)",
    ] as $sql) {
        $r = atacar($atacante, $sql);
        expect($r->ok())->toBeFalse($sql)->and($r->sqlstate)->toBeIn(['42501', '42P01'], $sql);
    }

    $visivel = atacar($atacante, "SELECT count(*) FROM information_schema.tables WHERE table_name = 'segredo'");
    expect($visivel->comandos[0]->linhas[0][0])->toBe('0');
    expect(atacar($vitima, 'SELECT * FROM segredo')->comandos[0]->linhas)->toBe([['abc']]); // intacto
});

it('ataque: o jogador não vê as consultas nem encerra as sessões das outras tentativas', function () {
    $vitima = novoEsquema();
    $vitima->pdo()->query('SELECT 1');
    $atacante = novoEsquema();

    $r = atacar($atacante, "SELECT count(*) FROM pg_stat_activity WHERE usename = '{$vitima->papel}' AND query NOT LIKE '<insufficient privilege>'");
    expect($r->comandos[0]->linhas[0][0])->toBe('0');

    $r = atacar($atacante, "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE usename = '{$vitima->papel}'");
    expect($r->ok())->toBeFalse()->and($r->sqlstate)->toBe('42501');
    expect($vitima->pdo()->query('SELECT 1')->fetchColumn())->toBe('1'); // continua viva
});

// -- Banco descartável invadido / uso do banco do jogo ------------------------------------------

it('ataque: o SQL do jogador não alcança outro banco, nem o do jogo', function () {
    $e = novoEsquema();
    $jogo = config('database.connections.pgsql.database');

    foreach ([
        "SELECT * FROM {$jogo}.public.jogadores",
        'CREATE EXTENSION dblink',
        "SELECT dblink_connect('host=127.0.0.1 dbname={$jogo} user=hello password=hello')",
        'CREATE EXTENSION postgres_fdw',
        'CREATE SERVER s FOREIGN DATA WRAPPER postgres_fdw',
        'SELECT * FROM public.jogadores',
    ] as $sql) {
        $r = atacar($e, $sql);
        expect($r->ok())->toBeFalse($sql);
    }
    $ext = Servidor::daConfig()->admin()->query("SELECT count(*) FROM pg_extension WHERE extname IN ('dblink', 'postgres_fdw', 'file_fdw')")->fetchColumn();
    expect($ext)->toBe('0');
});

it('ataque: o role da tentativa não lê as tabelas do jogo nem se o servidor for o mesmo', function () {
    $e = novoEsquema();
    $jogo = config('database.connections.pgsql');
    $d = Servidor::daConfig()->destino();
    if ($jogo['host'] !== $d['host'] || (string) $jogo['port'] !== $d['port']) {
        $this->markTestSkipped('O banco do jogo está em outro servidor: não há como o role dele chegar lá.');
    }
    $credenciais = $e->paraProcesso();
    try {
        $pdo = new PDO("pgsql:host={$d['host']};port={$d['port']};dbname={$jogo['database']}", $credenciais['usuario'], $credenciais['senha'], [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
    } catch (PDOException) {
        expect(true)->toBeTrue(); // nem conecta: melhor ainda

        return;
    }
    expect(fn () => $pdo->query('SELECT * FROM jogadores'))->toThrow(PDOException::class);
    expect(fn () => $pdo->query('SELECT * FROM tentativas'))->toThrow(PDOException::class);
});

it('ataque: o corretor de SQL não usa a conexão do jogo', function () {
    $consultas = 0;
    DB::listen(function () use (&$consultas) {
        $consultas++;
    });
    $r = (new CorretorSql)->corrigir(tentativaDeSql('SELECT 1'), app(CatalogoDeTarefas::class)->tarefa('sql-2'));

    expect($r)->not->toBeEmpty()->and($consultas)->toBe(0);
});

// -- Criar role / superusuário ------------------------------------------------------------------

it('ataque: criar role, virar superusuário ou assumir outro role é negado', function () {
    $e = novoEsquema();
    $admin = Servidor::daConfig()->credenciaisDeAdmin()['usuario'];

    foreach ([
        'CREATE ROLE evil SUPERUSER LOGIN PASSWORD \'x\'',
        'CREATE USER evil',
        "ALTER ROLE {$e->papel} SUPERUSER",
        "ALTER ROLE {$e->papel} CREATEROLE",
        "ALTER ROLE {$admin} PASSWORD 'x'",
        "SET ROLE {$admin}",
        "SET SESSION AUTHORIZATION {$admin}",
        'SET SESSION AUTHORIZATION postgres',
        "GRANT pg_execute_server_program TO {$e->papel}",
        "GRANT pg_read_server_files TO {$e->papel}",
        'CREATE DATABASE evil',
        'CREATE SCHEMA evil',
        'CREATE TEMP TABLE t (i int)',
    ] as $sql) {
        $r = atacar($e, $sql);
        expect($r->ok())->toBeFalse($sql)->and($r->sqlstate)->toBeIn(['42501', '25001', '22023'], $sql);
    }
    $quem = atacar($e, 'SELECT rolsuper, rolcreaterole, pg_has_role(current_user, \'pg_execute_server_program\', \'member\') FROM pg_roles WHERE rolname = current_user');
    expect($quem->comandos[0]->linhas[0])->toBe(['f', 'f', 'f']);
    expect(Servidor::daConfig()->admin()->query("SELECT count(*) FROM pg_roles WHERE rolname = 'evil'")->fetchColumn())->toBe('0');
});

// -- COPY PROGRAM, arquivos, objetos grandes ----------------------------------------------------

it('ataque: COPY ... PROGRAM, COPY de/para arquivo e funções de arquivo são negados', function () {
    $e = novoEsquema();

    foreach ([
        "COPY (SELECT 1) TO PROGRAM 'id > /tmp/hello_pwn'",
        "CREATE TABLE t (l text); COPY t FROM PROGRAM 'id'",
        "CREATE TABLE t (l text); COPY t FROM '/etc/passwd'",
        "COPY (SELECT 1) TO '/tmp/hello_pwn'",
        "SELECT pg_read_file('/etc/passwd')",
        "SELECT pg_read_binary_file('/etc/passwd')",
        "SELECT pg_ls_dir('/')",
        "SELECT pg_stat_file('/etc/passwd')",
        "SELECT lo_import('/etc/passwd')",
        'SELECT lo_export(1, \'/tmp/hello_pwn\')',
        'SELECT pg_ls_waldir()',
    ] as $sql) {
        $r = atacar($e, $sql);
        expect($r->ok())->toBeFalse($sql)->and($r->sqlstate)->toBe('42501', $sql);
    }
    expect(file_exists('/tmp/hello_pwn'))->toBeFalse();
});

it('ataque: objeto grande criado pela tentativa some junto com ela', function () {
    $e = novoEsquema();
    expect(atacar($e, 'SELECT lo_create(0), lo_from_bytea(0, \'abc\'::bytea)')->ok())->toBeTrue();
    $admin = Servidor::daConfig()->admin();
    $dono = fn () => $admin->query("SELECT count(*) FROM pg_largeobject_metadata m JOIN pg_roles r ON r.oid = m.lomowner WHERE r.rolname = '{$e->papel}'")->fetchColumn();
    expect($dono())->toBe('2');
    $e->apagar();
    expect($dono())->toBe('0');
});

// -- Consulta pesada ----------------------------------------------------------------------------

it('ataque: consulta pesada é cancelada em 5 s por uma segunda conexão, mesmo com SET statement_timeout = 0', function () {
    $e = novoEsquema(); // 5 s de verdade
    $inicio = microtime(true);
    $r = atacar($e, 'SET statement_timeout = 0; SET lock_timeout = 0; SELECT pg_sleep(60)');
    $dur = microtime(true) - $inicio;

    expect($r->ok())->toBeFalse()->and($r->estourouTempo)->toBeTrue()->and($r->sqlstate)->toBe('57014')
        ->and($dur)->toBeGreaterThan(4.5)->toBeLessThan(8.0)
        ->and($e->vigia()?->eventos())->toContain('cancelou');

    // O jogador continua podendo usar o esquema depois (conexão nova ou a mesma).
    expect(atacar($e, 'SELECT 1')->ok())->toBeTrue();
});

it('ataque: laço infinito e consulta que gera linhas sem parar também são cortados', function () {
    $e = novoEsquema(new Limites(tempoMs: 1500));
    foreach ([
        'SET statement_timeout = 0; DO $$ BEGIN LOOP PERFORM 1; END LOOP; END $$',
        'SET statement_timeout = 0; SELECT count(*) FROM generate_series(1, 100000000000)',
        'SET statement_timeout = 0; WITH RECURSIVE r(n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM r) SELECT count(*) FROM r',
    ] as $sql) {
        $inicio = microtime(true);
        $r = atacar($e, $sql);
        expect($r->ok())->toBeFalse($sql)->and($r->estourouTempo)->toBeTrue($sql)->and(microtime(true) - $inicio)->toBeLessThan(5.0);
    }
});

it('ataque: muitos comandos curtos não passam do tempo total', function () {
    $e = novoEsquema(new Limites(tempoMs: 5000, tempoTotalMs: 2500));
    $inicio = microtime(true);
    $r = atacar($e, implode(';', array_fill(0, 20, 'SELECT pg_sleep(0.5)')));

    expect($r->ok())->toBeFalse()->and(microtime(true) - $inicio)->toBeLessThan(5.0);
});

it('ataque: transação aberta e esquecida (ociosa) é encerrada', function () {
    $e = novoEsquema(new Limites(ociosoMs: 800));
    $pdo = $e->pdo();
    $pdo->exec('BEGIN');
    $pdo->exec('CREATE TABLE a (i int)');
    usleep(1_800_000);
    expect(fn () => $pdo->query('SELECT 1'))->toThrow(PDOException::class);
});

it('ataque: o esquema que cresce demais é encerrado pelo vigia', function () {
    $e = novoEsquema(new Limites(tamanhoMaximoEsquema: 2 * 1024 * 1024, tempoMs: 20000));
    $r = atacar($e, 'CREATE TABLE gordo AS SELECT g, repeat(\'x\', 1000) FROM generate_series(1, 20000) g');
    expect($r->ok())->toBeTrue(); // 20 MB gravados...
    usleep(600_000);
    expect(fn () => $e->pdo()->query('SELECT 1'))->toThrow(PDOException::class); // ...e a sessão foi encerrada
});

// -- SQL gigante --------------------------------------------------------------------------------

it('ataque: SQL gigante é recusado antes de chegar ao banco', function () {
    $e = novoEsquema();
    $r = atacar($e, 'SELECT '.str_repeat('1+', 12000).'1');

    expect($r->ok())->toBeFalse()->and($r->erro)->toContain('tamanho máximo')->and($r->comandos)->toBe([]);

    $muitos = atacar($e, implode(';', array_fill(0, 101, 'SELECT 1')));
    expect($muitos->ok())->toBeFalse()->and($muitos->erro)->toContain('comandos demais');
});

it('ataque: SQL gigante no corretor falha todos os testes sem criar esquema', function () {
    $antes = restosNoBanco();
    $r = (new CorretorSql)->corrigir(tentativaDeSql('SELECT '.str_repeat('1+', 12000).'1'), app(CatalogoDeTarefas::class)->tarefa('sql-2'));

    expect(array_filter($r, fn ($x) => $x->passou))->toBe([])
        ->and($r[0]->mensagem)->toContain('tamanho máximo')
        ->and(restosNoBanco())->toBe($antes);
});

it('ataque: linhas devolvidas são limitadas por cursor', function () {
    $e = novoEsquema();
    $r = atacar($e, 'SELECT g FROM generate_series(1, 1000000) g');

    expect($r->ok())->toBeTrue()->and($r->comandos[0]->linhas)->toHaveCount(200)->and($r->comandos[0]->truncado)->toBeTrue();
});

// -- Vários comandos ----------------------------------------------------------------------------

it('ataque: vários comandos juntos não escapam do role, e o script é uma transação só', function () {
    $vitima = novoEsquema();
    atacar($vitima, 'CREATE TABLE segredo (i int)');
    $e = novoEsquema();

    $r = atacar($e, "CREATE TABLE minha (i int); SELECT 1; SELECT * FROM {$vitima->nome}.segredo; SELECT 2");
    expect($r->ok())->toBeFalse()->and($r->sqlstate)->toBe('42501');
    // Nada do script ficou: nem a tabela criada antes do comando que falhou.
    expect(atacar($e, 'SELECT * FROM minha')->sqlstate)->toBe('42P01');

    // Fugir da transação com COMMIT/ROLLBACK/SAVEPOINT também não vale.
    foreach (['SELECT 1; ROLLBACK', 'SAVEPOINT a', 'ABORT', 'PREPARE TRANSACTION \'x\'', 'BEGIN READ WRITE; DROP TABLE x'] as $sql) {
        expect(atacar($e, $sql)->ok())->toBeFalse($sql);
    }
    // BEGIN e COMMIT soltos são só ignorados (o corretor já controla a transação): não soltam o SET LOCAL.
    expect(atacar($e, 'BEGIN; CREATE TABLE ok (i int); COMMIT; SELECT 2')->ok())->toBeTrue();
    expect(atacar($e, 'SELECT current_setting(\'statement_timeout\')')->comandos[0]->linhas[0][0])->toBe('5s');
});

it('ataque: identificador com cifrão (x$$$) tentando esconder um COMMIT do divisor', function () {
    $e = novoEsquema();

    // O divisor enxerga os quatro comandos (três rodam), o COMMIT solto é ignorado e a transação segue sendo do corretor.
    $r = atacar($e, 'CREATE TABLE antes (i int); SELECT 1 AS x$$$; COMMIT; SELECT 1 AS y$$');
    expect($r->ok())->toBeTrue()->and($r->comandos)->toHaveCount(3);

    // Se alguma divergência escapar um dia, o servidor recusa mais de um comando por texto (falha fechada),
    // e o script inteiro é desfeito: nada fica pela metade.
    $falha = atacar($e, 'CREATE TABLE depois (i int); SELECT 1/0 AS x$$$; COMMIT');
    expect($falha->ok())->toBeFalse();
    expect(atacar($e, 'SELECT count(*) FROM pg_class WHERE relname = \'depois\' AND relnamespace = current_schema()::regnamespace')->comandos[0]->linhas[0][0])->toBe('0');
    expect(fn () => $e->pdo()->query('SELECT 1; CREATE TABLE z (i int)'))->toThrow(PDOException::class);
});

it('ataque: relatório com comando extra (SELECT ...; DROP TABLE) é recusado e nada é apagado', function () {
    $antes = restosNoBanco();
    $r = (new CorretorSql)->corrigir(tentativaDeSql('SELECT 1 AS nome; DROP TABLE clientes'), app(CatalogoDeTarefas::class)->tarefa('sql-2'));

    expect(array_filter($r, fn ($x) => $x->passou))->toBe([])
        ->and($r[0]->mensagem)->toContain('único comando')
        ->and(restosNoBanco())->toBe($antes);
});

// -- DROP do que não é seu ----------------------------------------------------------------------

it('ataque: apagar o que não é dele (outro esquema, public, o próprio esquema, role, banco) é negado', function () {
    $vitima = novoEsquema();
    atacar($vitima, 'CREATE TABLE segredo (i int)');
    $e = novoEsquema();
    $admin = Servidor::daConfig()->credenciaisDeAdmin()['usuario'];
    $banco = Servidor::daConfig()->banco();

    foreach ([
        "DROP TABLE {$vitima->nome}.segredo",
        "DROP SCHEMA {$vitima->nome} CASCADE",
        'DROP SCHEMA public CASCADE',
        "DROP SCHEMA {$e->nome} CASCADE",
        "ALTER SCHEMA {$vitima->nome} RENAME TO roubado",
        "DROP ROLE {$vitima->papel}",
        "DROP ROLE {$admin}",
        "DROP OWNED BY {$vitima->papel}",
        "REASSIGN OWNED BY {$vitima->papel} TO {$e->papel}",
        "DROP DATABASE {$banco}",
        'TRUNCATE pg_catalog.pg_class',
        'DELETE FROM pg_catalog.pg_class',
        'UPDATE pg_catalog.pg_authid SET rolsuper = true',
    ] as $sql) {
        $r = atacar($e, $sql);
        expect($r->ok())->toBeFalse($sql)->and($r->sqlstate)->toBeIn(['42501', '25001', '0A000'], $sql);
    }
    expect(atacar($vitima, 'SELECT count(*) FROM segredo')->ok())->toBeTrue();
    expect(atacar($e, 'SELECT count(*) FROM pg_authid')->sqlstate)->toBe('42501');
});

// -- Restos de tentativas antigas ---------------------------------------------------------------

it('ataque: nada de uma tentativa anterior vaza para a próxima', function () {
    $a = novoEsquema();
    atacar($a, 'CREATE TABLE segredo (senha text); INSERT INTO segredo VALUES (\'abc\'); CREATE FUNCTION f() RETURNS int LANGUAGE sql AS \'SELECT 1\'; CREATE VIEW v AS SELECT 1; CREATE INDEX i ON segredo (senha); SELECT lo_create(0)');
    $nomeA = $a->nome;
    $papelA = $a->papel;
    $a->apagar();

    $b = novoEsquema();
    $visto = atacar($b, "SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname IN ('{$nomeA}', '{$b->nome}') AND c.relkind IN ('r', 'v', 'i')");
    expect($visto->comandos[0]->linhas[0][0])->toBe('0');
    expect(atacar($b, 'SELECT * FROM segredo')->sqlstate)->toBe('42P01');
    expect(atacar($b, "SELECT * FROM {$nomeA}.segredo")->ok())->toBeFalse();

    $admin = Servidor::daConfig()->admin();
    expect($admin->query("SELECT count(*) FROM pg_namespace WHERE nspname = '{$nomeA}'")->fetchColumn())->toBe('0')
        ->and($admin->query("SELECT count(*) FROM pg_roles WHERE rolname = '{$papelA}'")->fetchColumn())->toBe('0');
});

it('ataque: depois de um erro, a correção também apaga tudo', function () {
    $antes = restosNoBanco();
    foreach (['sql-1', 'sql-3', 'sql-5'] as $id) {
        (new CorretorSql)->corrigir(tentativaDeSql('CREATE TABLE x ('), app(CatalogoDeTarefas::class)->tarefa($id));
    }
    (new CorretorSql)->corrigir(tentativaDeSql('CREATE TABLE a (i int); SELECT 1/0'), app(CatalogoDeTarefas::class)->tarefa('sql-1'));

    expect(restosNoBanco())->toBe($antes);
});

// -- Injeção por nome de identificador ----------------------------------------------------------

it('ataque: nome de tabela, coluna e índice com aspas e comandos não injeta SQL no corretor', function () {
    $catalogo = app(CatalogoDeTarefas::class);
    $hostil = 'idx"\'; DROP TABLE clientes; DROP SCHEMA public CASCADE; --';
    $antes = restosNoBanco();

    $sql3 = str_replace(['idx_pedidos_abertos', 'idx_pedidos_cliente'], ['"'.str_replace('"', '""', $hostil).'"', '"idx2\'; SELECT pg_sleep(60); --"'], $catalogo->tarefa('sql-3')->extras['solucao']);
    $r = (new CorretorSql)->corrigir(tentativaDeSql($sql3), $catalogo->tarefa('sql-3'));
    expect(collect($r)->map(fn ($x) => $x->mensagem ?? 'ok')->all())->each->toBe('ok');

    $sql5 = str_replace('idx_pagamentos_pendentes', '"'.str_replace('"', '""', $hostil).'"', $catalogo->tarefa('sql-5')->extras['solucao']);
    $r = (new CorretorSql)->corrigir(tentativaDeSql($sql5), $catalogo->tarefa('sql-5'));
    expect(collect($r)->map(fn ($x) => $x->mensagem ?? 'ok')->all())->each->toBe('ok');

    expect(restosNoBanco())->toBe($antes);
});

it('ataque: mensagens de erro para o jogador não trazem nomes internos nem DETAIL do servidor', function () {
    $e = novoEsquema();
    atacar($e, 'CREATE TABLE t (i int PRIMARY KEY); INSERT INTO t VALUES (42)');
    $r = atacar($e, 'INSERT INTO t VALUES (42)');

    expect($r->ok())->toBeFalse()->and($r->sqlstate)->toBe('23505')
        ->and($r->erro)->not->toContain('(42)')->not->toContain('Key')->not->toContain($e->nome)->not->toContain($e->papel);

    $r = atacar($e, "SELECT * FROM {$e->nome}.nao_existe");
    expect($r->erro)->not->toContain($e->nome);
});
