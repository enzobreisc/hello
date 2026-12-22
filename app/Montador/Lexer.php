<?php

namespace App\Montador;

/**
 * Separa o fonte em linhas e tokens.
 *
 * Aceita o texto cru e também o código "emoldurado" do editor de época (EDLIN):
 * linhas como `A>EDLIN HELLO.ASM`, `*L`, `*E` e `A>_` são ignoradas, e o prefixo
 * `   12:*` é tirado da linha, mas o número 12 vira o número da linha nos erros.
 */
final class Lexer
{
    private const MAX_FONTE = 100_000;

    /** @return list<LinhaLexica> só as linhas que têm algum token */
    public static function analisar(string $fonte): array
    {
        if (strlen($fonte) > self::MAX_FONTE) {
            throw new ErroDeMontagem('O programa é grande demais.');
        }

        $linhas = [];
        foreach (preg_split('/\r\n|\n|\r/', $fonte) ?: [] as $i => $bruta) {
            $numero = $i + 1;
            $texto = $bruta;

            if (preg_match('/^\s*[A-Za-z]>/', $texto) === 1 || preg_match('/^\s*\*[A-Za-z]?\s*$/', $texto) === 1) {
                continue;
            }
            if (preg_match('/^\s*(\d+):\*?(.*)$/s', $texto, $m) === 1) {
                $numero = (int) $m[1];
                $texto = $m[2];
            }

            $tokens = self::tokens($texto, $numero);
            if ($tokens !== []) {
                $linhas[] = new LinhaLexica($numero, $texto, $tokens);
            }
        }

        return $linhas;
    }

    /** @return list<Token> */
    private static function tokens(string $s, int $linha): array
    {
        $tokens = [];
        $n = strlen($s);
        $i = 0;

        while ($i < $n) {
            $c = $s[$i];

            if ($c === ' ' || $c === "\t") {
                $i++;

                continue;
            }
            if ($c === ';') {
                break;
            }
            if ($c === "'" || $c === '"') {
                $conteudo = '';
                $j = $i + 1;
                $fechou = false;
                while ($j < $n) {
                    if ($s[$j] === $c) {
                        if ($j + 1 < $n && $s[$j + 1] === $c) {
                            $conteudo .= $c;
                            $j += 2;

                            continue;
                        }
                        $fechou = true;
                        break;
                    }
                    $conteudo .= $s[$j];
                    $j++;
                }
                if (! $fechou) {
                    throw new ErroDeMontagem('O texto entre aspas não foi fechado.', $linha);
                }
                $tokens[] = new Token('str', $conteudo, $i);
                $i = $j + 1;

                continue;
            }
            if (ctype_digit($c)) {
                $j = $i;
                while ($j < $n && ctype_alnum($s[$j])) {
                    $j++;
                }
                $tokens[] = new Token('num', self::numero(substr($s, $i, $j - $i), $linha), $i);
                $i = $j;

                continue;
            }
            if (ctype_alpha($c) || $c === '_' || $c === '@') {
                $j = $i;
                while ($j < $n && (ctype_alnum($s[$j]) || $s[$j] === '_' || $s[$j] === '@')) {
                    $j++;
                }
                $tokens[] = new Token('id', strtoupper(substr($s, $i, $j - $i)), $i);
                $i = $j;

                continue;
            }
            if (str_contains(',:[]()+-*/$?', $c)) {
                $tokens[] = new Token('op', $c, $i);
                $i++;

                continue;
            }

            throw new ErroDeMontagem("Caractere não reconhecido: '".(ord($c) < 128 ? $c : '?')."'.", $linha);
        }

        return $tokens;
    }

    private static function numero(string $bruto, int $linha): int
    {
        $s = strtoupper($bruto);
        $ultimo = substr($s, -1);
        $resto = substr($s, 0, -1);

        $valor = match (true) {
            $ultimo === 'H' && $resto !== '' && ctype_xdigit($resto) => hexdec($resto),
            $ultimo === 'B' && $resto !== '' && strspn($resto, '01') === strlen($resto) => bindec($resto),
            $ultimo === 'D' && $resto !== '' && ctype_digit($resto) => (int) $resto,
            ctype_digit($s) => (int) $s,
            default => null,
        };

        if ($valor === null || is_float($valor) || $valor > 0xFFFFFFFF) {
            throw new ErroDeMontagem("Número inválido: '{$bruto}'. Em hexadecimal, termine com H (por exemplo 0FFFFH).", $linha);
        }

        return $valor;
    }
}
