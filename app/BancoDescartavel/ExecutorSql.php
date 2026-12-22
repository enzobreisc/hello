<?php

namespace App\BancoDescartavel;

use PDO;
use PDOException;
use Throwable;

/**
 * Roda o SQL do jogador na conexão do role da tentativa (nunca na do jogo). O script vira uma
 * transação só: se um comando falha, nada fica gravado. Dentro dela, SET LOCAL de
 * statement_timeout, lock_timeout e idle_in_transaction_session_timeout (o vigia é quem garante),
 * limite de tamanho do SQL e de comandos, e as linhas devolvidas são lidas por cursor, no máximo
 * `linhas_maximas` por comando.
 */
final class ExecutorSql
{
    public function __construct(private readonly Esquema $esquema) {}

    /**
     * @param  array<string, int>  $parametros  valores de `:nome` (do corretor, nunca do jogador)
     */
    public function executar(string $sql, bool $soLeitura = false, array $parametros = [], string $opcoes = ''): ResultadoDoScript
    {
        $limites = $this->esquema->limites();
        $inicio = hrtime(true);
        $duracao = fn (): int => (int) ((hrtime(true) - $inicio) / 1_000_000);

        try {
            if (strlen($sql) > $limites->tamanhoMaximo) {
                throw new ErroDoBanco('O SQL passou do tamanho máximo de '.number_format($limites->tamanhoMaximo, 0, ',', '.').' caracteres.');
            }
            [$comandos, $opcoesDoBegin] = DivisorDeComandos::semControleDeTransacao(DivisorDeComandos::dividir($sql, $parametros));
            if (count($comandos) > $limites->comandosMaximos) {
                throw new ErroDoBanco("O SQL tem comandos demais (o máximo é {$limites->comandosMaximos}).");
            }
        } catch (ErroDoBanco $e) {
            return new ResultadoDoScript([], $duracao(), $e->getMessage(), $e->sqlstate);
        }

        $pdo = $this->esquema->pdo();
        $resultados = [];
        try {
            $pdo->exec('BEGIN '.($soLeitura ? 'READ ONLY' : trim($opcoes !== '' ? $opcoes : $opcoesDoBegin)));
            $pdo->exec("SET LOCAL statement_timeout = '{$limites->tempoMs}ms'");
            $pdo->exec("SET LOCAL lock_timeout = '{$limites->lockMs}ms'");
            $pdo->exec("SET LOCAL idle_in_transaction_session_timeout = '{$limites->ociosoMs}ms'");
            foreach ($comandos as $comando) {
                $resultados[] = $this->rodar($pdo, $comando, $limites->linhasMaximas);
            }
            $pdo->exec('COMMIT');
        } catch (PDOException $e) {
            $tempo = $this->esquema->vigia()?->acionou() ?? false;
            if (! $this->desfazer($pdo)) {
                $this->esquema->descartarConexao();
            }

            return new ResultadoDoScript(
                $resultados,
                $duracao(),
                $tempo ? 'O comando passou de '.($limites->tempoMs / 1000).' s e foi cancelado.' : $this->mensagem($e),
                $tempo ? '57014' : $this->sqlstate($e),
                $tempo,
            );
        }

        return new ResultadoDoScript($resultados, $duracao());
    }

    /** Uma consulta isolada, em transação de leitura, sem mexer no que já existe. */
    public function consultar(string $sql): ResultadoDeComando
    {
        $r = $this->executar($sql, soLeitura: true);
        if (! $r->ok()) {
            throw new ErroDoBanco($r->erro ?? 'A consulta falhou.', $r->sqlstate);
        }

        return $r->ultimaConsulta() ?? new ResultadoDeComando(DivisorDeComandos::primeiraPalavra($sql));
    }

    private function rodar(PDO $pdo, string $comando, int $maximo): ResultadoDeComando
    {
        $palavra = DivisorDeComandos::primeiraPalavra($comando);
        if (DivisorDeComandos::ehConsulta($comando)) {
            $pdo->exec('SAVEPOINT hello_cursor');
            try {
                // query(), e não exec(): com preparo no servidor o PostgreSQL recusa mais de um comando no mesmo texto,
                // então um erro do divisor nunca vira vários comandos (e não solta a transação).
                $pdo->query("DECLARE hello_c NO SCROLL CURSOR FOR {$comando}");
            } catch (PDOException $e) {
                if ($e->getCode() !== '0A000' && $e->getCode() !== '42601') {
                    throw $e;
                }
                // WITH que altera dados (ou algo que cursor não aceita): roda direto, ainda com o limite de linhas.
                $pdo->exec('ROLLBACK TO SAVEPOINT hello_cursor');

                return $this->lerTudo($pdo->query($comando), $palavra, $maximo);
            }
            $stmt = $pdo->query('FETCH FORWARD '.($maximo + 1).' FROM hello_c');
            $r = $this->lerTudo($stmt, $palavra, $maximo);
            $pdo->exec('CLOSE hello_c');
            $pdo->exec('RELEASE SAVEPOINT hello_cursor');

            return $r;
        }

        $stmt = $pdo->query($comando);
        if ($stmt !== false && $stmt->columnCount() > 0) {
            return $this->lerTudo($stmt, $palavra, $maximo);
        }

        return new ResultadoDeComando($palavra, afetadas: $stmt === false ? 0 : $stmt->rowCount());
    }

    private function lerTudo(mixed $stmt, string $palavra, int $maximo): ResultadoDeComando
    {
        /** @var \PDOStatement $stmt */
        $colunas = [];
        $tipos = [];
        for ($i = 0; $i < $stmt->columnCount(); $i++) {
            $meta = $stmt->getColumnMeta($i) ?: [];
            $colunas[] = (string) ($meta['name'] ?? '?');
            $tipos[] = (string) ($meta['native_type'] ?? '');
        }
        $linhas = [];
        $truncado = false;
        while (($l = $stmt->fetch(PDO::FETCH_NUM)) !== false) {
            if (count($linhas) >= $maximo) {
                $truncado = true;
                break;
            }
            $linhas[] = array_map(fn ($v, $k) => $this->texto($v, $tipos[$k] ?? ''), $l, array_keys($l));
        }
        $stmt->closeCursor();

        return new ResultadoDeComando($palavra, $colunas, $linhas, $truncado);
    }

    private function texto(mixed $v, string $tipo): ?string
    {
        if ($v === null) {
            return null;
        }
        if ($tipo === 'bool') {
            return $v === true || $v === '1' || $v === 't' ? 't' : 'f';
        }

        return mb_scrub((string) $v, 'UTF-8');
    }

    /** @return bool false se a conexão não responde mais (foi encerrada pelo vigia, por exemplo) */
    private function desfazer(PDO $pdo): bool
    {
        try {
            $pdo->exec('ROLLBACK');

            return true;
        } catch (Throwable) {
            return false;
        }
    }

    private function sqlstate(PDOException $e): ?string
    {
        $c = $e->errorInfo[0] ?? null;

        return is_string($c) && preg_match('/^[0-9A-Z]{5}$/', $c) === 1 ? $c : null;
    }

    /** Só a primeira linha da mensagem do servidor (sem DETAIL, que pode trazer valores), sem os nomes internos da tentativa. */
    private function mensagem(PDOException $e): string
    {
        $texto = (string) ($e->errorInfo[2] ?? $e->getMessage());
        $texto = trim(explode("\n", $texto)[0]);
        $texto = (string) preg_replace('/^(ERROR|FATAL|ERRO|FATAL):\s*/u', '', $texto);
        $texto = str_replace([$this->esquema->nome, $this->esquema->papel], ['esquema', 'usuário'], $texto);
        $texto = (string) preg_replace('/\b[tr]_\d{10}_[0-9a-f]{12}\b/', 'esquema', $texto);

        return mb_scrub($texto, 'UTF-8') ?: 'O comando falhou.';
    }
}
