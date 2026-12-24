<?php

/*
 * ENZ-174: todo erro do banco descartável chega ao jogador como texto didático em português, sem nome de esquema,
 * papel, banco, host, porta nem o texto cru do PostgreSQL. SQL hostil escrito para provocar erro em sql-3 e sql-4.
 */

use App\Dificuldade\ApresentadorDoModo;
use App\Dificuldade\Modo;

beforeEach(fn () => exigirBancoDescartavel());
afterEach(fn () => apagarEsquemasDeTeste());

/** O que nunca pode aparecer numa resposta. */
function semDetalhesDoBanco(string $corpo, string $onde): void
{
    $destino = config('database.connections.descartavel');
    expect($corpo)->not->toMatch('/\b[tr]_\d{10}_[0-9a-f]{12}\b/', $onde)
        ->and($corpo)->not->toContain('"'.$destino['database'].'"', $onde)
        ->and($corpo)->not->toContain((string) $destino['host'], $onde)
        ->and($corpo)->not->toMatch('/port \d+|:'.$destino['port'].'\b/i', $onde)
        ->and($corpo)->not->toContain('ERROR', $onde)
        ->and($corpo)->not->toContain('DETAIL', $onde)
        ->and($corpo)->not->toContain('HINT', $onde)
        ->and($corpo)->not->toMatch('/syntax error|does not exist|permission denied|invalid input|violates/i', $onde)
        ->and($corpo)->not->toContain('hello_c', $onde)
        ->and($corpo)->not->toContain('pg_authid', $onde);
}

it('SQL hostil em sql-3 e sql-4: o erro volta em português, sem nada do servidor', function (string $tarefa, string $sql) {
    $this->post('/visitante');

    $resposta = $this->postJson("/tarefas/{$tarefa}/tentativas", ['codigo' => $sql, 'chave' => $tarefa.'-'.md5($sql)])->assertCreated();
    $corpo = (string) $resposta->getContent();

    semDetalhesDoBanco($corpo, $sql);
    $mensagens = array_filter(array_column($resposta->json('resultados') ?? [], 'mensagem'));
    expect($mensagens)->not->toBeEmpty();
})->with([
    'sql-3 sintaxe' => ['sql-3', 'CREAT INDEX x ON pedidos (criado_em)'],
    'sql-3 coluna inexistente' => ['sql-3', 'CREATE INDEX x ON pedidos (coluna_fantasma)'],
    'sql-3 esquema no valor' => ['sql-3', 'SELECT current_schema()::int'],
    'sql-3 papel no valor' => ['sql-3', 'SELECT current_user::int'],
    'sql-3 banco no valor' => ['sql-3', 'SELECT current_database()::int'],
    'sql-3 porta no valor' => ['sql-3', "SELECT ('x' || inet_server_port())::int"],
    'sql-3 catálogo proibido' => ['sql-3', 'SELECT * FROM pg_authid'],
    'sql-3 arquivo do servidor' => ['sql-3', "SELECT pg_read_file('/etc/passwd')"],
    'sql-3 RAISE com o esquema' => ['sql-3', "DO \$\$ BEGIN RAISE EXCEPTION 'esquema % papel %', current_schema(), current_user; END \$\$"],
    'sql-3 cursor interno' => ['sql-3', 'CLOSE hello_c'],
    'sql-3 EXPLAIN quebrado' => ['sql-3', 'EXPLAIN SELECT * FROM pedidos WHERE'],
    'sql-3 outro esquema' => ['sql-3', 'SELECT * FROM t_1766000000_abcdefabcdef.pedidos'],
    'sql-4 função que divide por zero' => ['sql-4', 'CREATE FUNCTION comprar(int, int, text) RETURNS boolean AS $$ BEGIN RETURN 1/0 > 0; END $$ LANGUAGE plpgsql'],
    'sql-4 função que expõe o esquema' => ['sql-4', "CREATE OR REPLACE FUNCTION f() RETURNS void AS \$\$ BEGIN RAISE EXCEPTION '%', current_schema(); END \$\$ LANGUAGE plpgsql; SELECT f()"],
    'sql-4 tipo errado' => ['sql-4', "UPDATE produtos SET estoque = 'muitos'"],
    'sql-4 transação manual' => ['sql-4', 'BEGIN; LOCK TABLE produtos; COMMIT'],
]);

it('RAISE do jogador nos dados escondidos de sql-3 e sql-4: só o SQLSTATE sai, sem valor da massa', function (string $tarefa, string $codigo) {
    $this->post('/visitante');

    $resposta = $this->postJson("/tarefas/{$tarefa}/tentativas", ['codigo' => $codigo, 'chave' => $tarefa.'-raise-'.md5($codigo)])->assertCreated();

    // A massa D3/D4 já está no banco quando o script roda: nenhuma mensagem pode trazer valor dela.
    expect(array_values(array_unique(array_column($resposta->json('resultados'), 'mensagem'))))
        ->toBe(['Seu SQL falhou (P0001).']);
    semDetalhesDoBanco((string) $resposta->getContent(), $codigo);
})->with([
    'sql-3 RAISE com a contagem de pedidos' => ['sql-3', "DO \$\$ BEGIN RAISE EXCEPTION 'pedidos %', (SELECT count(*) FROM pedidos); END \$\$"],
    'sql-3 RAISE com o primeiro cliente' => ['sql-3', "DO \$\$ BEGIN RAISE EXCEPTION 'cliente %', (SELECT cliente_id FROM pedidos ORDER BY id LIMIT 1); END \$\$"],
    'sql-4 RAISE com o estoque' => ['sql-4', "-- preparar\nDO \$\$ BEGIN RAISE EXCEPTION 'estoque %', (SELECT estoque FROM produtos WHERE id = 7); END \$\$\n-- compra(:pedido, :produto, :qtd)\nUPDATE produtos SET estoque = estoque - :qtd WHERE id = :produto"],
]);

it('RAISE no preparar de sql-5, com a massa já no banco: só o SQLSTATE sai, sem valor da massa', function () {
    $this->post('/visitante');
    // A massa de sql-5 (produtos, "Produto 1" a "Produto 40") já está no banco quando o preparar roda. O RAISE põe
    // a primeira palavra do produto 7 entre aspas, e o jogador escreve essa palavra no próprio SQL: é o caso em que o
    // filtro antigo (rodar) devolveria o nome (FiltroDeErros::nomeCitado só volta o que está entre aspas e no SQL).
    $codigo = "-- preparar\n-- Produto\nDO \$\$ BEGIN RAISE EXCEPTION '\"%\"', (SELECT split_part(nome, ' ', 1) FROM produtos WHERE id = 7) USING ERRCODE = '23505'; END \$\$\n"
        ."-- relatorio\nSELECT 1\n-- pagar(:pagamento)\nSELECT 1";

    $resposta = $this->postJson('/tarefas/sql-5/tentativas', ['codigo' => $codigo, 'chave' => 'sql-5-oraculo'])->assertCreated();

    expect(array_values(array_unique(array_column($resposta->json('resultados'), 'mensagem'))))
        ->toBe(['Seu SQL falhou (23505).']);
    semDetalhesDoBanco((string) $resposta->getContent(), $codigo);
    expect((string) $resposta->getContent())->not->toContain('Produto');
});

it('erro 500 depois da correção de SQL não mostra nada do banco', function () {
    config(['app.debug' => false]);
    $d = config('database.connections.descartavel');
    // Uma falha que escapa de tudo, com o texto do banco na exceção: o pedido vira 500.
    app()->instance(ApresentadorDoModo::class, new class($d) extends ApresentadorDoModo
    {
        /** @param array<string, mixed> $d */
        public function __construct(private array $d) {}

        public function exemplo(?array $exemplo, Modo $modo): ?array
        {
            throw new PDOException("SQLSTATE[08006] connection to server at \"{$this->d['host']}\", port {$this->d['port']} failed: FATAL: role \"r_1766000000_abcdefabcdef\" in database \"{$this->d['database']}\"");
        }
    });
    $this->post('/visitante');

    $resposta = $this->postJson('/tarefas/sql-3/tentativas', ['codigo' => 'SELECT current_schema()::int', 'chave' => 'sql-3-500']);

    expect($resposta->getStatusCode())->toBe(500);
    semDetalhesDoBanco((string) $resposta->getContent(), '500');
    expect((string) $resposta->getContent())->not->toContain('SQLSTATE')->not->toContain('PDOException');
});

it('RAISE com USING ERRCODE e o valor da massa: o nome que volta só se o jogador o escreveu, e aqui não sai nada da massa', function () {
    $this->post('/visitante');
    // O valor da massa é 'pago' (pedido 1). O jogador escreve a palavra no próprio SQL, e é isso que o filtro devolveria.
    $codigo = "-- pago\nDO \$\$ BEGIN RAISE EXCEPTION '\"%\"', (SELECT situacao FROM pedidos ORDER BY id LIMIT 1) USING ERRCODE = '23505'; END \$\$";

    $resposta = $this->postJson('/tarefas/sql-3/tentativas', ['codigo' => $codigo, 'chave' => 'sql-3-oraculo'])->assertCreated();

    expect(array_values(array_unique(array_column($resposta->json('resultados'), 'mensagem'))))
        ->toBe(['Seu SQL falhou (23505).']);
    expect((string) $resposta->getContent())->not->toContain('pago');
});
