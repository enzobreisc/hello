<?php

namespace App\BancoDescartavel;

use PDO;
use Throwable;

/**
 * Um esquema e um role próprios de uma tentativa. O role pode entrar no banco, mas só enxerga o
 * próprio esquema: não é superusuário, não cria role nem banco, não tem acesso a nenhum outro
 * esquema, ao `public`, a extensões, a COPY PROGRAM nem a funções de arquivo (essas exigem
 * papéis que ele não tem). Os nomes são gerados aqui, nunca vêm do jogador.
 */
final class Esquema
{
    private const PADRAO = '/^[tr]_(\d{10})_[0-9a-f]{12}$/';

    private ?PDO $pdo = null;

    private ?Vigia $vigia = null;

    private bool $apagado = false;

    private function __construct(
        public readonly string $nome,
        public readonly string $papel,
        private readonly string $senha,
        private readonly Servidor $servidor,
        private readonly Limites $limites,
    ) {}

    /** Limpa o que passou de 10 minutos e cria o esquema e o role da nova tentativa. */
    public static function criar(Servidor $servidor, Limites $limites): self
    {
        $servidor->endurecer();
        self::limparAntigos($servidor, $limites);

        $sufixo = time().'_'.bin2hex(random_bytes(6));
        $e = new self("t_{$sufixo}", "r_{$sufixo}", bin2hex(random_bytes(16)), $servidor, $limites);
        $admin = $servidor->admin();
        $papel = self::q($e->papel);
        $nome = self::q($e->nome);
        $limiteDeConexoes = $limites->conexoes + 3;

        try {
            $admin->exec(
                "CREATE ROLE {$papel} LOGIN PASSWORD ".$admin->quote($e->senha).
                " NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS CONNECTION LIMIT {$limiteDeConexoes}"
            );
            // Padrões do role (o jogador pode mudar com SET: o limite de verdade é a segunda conexão).
            $admin->exec("ALTER ROLE {$papel} SET search_path = {$nome}");
            $admin->exec("ALTER ROLE {$papel} SET statement_timeout = '{$limites->tempoMs}ms'");
            $admin->exec("ALTER ROLE {$papel} SET lock_timeout = '{$limites->lockMs}ms'");
            $admin->exec("ALTER ROLE {$papel} SET idle_in_transaction_session_timeout = '{$limites->ociosoMs}ms'");
            $admin->exec("CREATE SCHEMA {$nome}");
            $admin->exec("GRANT USAGE, CREATE ON SCHEMA {$nome} TO {$papel}");
        } catch (Throwable $erro) {
            $e->apagar();

            throw $erro;
        }

        return $e;
    }

    /** Conexão do jogador: login como o role da tentativa. Nunca é o administrador. */
    public function pdo(): PDO
    {
        return $this->pdo ??= $this->servidor->conectar($this->papel, $this->senha);
    }

    /** A conexão foi cancelada (pelo vigia, por exemplo): a próxima chamada a pdo() abre outra. */
    public function descartarConexao(): void
    {
        $this->pdo = null;
    }

    /** @return array{host: string, port: string, dbname: string, sslmode: string, usuario: string, senha: string} */
    public function paraProcesso(): array
    {
        return [...$this->servidor->destino(), 'usuario' => $this->papel, 'senha' => $this->senha];
    }

    /** @return list<string> nomes que nunca podem chegar ao jogador: esquema, papel, banco, host e porta */
    public function nomesInternos(): array
    {
        $d = $this->servidor->destino();

        return array_values(array_filter([$this->nome, $this->papel, $d['dbname'], $d['host'], $d['port']], fn (string $n) => $n !== ''));
    }

    public function limites(): Limites
    {
        return $this->limites;
    }

    public function vigiar(?int $totalMs = null): Vigia
    {
        $this->vigia?->parar();

        return $this->vigia = Vigia::iniciar($this->servidor, $this, $totalMs ?? $this->limites->tempoTotalMs);
    }

    public function vigia(): ?Vigia
    {
        return $this->vigia;
    }

    /** Apaga tudo da tentativa, mesmo depois de erro. Nunca lança: o que sobrar a limpeza antiga recolhe. */
    public function apagar(): void
    {
        if ($this->apagado) {
            return;
        }
        $this->apagado = true;
        $this->pdo = null;
        $this->vigia?->parar();
        $this->vigia = null;

        try {
            self::remover($this->servidor, substr($this->nome, 2));
        } catch (Throwable $e) {
            report($e);
        }
    }

    /**
     * Apaga esquemas e roles de tentativas com mais de `idade_limpeza_s`. A idade vem do nome
     * (t_<epoch>_<hex>), porque o PostgreSQL não guarda a data de criação de um esquema.
     */
    public static function limparAntigos(Servidor $servidor, Limites $limites, ?int $agora = null): int
    {
        $corte = ($agora ?? time()) - $limites->idadeLimpezaS;
        $admin = $servidor->admin();
        $nomes = $admin->query(
            "SELECT nspname FROM pg_namespace WHERE nspname ~ '^t_[0-9]{10}_[0-9a-f]{12}\$'
             UNION SELECT rolname FROM pg_roles WHERE rolname ~ '^r_[0-9]{10}_[0-9a-f]{12}\$'"
        )->fetchAll(PDO::FETCH_COLUMN);

        $sufixos = [];
        foreach ($nomes as $nome) {
            if (preg_match(self::PADRAO, (string) $nome, $m) === 1 && (int) $m[1] <= $corte) {
                $sufixos[substr((string) $nome, 2)] = true;
            }
        }
        $removidos = 0;
        foreach (array_keys($sufixos) as $sufixo) {
            try {
                self::remover($servidor, (string) $sufixo);
                $removidos++;
            } catch (Throwable $e) {
                report($e);
            }
        }

        return $removidos;
    }

    private static function remover(Servidor $servidor, string $sufixo): void
    {
        if (preg_match('/^\d{10}_[0-9a-f]{12}$/', $sufixo) !== 1) {
            return;
        }
        $admin = $servidor->admin();
        $papel = self::q("r_{$sufixo}");
        $esquema = self::q("t_{$sufixo}");

        for ($tentativa = 0; $tentativa < 20; $tentativa++) {
            $vivos = $admin->prepare('SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE usename = ?');
            $vivos->execute(["r_{$sufixo}"]);
            $restantes = $admin->prepare('SELECT count(*) FROM pg_stat_activity WHERE usename = ?');
            $restantes->execute(["r_{$sufixo}"]);
            if ((int) $restantes->fetchColumn() === 0) {
                break;
            }
            usleep(50_000);
        }

        $admin->exec("DROP SCHEMA IF EXISTS {$esquema} CASCADE");
        $existe = $admin->prepare('SELECT 1 FROM pg_roles WHERE rolname = ?');
        $existe->execute(["r_{$sufixo}"]);
        if ($existe->fetchColumn() !== false) {
            // Restos fora do esquema (objetos grandes, por exemplo) pertencem ao role.
            $admin->exec("DROP OWNED BY {$papel}");
            $admin->exec("DROP ROLE {$papel}");
        }
    }

    /** Identificador entre aspas: usado só com nomes gerados aqui. */
    public static function q(string $nome): string
    {
        return '"'.str_replace('"', '""', $nome).'"';
    }
}
