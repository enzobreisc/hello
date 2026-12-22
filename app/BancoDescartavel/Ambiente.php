<?php

namespace App\BancoDescartavel;

use PDO;
use PDOException;
use Throwable;

/**
 * O que um teste escondido usa: conexão do role da tentativa, consultas com parâmetros (o texto do
 * jogador nunca entra em SQL do corretor, nem nome de índice: tudo vai por parâmetro), isolamento
 * por transação que sempre desfaz e leitura de plano.
 */
final class Ambiente
{
    public readonly ExecutorSql $executor;

    /** @var array<string, mixed> */
    private array $memo = [];

    public function __construct(public readonly Esquema $esquema)
    {
        $this->executor = new ExecutorSql($esquema);
    }

    public function pdo(): PDO
    {
        return $this->esquema->pdo();
    }

    /** @param list<scalar|null> $params */
    public function executar(string $sql, array $params = []): int
    {
        $stmt = $this->pdo()->prepare($sql);
        $stmt->execute($params);

        return $stmt->rowCount();
    }

    /**
     * @param  list<scalar|null>  $params
     * @return list<list<string|null>>
     */
    public function consulta(string $sql, array $params = []): array
    {
        $stmt = $this->pdo()->prepare($sql);
        $stmt->execute($params);
        /** @var list<list<string|null>> $linhas */
        $linhas = $stmt->fetchAll(PDO::FETCH_NUM);

        return $linhas;
    }

    /** @param list<scalar|null> $params */
    public function valor(string $sql, array $params = []): ?string
    {
        $v = $this->consulta($sql, $params)[0][0] ?? null;

        return $v === null ? null : (string) $v;
    }

    /**
     * Roda o comando (dentro de `isolado`) e devolve o SQLSTATE do erro, ou null se foi aceito.
     *
     * @param  list<scalar|null>  $params
     */
    public function sqlstate(string $sql, array $params = []): ?string
    {
        $pdo = $this->pdo();
        $pdo->exec('SAVEPOINT hello_t');
        try {
            $this->executar($sql, $params);
            $pdo->exec('RELEASE SAVEPOINT hello_t');

            return null;
        } catch (PDOException $e) {
            $pdo->exec('ROLLBACK TO SAVEPOINT hello_t');

            return (string) ($e->errorInfo[0] ?? $e->getCode());
        }
    }

    /** Roda dentro de uma transação que sempre é desfeita: nada do teste fica no banco. */
    public function isolado(callable $f): mixed
    {
        $pdo = $this->pdo();
        $pdo->exec('BEGIN');
        try {
            return $f($this);
        } finally {
            try {
                $pdo->exec('ROLLBACK');
            } catch (Throwable) {
                $this->esquema->descartarConexao();
            }
        }
    }

    public function plano(string $sql, bool $analisar = false): PlanoDeConsulta
    {
        $opcoes = $analisar ? 'ANALYZE, BUFFERS, FORMAT JSON' : 'FORMAT JSON';

        return PlanoDeConsulta::deJson((string) $this->valor("EXPLAIN ({$opcoes}) {$sql}"));
    }

    /** @return list<string> as linhas do EXPLAIN em texto, como o jogador vê */
    public function planoEmTexto(string $sql): array
    {
        return array_map(fn (array $l) => (string) $l[0], $this->consulta("EXPLAIN {$sql}"));
    }

    /** Guarda o resultado de algo caro para o teste e o exemplo usarem o mesmo. */
    public function memo(string $chave, callable $f): mixed
    {
        return $this->memo[$chave] ??= $f();
    }

    public function temChaveEstrangeira(string $tabela, string $coluna, string $referencia): bool
    {
        return $this->valor(
            'SELECT 1 FROM pg_constraint c
             JOIN pg_class t ON t.oid = c.conrelid JOIN pg_namespace n ON n.oid = t.relnamespace
             JOIN pg_class r ON r.oid = c.confrelid
             JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = ANY (c.conkey)
             WHERE c.contype = \'f\' AND n.nspname = ? AND t.relname = ? AND a.attname = ? AND r.relname = ? LIMIT 1',
            [$this->esquema->nome, $tabela, $coluna, $referencia],
        ) !== null;
    }

    /** Existe índice da tabela cuja primeira coluna é a dada? */
    public function temIndiceComecandoEm(string $tabela, string $coluna): bool
    {
        return $this->valor(
            'SELECT 1 FROM pg_index i JOIN pg_class t ON t.oid = i.indrelid JOIN pg_namespace n ON n.oid = t.relnamespace
             JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = i.indkey[0]
             WHERE n.nspname = ? AND t.relname = ? AND a.attname = ? AND i.indisvalid LIMIT 1',
            [$this->esquema->nome, $tabela, $coluna],
        ) !== null;
    }

    /** @return array{predicado: ?string, tamanho: int}|null */
    public function indice(string $nome): ?array
    {
        $l = $this->consulta(
            'SELECT pg_get_expr(i.indpred, i.indrelid), pg_relation_size(c.oid)
             FROM pg_index i JOIN pg_class c ON c.oid = i.indexrelid JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = ? AND c.relname = ?',
            [$this->esquema->nome, $nome],
        )[0] ?? null;

        return $l === null ? null : ['predicado' => $l[0], 'tamanho' => (int) $l[1]];
    }

    /** Índices da tabela além da chave primária. */
    public function indicesExtras(string $tabela): int
    {
        return (int) $this->valor(
            'SELECT count(*) FROM pg_index i JOIN pg_class t ON t.oid = i.indrelid JOIN pg_namespace n ON n.oid = t.relnamespace
             WHERE n.nspname = ? AND t.relname = ? AND NOT i.indisprimary',
            [$this->esquema->nome, $tabela],
        );
    }

    /** Número com 2 casas, para comparar dinheiro como número. */
    public static function n2(?string $v): string
    {
        return number_format((float) $v, 2, '.', '');
    }
}
