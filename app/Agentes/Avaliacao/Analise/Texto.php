<?php

namespace App\Agentes\Avaliacao\Analise;

/** Pequenas funções de texto para ler o que o jogador escreveu: tudo por regras fixas, sem modelo. */
final class Texto
{
    /** Minúsculas e sem acento, para comparar "só leitura" com "so leitura" e "crítica" com "critica". */
    public static function simples(string $texto): string
    {
        return strtr(mb_strtolower($texto, 'UTF-8'), [
            'á' => 'a', 'à' => 'a', 'â' => 'a', 'ã' => 'a', 'ä' => 'a', 'é' => 'e', 'è' => 'e', 'ê' => 'e', 'ë' => 'e',
            'í' => 'i', 'ì' => 'i', 'î' => 'i', 'ï' => 'i', 'ó' => 'o', 'ò' => 'o', 'ô' => 'o', 'õ' => 'o', 'ö' => 'o',
            'ú' => 'u', 'ù' => 'u', 'û' => 'u', 'ü' => 'u', 'ç' => 'c', 'ñ' => 'n',
        ]);
    }

    /** O texto do jogador chega pela rede: UTF-8 válido, fim de linha único e sem caracteres de controle. */
    public static function limpar(string $texto): string
    {
        $texto = mb_scrub($texto, 'UTF-8');
        $texto = str_replace(["\r\n", "\r"], "\n", $texto);

        return (string) preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', '', $texto);
    }

    /** @return list<string> */
    public static function linhas(string $texto): array
    {
        return explode("\n", $texto);
    }

    public static function palavras(string $texto): int
    {
        return count(preg_split('/\s+/u', trim($texto), -1, PREG_SPLIT_NO_EMPTY) ?: []);
    }

    /** "1.300 tokens" -> 1300 (ponto é separador de milhar). */
    public static function numero(string $texto): ?int
    {
        if (preg_match('/\d[\d.]*/', $texto, $m) !== 1) {
            return null;
        }

        return (int) str_replace('.', '', $m[0]);
    }

    /**
     * Divide o documento em seções "# titulo" / "## titulo". A chave é o título simples (sem acento, sem o que
     * vem depois de " · "). O que vem antes do primeiro título fica na chave "".
     *
     * @return array<string, string>
     */
    public static function secoes(string $texto): array
    {
        $secoes = ['' => ''];
        $atual = '';
        foreach (self::linhas($texto) as $linha) {
            if (preg_match('/^\s{0,3}#{1,3}\s+(.+?)\s*$/u', $linha, $m) === 1) {
                $titulo = trim(explode('·', self::simples($m[1]))[0]);
                $atual = $titulo;
                $secoes[$atual] = ($secoes[$atual] ?? '');

                continue;
            }
            $secoes[$atual] = ($secoes[$atual] ?? '').$linha."\n";
        }

        return $secoes;
    }
}
