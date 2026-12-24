<?php

/*
 * Processo auxiliar do banco descartável. Roda fora do Laravel (sem autoload, só PDO) e fala com
 * quem o abriu por linhas em stdin/stdout. A configuração chega pelo stdin, e nunca por argumento,
 * para a senha não aparecer na lista de processos.
 *
 *   vigia    segunda conexão: cancela (pg_cancel_backend) e, se preciso, encerra
 *            (pg_terminate_backend) o que passar do tempo, do tempo total ou do tamanho;
 *   compras  uma conexão do jogador que executa várias compras (ou pagamentos) em transações;
 *   leitor   uma conexão que lê um valor a cada 10 ms e guarda o menor.
 */

if (PHP_SAPI !== 'cli' || ! isset($argv[1])) {
    exit(2);
}

$modo = $argv[1];
$linha = fgets(STDIN);
/** @var array<string, mixed>|null $cfg */
$cfg = $linha === false ? null : json_decode($linha, true);
if (! is_array($cfg)) {
    exit(2);
}

/** @param array<string, mixed> $c */
function conectar(array $c): PDO
{
    $dsn = "pgsql:host={$c['host']};port={$c['port']};dbname={$c['dbname']};sslmode={$c['sslmode']};connect_timeout=5";

    return new PDO($dsn, $c['usuario'], $c['senha'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_EMULATE_PREPARES => false,
        PDO::ATTR_STRINGIFY_FETCHES => true,
    ]);
}

/** @param array<string, mixed> $dado */
function dizer(array $dado): void
{
    fwrite(STDOUT, json_encode($dado, JSON_UNESCAPED_UNICODE)."\n");
    fflush(STDOUT);
}

/**
 * Primeira coluna da primeira linha de uma consulta, cortada em 1000 caracteres pelo servidor (left() sobre o texto,
 * o mesmo método do ExecutorSql): o texto inteiro não chega a este processo. Devolve [valor] ou false sem linha.
 *
 * @return array{0: ?string}|false
 */
function primeiraLinhaCortada(PDO $pdo, string $consulta): array|false
{
    try {
        $colunas = $pdo->query("SELECT * FROM (\n{$consulta}\n) AS hello_q LIMIT 0")->columnCount();
    } catch (PDOException $e) {
        if (! in_array($e->getCode(), ['0A000', '42601'], true)) {
            throw $e;
        }
        // WITH que altera dados não cabe em subconsulta: roda como veio (o valor é cortado logo depois).
        $linha = $pdo->query($consulta)->fetch(PDO::FETCH_NUM);

        return $linha === false ? false : [$linha[0] === null ? null : mb_substr((string) $linha[0], 0, 1000, 'UTF-8')];
    }
    if ($colunas < 1) {
        return false;
    }
    $nomes = implode(', ', array_map(fn (int $i): string => "c{$i}", range(1, $colunas)));
    $linha = $pdo->query("SELECT left(c1::text, 1001) FROM (\n{$consulta}\n) AS hello_q ({$nomes})")->fetch(PDO::FETCH_NUM);
    if ($linha === false) {
        return false;
    }
    $valor = $linha[0];

    return [$valor === null ? null : (mb_strlen($valor, 'UTF-8') > 1000 ? mb_substr($valor, 0, 1000, 'UTF-8').'…' : $valor)];
}

/** Lê uma linha sem travar. null = nada ainda; false = o pai fechou o stdin. */
function linhaSemTravar(): string|false|null
{
    $l = fgets(STDIN);
    if ($l !== false) {
        return trim($l);
    }

    return feof(STDIN) ? false : null;
}

try {
    $pdo = conectar($cfg);
} catch (Throwable $e) {
    dizer(['erro' => 'conexao']);
    exit(1);
}

if ($modo === 'vigia') {
    stream_set_blocking(STDIN, false);
    $inicio = hrtime(true);
    $ms = fn (): float => (hrtime(true) - $inicio) / 1_000_000;
    $cancelados = [];
    $ultimoTamanho = 0.0;
    $quemSou = $pdo->prepare(
        "SELECT pid, state, EXTRACT(EPOCH FROM (clock_timestamp() - query_start)) * 1000 AS consulta_ms,
                EXTRACT(EPOCH FROM (clock_timestamp() - state_change)) * 1000 AS estado_ms, query_start::text AS qs
         FROM pg_stat_activity
         WHERE usename = ? AND datname = current_database() AND backend_type = 'client backend' AND pid <> pg_backend_pid()"
    );
    $matar = $pdo->prepare('SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE pid = ? AND usename = ?');
    $cancelar = $pdo->prepare('SELECT pg_cancel_backend(pid) FROM pg_stat_activity WHERE pid = ? AND usename = ?');
    $tamanho = $pdo->prepare(
        "SELECT COALESCE(SUM(pg_total_relation_size(c.oid)), 0) FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
         WHERE n.nspname = ? AND c.relkind IN ('r', 'm')"
    );

    dizer(['pronto' => true]);

    while (true) {
        if (linhaSemTravar() === false) {
            exit(0);
        }
        $quemSou->execute([$cfg['papel']]);
        $sessoes = $quemSou->fetchAll(PDO::FETCH_ASSOC);

        $estourou = $ms() > $cfg['total_ms'];
        if (! $estourou && $ms() - $ultimoTamanho > 250) {
            $ultimoTamanho = $ms();
            $tamanho->execute([$cfg['esquema']]);
            if ((float) $tamanho->fetchColumn() > $cfg['tamanho_max']) {
                dizer(['evento' => 'tamanho']);
                $estourou = true;
            }
        } elseif ($estourou) {
            dizer(['evento' => 'total']);
        }

        foreach ($sessoes as $s) {
            $pid = (int) $s['pid'];
            $passou = $estourou
                || ($s['state'] === 'active' && (float) $s['consulta_ms'] > $cfg['tempo_ms'])
                || ($s['state'] === 'idle in transaction' && (float) $s['estado_ms'] > $cfg['ocioso_ms']);
            if (! $passou) {
                continue;
            }
            $chave = $pid.'@'.$s['qs'];
            // Primeiro pede para cancelar o comando; se ele insistir (ou for o fim do prazo), encerra a sessão.
            if ($estourou || isset($cancelados[$chave]) || $s['state'] !== 'active') {
                $matar->execute([$pid, $cfg['papel']]);
                dizer(['evento' => 'encerrou', 'pid' => $pid]);
            } else {
                $cancelar->execute([$pid, $cfg['papel']]);
                $cancelados[$chave] = $ms();
                dizer(['evento' => 'cancelou', 'pid' => $pid]);
            }
        }
        usleep(50_000);
    }
}

if ($modo === 'leitor') {
    dizer(['pronto' => true]);
    stream_set_blocking(STDIN, true);
    $ir = fgets(STDIN);
    stream_set_blocking(STDIN, false);
    $stmt = $pdo->prepare($cfg['consulta']);
    $minimo = null;
    $leituras = 0;
    while (linhaSemTravar() === null) {
        $stmt->execute();
        $v = $stmt->fetchColumn();
        $stmt->closeCursor();
        if ($v !== false && $v !== null) {
            $minimo = $minimo === null ? (float) $v : min($minimo, (float) $v);
            $leituras++;
        }
        usleep(10_000);
    }
    dizer(['minimo' => $minimo, 'leituras' => $leituras]);
    exit(0);
}

if ($modo === 'compras') {
    dizer(['pronto' => true]);
    fgets(STDIN); // espera o sinal de largada: todas as conexões começam juntas
    $resultados = [];
    foreach ($cfg['compras'] as $compra) {
        $estado = 'confirmada';
        $comecou = microtime(true);
        $sqlstate = null;
        $lido = null;
        try {
            $pdo->exec('BEGIN'.($compra['opcoes'] !== '' ? ' '.$compra['opcoes'] : ''));
            $pdo->exec("SET LOCAL statement_timeout = '{$cfg['tempo_ms']}ms'");
            $pdo->exec("SET LOCAL lock_timeout = '{$cfg['lock_ms']}ms'");
            foreach ($compra['comandos'] as $k => $comando) {
                $palavra = strtoupper(preg_match('/^\s*\(*\s*([A-Za-z]+)/', $comando, $m) === 1 ? $m[1] : '');
                if (in_array($palavra, ['SELECT', 'WITH', 'VALUES', 'TABLE'], true)) {
                    $linhaLida = primeiraLinhaCortada($pdo, $comando);
                    usleep($cfg['espera_ms'] * 1000);
                    if ($linhaLida === false) {
                        $estado = 'recusada';
                        break;
                    }
                    // Só entra no resultado se for número (o estoque lido): texto arbitrário da massa não sai daqui.
                    $lido ??= is_numeric($linhaLida[0]) ? $linhaLida[0] : null;
                    if ($cfg['guarda'] === 'todas' && is_numeric($linhaLida[0]) && (float) $linhaLida[0] < $compra['qtd']) {
                        $estado = 'recusada';
                        break;
                    }
                } else {
                    $stmt = $pdo->query($comando); // query(): o servidor recusa mais de um comando por texto
                    $afetadas = $stmt === false ? 0 : $stmt->rowCount();
                    $guarda = $cfg['guarda'] === 'todas' ? $palavra === 'UPDATE' : $k === 0;
                    if ($guarda && $afetadas === 0) {
                        $estado = 'recusada';
                        break;
                    }
                }
            }
            $pdo->exec($estado === 'confirmada' ? 'COMMIT' : 'ROLLBACK');
        } catch (PDOException $e) {
            $estado = 'recusada';
            $sqlstate = (string) $e->getCode();
            try {
                $pdo->exec('ROLLBACK');
            } catch (Throwable $f) {
                // conexão perdida: o pai vê pelos resultados que faltam
            }
        }
        $resultados[] = ['rotulo' => $compra['rotulo'], 'estado' => $estado, 'sqlstate' => $sqlstate, 'lido' => $lido, 'inicio' => $comecou];
    }
    dizer(['resultados' => $resultados]);
    exit(0);
}

exit(2);
