<?php

use App\BancoDescartavel\FiltroDeErros;

describe('FiltroDeErros', function () {
    it('troca o texto do PostgreSQL por uma frase em português, escolhida pelo SQLSTATE', function () {
        expect(FiltroDeErros::paraJogador('42P01', 'relation "pedidoss" does not exist', 'SELECT * FROM pedidoss'))
            ->toBe('A tabela `pedidoss` não existe. Confira o nome e se ela foi criada antes.')
            ->and(FiltroDeErros::paraJogador('42601', 'syntax error at or near "SELEC"', 'SELEC 1'))
            ->toBe('Erro de sintaxe perto de `SELEC`. Confira vírgulas, parênteses e palavras-chave.')
            ->and(FiltroDeErros::paraJogador('22012', 'division by zero'))->toBe('Divisão por zero.');
    });

    it('diz a coluna que o jogador digitou e a tabela dela (42703)', function () {
        // INSERT: o servidor cita a tabela.
        expect(FiltroDeErros::paraJogador('42703', 'column "preco" of relation "produtos" does not exist', 'INSERT INTO produtos (id, preco) VALUES (1, 2)'))
            ->toBe('A coluna `preco` não existe na tabela `produtos`. Confira se o nome está igual ao do CREATE TABLE.')
            // SELECT: o servidor não cita; o SQL do jogador só tem uma tabela.
            ->and(FiltroDeErros::paraJogador('42703', 'column "preco" does not exist', 'SELECT preco FROM produtos WHERE id = 1'))
            ->toBe('A coluna `preco` não existe na tabela `produtos`. Confira se o nome está igual ao do CREATE TABLE.')
            // Mais de uma tabela: só a coluna.
            ->and(FiltroDeErros::paraJogador('42703', 'column "preco" does not exist', 'SELECT preco FROM produtos p JOIN itens i ON i.id = p.id'))
            ->toBe('A coluna `preco` não existe. Confira o nome e de que tabela ela vem.');
    });

    it('só devolve um nome que o próprio jogador escreveu', function () {
        // O nome veio do servidor (uma restrição criada por ele), não do SQL do jogador: não volta.
        expect(FiltroDeErros::paraJogador('23505', 'duplicate key value violates unique constraint "pedidos_pkey"', 'INSERT INTO pedidos VALUES (1)'))
            ->toBe('Um valor se repetiu onde a tabela exige valor único (chave primária ou UNIQUE).');
    });

    it('nunca devolve esquema, papel, host, porta, cursor interno nem catálogo', function (string $sqlstate, string $bruto, string $sql) {
        $saida = FiltroDeErros::paraJogador($sqlstate, $bruto, $sql, ['t_1766000000_abcdefabcdef', 'r_1766000000_abcdefabcdef', 'hello_descartavel', '10.0.0.7', '6543']);

        expect($saida)->not->toMatch('/[tr]_\d{10}_[0-9a-f]{12}/')
            ->not->toContain('hello_descartavel')->not->toContain('10.0.0.7')->not->toContain('6543')
            ->not->toContain('hello_c')->not->toContain('pg_authid')->not->toContain('ERROR')->not->toContain('DETAIL');
    })->with([
        'outro esquema digitado' => ['42501', 'permission denied for schema t_1766000000_abcdefabcdef', 'SELECT * FROM t_1766000000_abcdefabcdef.segredo'],
        'esquema qualificado' => ['42P01', 'relation "t_1766000000_abcdefabcdef.nada" does not exist', 'SELECT * FROM t_1766000000_abcdefabcdef.nada'],
        'valor com o nome do esquema' => ['22P02', 'invalid input syntax for type integer: "t_1766000000_abcdefabcdef"', 'SELECT current_schema()::int'],
        'papel' => ['42501', 'permission denied for table pg_authid', 'SELECT * FROM pg_authid'],
        'RAISE com o esquema' => ['P0001', 'esquema t_1766000000_abcdefabcdef', "DO \$\$ BEGIN RAISE EXCEPTION '%', current_schema(); END \$\$"],
        'cursor interno' => ['34000', 'cursor "hello_c" does not exist', 'CLOSE hello_c'],
        'conexão' => ['08006', 'connection to server at "10.0.0.7", port 6543 failed: FATAL: database "hello_descartavel"', 'SELECT 1'],
        'host como nome' => ['42P01', 'relation "hello_descartavel" does not exist', 'SELECT * FROM hello_descartavel'],
        'DETAIL na segunda linha' => ['23505', "duplicate key\nDETAIL: Key (id)=(42) already exists.", 'INSERT INTO t VALUES (42)'],
    ]);

    it('SQLSTATE desconhecido ou ausente vira uma frase genérica, sem o texto do servidor', function () {
        expect(FiltroDeErros::paraJogador('ZZ999', 'segredo do servidor'))->toBe('O banco recusou o comando (SQLSTATE ZZ999).')
            ->and(FiltroDeErros::paraJogador(null, 'segredo do servidor'))->toBe('O banco recusou o comando.');
    });

    it('tira nomes internos de um texto pronto (o plano do EXPLAIN)', function () {
        expect(FiltroDeErros::semNomesInternos('Seq Scan on t_1766000000_abcdefabcdef.pedidos  (cost=0.00..5432.00)', ['t_1766000000_abcdefabcdef']))
            ->toBe('Seq Scan on ….pedidos  (cost=0.00..5432.00)');
    });
});

describe('FiltroDeErros nas mensagens dos testes', function () {
    it('diz em palavras o que cada SQLSTATE é, sem inventar nome para os desconhecidos', function () {
        expect(FiltroDeErros::nomeDoErro('23514'))->toBe('regra CHECK, SQLSTATE 23514')
            ->and(FiltroDeErros::nomeDoErro('23503'))->toBe('chave estrangeira (FOREIGN KEY), SQLSTATE 23503')
            ->and(FiltroDeErros::nomeDoErro('99999'))->toBe('erro 99999');
    });

    it('a categoria de um erro de nome distingue coluna e tabela, e nunca cita o nome que o teste esperava', function () {
        expect(FiltroDeErros::categoria('42703'))->toContain('coluna')
            ->and(FiltroDeErros::categoria('42P01'))->toContain('tabela')
            ->and(FiltroDeErros::categoria('42883'))->toContain('modelo')
            ->and(FiltroDeErros::categoria('23505'))->toBeNull();
    });
});
