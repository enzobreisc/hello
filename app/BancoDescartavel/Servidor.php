<?php

namespace App\BancoDescartavel;

use PDO;
use PDOException;
use Throwable;

/**
 * Conexão de administração com o banco descartável (config `database.connections.descartavel`).
 * Esta conta só cria e apaga esquemas e roles de tentativa. Nunca roda SQL do jogador e nunca
 * é a conexão do jogo: o banco do jogo é outro servidor, com outra senha.
 */
final class Servidor
{
    private ?PDO $admin = null;

    private static bool $endurecido = false;

    /** @param array<string, mixed> $config */
    public function __construct(private readonly array $config) {}

    public static function daConfig(): self
    {
        /** @var array<string, mixed> $config */
        $config = config('database.connections.descartavel');

        return new self($config);
    }

    public function banco(): string
    {
        return (string) $this->config['database'];
    }

    /** @return array{host: string, port: string, dbname: string, sslmode: string} */
    public function destino(): array
    {
        return [
            'host' => (string) $this->config['host'],
            'port' => (string) $this->config['port'],
            'dbname' => $this->banco(),
            'sslmode' => (string) ($this->config['sslmode'] ?? 'prefer'),
        ];
    }

    /** @return array{usuario: string, senha: string} */
    public function credenciaisDeAdmin(): array
    {
        return ['usuario' => (string) $this->config['username'], 'senha' => (string) ($this->config['password'] ?? '')];
    }

    /** Nova conexão PDO para o usuário dado. Sempre com exceções e valores como texto. */
    public function conectar(string $usuario, string $senha): PDO
    {
        $d = $this->destino();
        $dsn = "pgsql:host={$d['host']};port={$d['port']};dbname={$d['dbname']};sslmode={$d['sslmode']};connect_timeout=5";

        return new PDO($dsn, $usuario, $senha, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_EMULATE_PREPARES => false,
            PDO::ATTR_STRINGIFY_FETCHES => true,
        ]);
    }

    public function admin(): PDO
    {
        if ($this->admin === null) {
            $c = $this->credenciaisDeAdmin();
            try {
                $pdo = $this->conectar($c['usuario'], $c['senha']);
            } catch (PDOException $e) {
                // Sem o administrador não há correção nenhuma: é indisponibilidade, não erro do jogador.
                throw new BancoDescartavelIndisponivel('O banco de correção não respondeu.', previous: $e);
            }
            // Quem cria o role passa a herdar os privilégios dele: é o que permite DROP OWNED e
            // cancelar as sessões dele. Só existe a partir do PostgreSQL 16.
            try {
                $pdo->exec("SET createrole_self_grant = 'inherit'");
            } catch (Throwable) {
                // PostgreSQL mais antigo: o criador já herda.
            }
            $this->admin = $pdo;
        }

        return $this->admin;
    }

    public function fecharAdmin(): void
    {
        $this->admin = null;
    }

    public function disponivel(): bool
    {
        try {
            $this->admin()->query('SELECT 1');

            return true;
        } catch (Throwable) {
            $this->admin = null;

            return false;
        }
    }

    /**
     * Fecha o que o PostgreSQL deixa aberto por padrão no banco inteiro (idempotente, uma vez por
     * processo): ninguém cria tabela temporária nem usa o esquema `public`. Não toca em pg_catalog:
     * só um superusuário poderia.
     */
    public function endurecer(): void
    {
        if (self::$endurecido) {
            return;
        }
        $banco = '"'.str_replace('"', '""', $this->banco()).'"';
        $admin = $this->admin();
        $admin->exec("REVOKE TEMPORARY ON DATABASE {$banco} FROM PUBLIC");
        $admin->exec('REVOKE ALL ON SCHEMA public FROM PUBLIC');
        self::$endurecido = true;
    }
}
