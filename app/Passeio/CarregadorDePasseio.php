<?php

namespace App\Passeio;

use JsonException;
use Throwable;

/**
 * Lê docs/passeio/<id>.json, confere o contrato (docs/passeio.md) e devolve um objeto tipado.
 *
 * Arquivo ausente, grande demais, ilegível ou fora do contrato vira `null` (a rota responde 404 sem dizer
 * por quê); o motivo só vai para o log. O id vem de fora, então é conferido contra a forma fixa antes de virar caminho.
 */
class CarregadorDePasseio
{
    public const ID = '/^[a-z]{1,5}-\d{1,2}$/';

    public const MAX_BYTES = 65_536;

    public const MAX_TITULO = 60;

    public const MAX_FRASE = 140;

    public const MAX_EXPLICA = 280;

    public const MIN_BLOCOS = 3;

    public const MAX_BLOCOS = 8;

    public const MAX_GLOSSARIO = 6;

    public const MAX_CODIGO = 16_000;

    public const MAX_SAIDA = 4_000;

    /** Palavras que o contrato proíbe no texto que explica (o código e a saída ficam de fora). */
    private const PROIBIDAS = ['basta', 'simplesmente', 'óbvio', 'obvio', 'óbvia', 'obvia'];

    /** @var array<string, ConteudoDoPasseio|false> */
    private array $cache = [];

    public function __construct(private readonly string $pasta) {}

    public static function daConfig(): self
    {
        return new self((string) config('hello.passeio.pasta'));
    }

    public function tarefa(string $id): ?ConteudoDoPasseio
    {
        if (preg_match(self::ID, $id) !== 1) {
            return null;
        }

        $c = $this->cache[$id] ??= $this->montar($id) ?? false;

        return $c === false ? null : $c;
    }

    /**
     * Os ids que têm arquivo na pasta (só para teste e diagnóstico).
     *
     * @return list<string>
     */
    public function ids(): array
    {
        $ids = [];
        foreach (glob($this->pasta.'/*.json') ?: [] as $caminho) {
            $ids[] = basename($caminho, '.json');
        }
        sort($ids);

        return $ids;
    }

    /**
     * Os problemas de um documento já lido (lista vazia = dentro do contrato).
     *
     * @param  array<mixed>  $d
     * @return list<string>
     */
    public static function validar(array $d, ?string $idEsperado = null): array
    {
        $erros = [];

        $id = $d['id'] ?? null;
        if (! is_string($id) || preg_match(self::ID, $id) !== 1) {
            $erros[] = 'id ausente ou fora da forma "asm-1".';
        } elseif ($idEsperado !== null && $id !== $idEsperado) {
            $erros[] = "id \"{$id}\" não bate com o nome do arquivo \"{$idEsperado}\".";
        }

        $titulo = self::texto($d, 'titulo', self::MAX_TITULO, $erros);
        $frase = self::texto($d, 'em_uma_frase', self::MAX_FRASE, $erros);
        $codigo = $d['codigo'] ?? null;
        if (! is_string($codigo) || trim($codigo) === '') {
            $erros[] = 'codigo ausente ou vazio.';
            $codigo = '';
        } elseif (mb_strlen($codigo) > self::MAX_CODIGO) {
            $erros[] = 'codigo passa de '.self::MAX_CODIGO.' caracteres.';
        }

        $textos = array_filter([$titulo, $frase]);

        $linhas = $codigo === '' ? [] : explode("\n", str_replace(["\r\n", "\r"], "\n", $codigo));
        $blocos = $d['blocos'] ?? null;
        if (! is_array($blocos) || ! array_is_list($blocos)) {
            $erros[] = 'blocos ausente ou não é uma lista.';
        } else {
            if (count($blocos) < self::MIN_BLOCOS || count($blocos) > self::MAX_BLOCOS) {
                $erros[] = 'blocos deve ter de '.self::MIN_BLOCOS.' a '.self::MAX_BLOCOS.' itens (tem '.count($blocos).').';
            }
            $cobertas = [];
            $anterior = 0;
            foreach ($blocos as $i => $b) {
                $n = $i + 1;
                if (! is_array($b)) {
                    $erros[] = "bloco {$n} não é um objeto.";

                    continue;
                }
                $textos[] = self::texto($b, 'titulo', self::MAX_TITULO, $erros, "bloco {$n}.");
                $explica = self::texto($b, 'explica', self::MAX_EXPLICA, $erros, "bloco {$n}.");
                $textos[] = $explica;
                if ($explica !== '' && ($frases = self::frases($explica)) > 3) {
                    $erros[] = "bloco {$n}.explica tem {$frases} frases (o máximo é 3).";
                }

                $l = $b['linhas'] ?? null;
                if (! is_array($l) || ! array_is_list($l) || count($l) !== 2 || ! is_int($l[0]) || ! is_int($l[1])) {
                    $erros[] = "bloco {$n}.linhas deve ser [inicio, fim] com inteiros.";

                    continue;
                }
                [$ini, $fim] = $l;
                if ($ini < 1 || $fim < $ini || $fim > count($linhas)) {
                    $erros[] = "bloco {$n}.linhas [{$ini}, {$fim}] fora do código (1 a ".count($linhas).').';

                    continue;
                }
                if ($ini <= $anterior) {
                    $erros[] = "bloco {$n} começa na linha {$ini}, que já é do bloco anterior ou vem fora de ordem.";

                    continue;
                }
                $anterior = $fim;
                for ($k = $ini; $k <= $fim; $k++) {
                    $cobertas[$k] = true;
                }
            }
            foreach ($linhas as $k => $texto) {
                if (trim($texto) !== '' && ! isset($cobertas[$k + 1])) {
                    $erros[] = 'a linha '.($k + 1).' do codigo não está em nenhum bloco.';
                }
            }
        }

        $exec = $d['executar'] ?? null;
        if (! is_array($exec)) {
            $erros[] = 'executar ausente.';
        } else {
            $saida = $exec['saida'] ?? null;
            if (! is_string($saida) || trim($saida) === '') {
                $erros[] = 'executar.saida ausente ou vazia.';
            } elseif (mb_strlen($saida) > self::MAX_SAIDA) {
                $erros[] = 'executar.saida passa de '.self::MAX_SAIDA.' caracteres.';
            }
            $textos[] = self::texto($exec, 'o_que_mudou', self::MAX_FRASE * 2, $erros, 'executar.');
        }

        $gl = $d['glossario'] ?? [];
        if (! is_array($gl) || ! array_is_list($gl)) {
            $erros[] = 'glossario não é uma lista.';
        } else {
            if (count($gl) > self::MAX_GLOSSARIO) {
                $erros[] = 'glossario passa de '.self::MAX_GLOSSARIO.' itens.';
            }
            foreach ($gl as $i => $g) {
                $n = $i + 1;
                if (! is_array($g)) {
                    $erros[] = "glossario {$n} não é um objeto.";

                    continue;
                }
                $textos[] = self::texto($g, 'termo', self::MAX_TITULO, $erros, "glossario {$n}.");
                $textos[] = self::texto($g, 'definicao', self::MAX_EXPLICA, $erros, "glossario {$n}.");
            }
        }

        foreach ($textos as $t) {
            if (str_contains($t, '—')) {
                $erros[] = 'texto com travessão: "'.mb_substr($t, 0, 40).'…".';
            }
            if (preg_match('/\p{Extended_Pictographic}/u', $t) === 1) {
                $erros[] = 'texto com emoji: "'.mb_substr($t, 0, 40).'…".';
            }
            if (preg_match('/\b('.implode('|', self::PROIBIDAS).')\b/iu', $t) === 1) {
                $erros[] = 'texto com palavra proibida (basta, simplesmente, óbvio): "'.mb_substr($t, 0, 40).'…".';
            }
        }

        return array_values(array_unique($erros));
    }

    /**
     * @param  array<mixed>  $d
     * @param  list<string>  $erros
     */
    private static function texto(array $d, string $campo, int $max, array &$erros, string $prefixo = ''): string
    {
        $v = $d[$campo] ?? null;
        if (! is_string($v) || trim($v) === '') {
            $erros[] = "{$prefixo}{$campo} ausente ou vazio.";

            return '';
        }
        if (mb_strlen($v) > $max) {
            $erros[] = "{$prefixo}{$campo} passa de {$max} caracteres.";
        }

        return $v;
    }

    /** Frases de um texto: um ponto final, de interrogação ou de exclamação seguido de espaço e de maiúscula abre outra. */
    private static function frases(string $texto): int
    {
        return count(preg_split('/(?<=[.!?])\s+(?=[\p{Lu}"“(])/u', trim($texto)) ?: ['']);
    }

    private function montar(string $id): ?ConteudoDoPasseio
    {
        $caminho = "{$this->pasta}/{$id}.json";
        if (! is_file($caminho) || ! is_readable($caminho)) {
            return null;
        }
        $tamanho = filesize($caminho);
        if ($tamanho === false || $tamanho > self::MAX_BYTES) {
            logger()->warning("Passeio {$id}: arquivo grande demais.");

            return null;
        }

        try {
            $d = json_decode((string) file_get_contents($caminho), true, 16, JSON_THROW_ON_ERROR);
        } catch (JsonException $e) {
            logger()->warning("Passeio {$id}: JSON quebrado ({$e->getMessage()}).");

            return null;
        }
        if (! is_array($d)) {
            return null;
        }

        $erros = self::validar($d, $id);
        if ($erros !== []) {
            logger()->warning("Passeio {$id} fora do contrato: ".implode(' | ', $erros));

            return null;
        }

        try {
            return $this->tipar($d);
        } catch (Throwable $e) {
            report($e);

            return null;
        }
    }

    /**
     * Já validado: monta o objeto campo a campo, descartando qualquer chave fora do contrato.
     *
     * @param  array<mixed>  $d
     */
    private function tipar(array $d): ConteudoDoPasseio
    {
        $blocos = [];
        foreach ($d['blocos'] as $b) {
            $blocos[] = ['linhas' => [(int) $b['linhas'][0], (int) $b['linhas'][1]], 'titulo' => (string) $b['titulo'], 'explica' => (string) $b['explica']];
        }
        $glossario = [];
        foreach ((array) ($d['glossario'] ?? []) as $g) {
            $glossario[] = ['termo' => (string) $g['termo'], 'definicao' => (string) $g['definicao']];
        }

        return new ConteudoDoPasseio(
            id: (string) $d['id'],
            titulo: (string) $d['titulo'],
            emUmaFrase: (string) $d['em_uma_frase'],
            codigo: str_replace(["\r\n", "\r"], "\n", (string) $d['codigo']),
            blocos: $blocos,
            saida: (string) $d['executar']['saida'],
            oQueMudou: (string) $d['executar']['o_que_mudou'],
            glossario: $glossario,
        );
    }
}
