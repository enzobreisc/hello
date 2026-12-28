<?php

use App\BancoDescartavel\CorretorSql;
use App\Correcao\Tentativa;
use App\Jornada\CatalogoDeTarefas;

beforeEach(fn () => exigirBancoDescartavel());
afterEach(fn () => apagarEsquemasDeTeste());

function corrigirSql(string $id, string $codigo): array
{
    $tarefa = app(CatalogoDeTarefas::class)->tarefa($id);
    $t = new Tentativa(['codigo' => $codigo]);
    $t->id = random_int(1, 1_000_000);
    $corretor = new CorretorSql;

    return [$corretor->corrigir($t, $tarefa), $corretor->exemplo($t, $tarefa), $tarefa];
}

function nomesDeTeste(string $id): array
{
    return collect(app(CatalogoDeTarefas::class)->tarefa($id)->etapas)->flatMap(fn ($e) => collect($e['testes'])->pluck('nome'))->all();
}

dataset('tarefas de SQL', ['sql-1', 'sql-2', 'sql-3', 'sql-4', 'sql-5']);

it('a solução de referência passa em todos os testes, na ordem das etapas', function (string $id) {
    [$r, $exemplo, $tarefa] = corrigirSql($id, $tarefa = app(CatalogoDeTarefas::class)->tarefa($id)->extras['solucao']);

    expect(array_map(fn ($x) => $x->nome, $r))->toBe(nomesDeTeste($id))
        ->and(collect($r)->reject->passou->map(fn ($x) => "{$x->nome}: {$x->mensagem}")->all())->toBe([])
        ->and($tarefa->etapasConcluidas(array_map(fn ($x) => $x->passou, $r)))->toBe(3);
    expect($exemplo)->toBeArray()->and($exemplo)->toHaveKey('msg');
})->with('tarefas de SQL');

it('o código inicial de cada tarefa não passa (e a primeira etapa falha)', function (string $id) {
    [$r] = corrigirSql($id, app(CatalogoDeTarefas::class)->tarefa($id)->code);

    expect($r[0]->passou)->toBeFalse()
        ->and(collect($r)->every->passou)->toBeFalse();
})->with('tarefas de SQL');

it('o código ingênuo do sql-4 perde a corrida: vende mais do que o estoque', function () {
    [$r] = corrigirSql('sql-4', app(CatalogoDeTarefas::class)->tarefa('sql-4')->code);
    $porNome = collect($r)->keyBy('nome');

    expect($porNome['uma venda confirmada em vinte tentativas']->passou)->toBeFalse()
        ->and($porNome['uma venda confirmada em vinte tentativas']->mensagem)->toMatch('/^Com 1 unidade e 20 compras, [2-5] foram confirmadas/')
        ->and($porNome['trava de segurança no banco']->passou)->toBeFalse();
});

it('sql-4 e sql-5 dão o mesmo resultado em rodadas repetidas (sem sorte)', function () {
    foreach (['sql-4', 'sql-5'] as $id) {
        for ($i = 0; $i < 2; $i++) {
            [$r] = corrigirSql($id, app(CatalogoDeTarefas::class)->tarefa($id)->extras['solucao']);
            expect(collect($r)->every->passou)->toBeTrue("{$id} rodada {$i}");
        }
    }
});

it('o sql-3 com índice completo (não parcial) passa as etapas 1 e 2 mas não a 3', function () {
    $codigo = "CREATE INDEX a ON pedidos (situacao, criado_em);\nCREATE INDEX b ON pedidos (cliente_id, criado_em);";
    [$r] = corrigirSql('sql-3', $codigo);
    $porNome = collect($r)->keyBy('nome');

    expect($porNome['o plano usa um índice']->passou)->toBeTrue()
        ->and($porNome['terceira página']->passou)->toBeTrue()
        ->and($porNome['índice parcial dos abertos']->passou)->toBeFalse()
        ->and($porNome['índice parcial dos abertos']->mensagem)->toContain('parcial');
});

it('o sql-2 com BETWEEN erra a borda do mês e diz por quê, sem mostrar dados', function () {
    $codigo = "SELECT c.nome, COUNT(DISTINCT p.id) AS pedidos, COALESCE(SUM(i.qtd * i.preco), 0) AS total\nFROM clientes c LEFT JOIN pedidos p ON p.cliente_id = c.id AND p.criado_em BETWEEN '2005-03-01' AND '2005-03-31' AND p.situacao <> 'cancelado'\nLEFT JOIN itens i ON i.pedido_id = p.id GROUP BY c.id, c.nome ORDER BY total DESC, c.nome";
    [$r] = corrigirSql('sql-2', $codigo);
    $porNome = collect($r)->keyBy('nome');

    expect($porNome['o último segundo de março entra']->passou)->toBeFalse()
        ->and($porNome['total por cliente']->passou)->toBeFalse()
        ->and($porNome['pedido cancelado não conta']->passou)->toBeTrue();
});

it('erro de sintaxe falha todos os testes com o motivo do jogador, sem DETAIL', function (string $id) {
    [$r] = corrigirSql($id, "-- preparar\nCREATE TABLE x (\n-- relatorio\nSELECT 1\n-- compra\nSELEC");

    expect(collect($r)->every(fn ($x) => ! $x->passou))->toBeTrue()
        ->and($r[0]->mensagem)->toMatch('/^(Seu SQL falhou|Faltou|Escreva|O relatório)/');
})->with('tarefas de SQL');

it('uma consulta que erra só nos dados escondidos não vaza esses dados pela mensagem de erro', function () {
    $codigo = "SELECT 'x' AS nome, (CASE WHEN (SELECT count(*) FROM clientes) > 3 THEN (SELECT string_agg(nome, ',') FROM clientes)::int ELSE 1 END) AS pedidos, 1 AS total";
    [$r, $exemplo] = corrigirSql('sql-2', $codigo);
    $saida = json_encode([$r, $exemplo], JSON_UNESCAPED_UNICODE);

    expect(collect($r)->every(fn ($x) => ! $x->passou))->toBeTrue()
        ->and($r[0]->mensagem)->toContain('SQLSTATE 22P02');
    foreach (['Davi', 'Elisa', 'Fred', 'Bruno'] as $nome) {
        expect($saida)->not->toContain($nome);
    }
});

it('nada escondido sai: nem o esperado, nem a massa, nem a solução, nem DETAIL do servidor', function () {
    $proibido = ['312.50', '189.90', '999', 'Key (', 'DETAIL', 'Célia', 'generate_series', 'solucao'];
    foreach (['sql-1', 'sql-2', 'sql-3', 'sql-4', 'sql-5'] as $id) {
        foreach ([app(CatalogoDeTarefas::class)->tarefa($id)->code, app(CatalogoDeTarefas::class)->tarefa($id)->extras['solucao']] as $codigo) {
            [$r, $exemplo] = corrigirSql($id, $codigo);
            $saida = json_encode([array_map(fn ($x) => [$x->nome, $x->passou, $x->mensagem], $r), $exemplo], JSON_UNESCAPED_UNICODE);
            foreach ($proibido as $p) {
                expect($saida)->not->toContain($p, "{$id} vazou {$p}");
            }
        }
    }
});

it('o exemplo segue o contrato que o front espera (res, plano, msg com cols e lin)', function () {
    [, $e1] = corrigirSql('sql-1', app(CatalogoDeTarefas::class)->tarefa('sql-1')->extras['solucao']);
    [, $e3] = corrigirSql('sql-3', app(CatalogoDeTarefas::class)->tarefa('sql-3')->extras['solucao']);
    [, $e4] = corrigirSql('sql-4', app(CatalogoDeTarefas::class)->tarefa('sql-4')->extras['solucao']);

    foreach ([$e1['res'], $e3['res'], $e3['plano'], $e4['res']] as $tabela) {
        expect($tabela)->toHaveKeys(['cols', 'lin'])
            ->and($tabela['cols'][0])->toHaveKey('t')
            ->and($tabela['lin'][0]['cs'][0])->toHaveKey('t');
    }
    expect($e3['plano']['cols'][0]['t'])->toBe('QUERY PLAN')
        ->and(collect($e3['plano']['lin'])->pluck('cs.0.t')->implode("\n"))->toContain('Index Scan')->not->toContain('Seq Scan')
        ->and($e3['msg'])->toStartWith('Consulta: ')
        ->and($e4['msg'])->toStartWith('Estoque final: ');
});

it('coluna com outro nome: a mensagem diz que é uma coluna (SQLSTATE 42703), sem citar o nome que o teste esperava', function () {
    $solucao = app(CatalogoDeTarefas::class)->tarefa('sql-1')->extras['solucao'];
    [$r] = corrigirSql('sql-1', str_ireplace('preco', 'valor', $solucao));

    $mensagens = collect($r)->reject->passou->pluck('mensagem')->filter(fn ($m) => str_contains((string) $m, '42703'));

    expect($mensagens)->not->toBeEmpty();
    foreach ($mensagens as $m) {
        expect($m)->toContain('coluna')->toContain('SQLSTATE 42703')->not->toContain('preco');
    }
});
