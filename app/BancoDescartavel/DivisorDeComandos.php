<?php

namespace App\BancoDescartavel;

/**
 * Divide um script SQL em comandos, sem enganar-se com ponto e vírgula dentro de texto:
 * aspas simples (inclusive E'...'), identificadores entre aspas duplas, $$ ... $$ (com ou sem
 * marca), comentários `--` e `/* *​/` aninhados. Comentários saem do resultado.
 *
 * Também troca `:nome` por inteiros (parâmetros do corretor, nunca texto do jogador) e separa o
 * código do jogador em blocos (`-- preparar`, `-- compra`...).
 */
final class DivisorDeComandos
{
    /**
     * @param  array<string, int>  $parametros  `:nome` => valor
     * @return list<string>
     */
    public static function dividir(string $sql, array $parametros = []): array
    {
        $n = strlen($sql);
        $i = 0;
        $atual = '';
        $comandos = [];

        while ($i < $n) {
            $c = $sql[$i];
            $d = $i + 1 < $n ? $sql[$i + 1] : '';

            if ($c === '-' && $d === '-') {
                $fim = strpos($sql, "\n", $i);
                $i = $fim === false ? $n : $fim;
                $atual .= ' ';
            } elseif ($c === '/' && $d === '*') {
                $i = self::fimDoComentario($sql, $i);
                $atual .= ' ';
            } elseif ($c === "'") {
                $anterior = $i > 0 ? $sql[$i - 1] : '';
                $antes = $i > 1 ? $sql[$i - 2] : '';
                $escape = ($anterior === 'e' || $anterior === 'E') && ! self::ehIdentificador($antes);
                $fim = self::fimDoTexto($sql, $i, "'", $escape);
                $atual .= substr($sql, $i, $fim - $i);
                $i = $fim;
            } elseif ($c === '"') {
                $fim = self::fimDoTexto($sql, $i, '"', false);
                $atual .= substr($sql, $i, $fim - $i);
                $i = $fim;
            } elseif ($c === '$' && ! self::ehIdentificador($i > 0 ? $sql[$i - 1] : '') && preg_match('/\G\$([A-Za-z_\x80-\xff][A-Za-z0-9_\x80-\xff]*)?\$/', $sql, $m, 0, $i) === 1) {
                $marca = $m[0];
                $fim = strpos($sql, $marca, $i + strlen($marca));
                $fim = $fim === false ? $n : $fim + strlen($marca);
                $atual .= substr($sql, $i, $fim - $i);
                $i = $fim;
            } elseif ($c === ':' && $d === ':') {
                $atual .= '::';
                $i += 2;
            } elseif ($c === ':' && $parametros !== [] && preg_match('/\G:([A-Za-z_][A-Za-z0-9_]*)/', $sql, $m, 0, $i) === 1 && array_key_exists($m[1], $parametros)) {
                $atual .= (string) (int) $parametros[$m[1]];
                $i += strlen($m[0]);
            } elseif ($c === ';') {
                self::fechar($comandos, $atual);
                $atual = '';
                $i++;
            } else {
                $atual .= $c;
                $i++;
            }
        }
        self::fechar($comandos, $atual);

        return $comandos;
    }

    /** Primeira palavra do comando, em maiúsculas ("" se não houver). */
    public static function primeiraPalavra(string $comando): string
    {
        return preg_match('/^\s*\(*\s*([A-Za-z]+)/', $comando, $m) === 1 ? strtoupper($m[1]) : '';
    }

    /** Comando que devolve linhas e pode ser lido por cursor. */
    public static function ehConsulta(string $comando): bool
    {
        return in_array(self::primeiraPalavra($comando), ['SELECT', 'WITH', 'VALUES', 'TABLE'], true);
    }

    /**
     * Tira BEGIN/START TRANSACTION/COMMIT/END (quem controla a transação é o corretor) e recusa o
     * resto do controle de transação. Devolve os comandos e as opções do BEGIN (nível de
     * isolamento, por exemplo).
     *
     * @param  list<string>  $comandos
     * @return array{0: list<string>, 1: string}
     */
    public static function semControleDeTransacao(array $comandos): array
    {
        $saida = [];
        $opcoes = '';
        foreach ($comandos as $comando) {
            $palavra = self::primeiraPalavra($comando);
            if ($palavra === 'BEGIN' || $palavra === 'START') {
                if (preg_match('/^\s*(?:BEGIN|START\s+TRANSACTION)(?:\s+(?:WORK|TRANSACTION))?\s*(.*)$/is', $comando, $m) !== 1) {
                    throw new ErroDoBanco('Comando de transação não reconhecido. O corretor abre e fecha a transação sozinho.');
                }
                $resto = strtoupper(trim($m[1]));
                if ($resto !== '' && preg_match('/^(ISOLATION LEVEL (READ COMMITTED|REPEATABLE READ|SERIALIZABLE|READ UNCOMMITTED)|READ (ONLY|WRITE)|(NOT )?DEFERRABLE|[ ,])+$/', $resto) !== 1) {
                    throw new ErroDoBanco('Só o nível de isolamento pode vir depois de BEGIN. O corretor abre e fecha a transação sozinho.');
                }
                $opcoes = $opcoes === '' ? $resto : $opcoes;
            } elseif ($palavra === 'COMMIT' || $palavra === 'END') {
                if (preg_match('/^\s*(COMMIT|END)(\s+(WORK|TRANSACTION))?\s*$/i', $comando) !== 1) {
                    throw new ErroDoBanco('Comando de transação não aceito. O corretor abre e fecha a transação sozinho.');
                }
            } elseif (in_array($palavra, ['ROLLBACK', 'ABORT', 'SAVEPOINT', 'RELEASE', 'PREPARE'], true)) {
                throw new ErroDoBanco('ROLLBACK, SAVEPOINT e afins não são aceitos aqui: o corretor controla a transação.');
            } else {
                $saida[] = $comando;
            }
        }

        return [$saida, $opcoes];
    }

    /**
     * Separa o código em blocos pelas linhas `-- preparar`, `-- compra(...)`, `-- relatorio:`,
     * `-- consulta quente:` e `-- pagar(...)`. Sem marcas, o código inteiro é o bloco "".
     *
     * @return array<string, string>
     */
    public static function blocos(string $codigo): array
    {
        $marca = '/^[ \t]*--[ \t]*(preparar|compra|relat[oó]rio|consulta quente|pagar)\b[^\n]*$/imu';
        if (preg_match_all($marca, $codigo, $m, PREG_OFFSET_CAPTURE) < 1) {
            return ['' => $codigo];
        }
        $blocos = [];
        $total = count($m[0]);
        for ($k = 0; $k < $total; $k++) {
            $nome = mb_strtolower($m[1][$k][0]);
            $nome = $nome === 'relatório' ? 'relatorio' : ($nome === 'consulta quente' ? 'consulta' : $nome);
            $inicio = $m[0][$k][1] + strlen($m[0][$k][0]);
            $fim = $k + 1 < $total ? $m[0][$k + 1][1] : strlen($codigo);
            $blocos[$nome] = ($blocos[$nome] ?? '')."\n".substr($codigo, $inicio, $fim - $inicio);
        }

        return $blocos;
    }

    /** @param list<string> $comandos */
    private static function fechar(array &$comandos, string $atual): void
    {
        $atual = trim($atual);
        if ($atual !== '') {
            $comandos[] = $atual;
        }
    }

    private static function ehIdentificador(string $c): bool
    {
        // O `$` também vale dentro de identificador no PostgreSQL (`x$$$`): não é abertura de texto entre cifrões.
        return $c !== '' && (ctype_alnum($c) || $c === '_' || $c === '$' || ord($c) >= 128);
    }

    /** Posição logo depois do fecho do texto que começa em $i (ou o fim do SQL, se não fechar). */
    private static function fimDoTexto(string $sql, int $i, string $aspa, bool $escape): int
    {
        $n = strlen($sql);
        $j = $i + 1;
        while ($j < $n) {
            if ($escape && $sql[$j] === '\\') {
                $j += 2;

                continue;
            }
            if ($sql[$j] === $aspa) {
                if ($j + 1 < $n && $sql[$j + 1] === $aspa) {
                    $j += 2;

                    continue;
                }

                return $j + 1;
            }
            $j++;
        }

        return $n;
    }

    private static function fimDoComentario(string $sql, int $i): int
    {
        $n = strlen($sql);
        $nivel = 0;
        $j = $i;
        while ($j < $n) {
            $dois = substr($sql, $j, 2);
            if ($dois === '/*') {
                $nivel++;
                $j += 2;
            } elseif ($dois === '*/') {
                $nivel--;
                $j += 2;
                if ($nivel === 0) {
                    return $j;
                }
            } else {
                $j++;
            }
        }

        return $n;
    }
}
