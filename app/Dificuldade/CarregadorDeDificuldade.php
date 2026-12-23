<?php

namespace App\Dificuldade;

use JsonException;
use Throwable;

/**
 * Lê docs/dificuldade/<id>.json e docs/dificuldade/guias/<linguagem>.json.
 *
 * Tolerante: arquivo ausente, ilegível ou com JSON quebrado vira `null` (o jogo cai para o comportamento
 * normal naquela parte do conteúdo) e o problema é só registrado. O id e a linguagem vêm de fora, então são
 * conferidos contra uma lista/forma fixa antes de virarem caminho.
 */
class CarregadorDeDificuldade
{
    public const LINGUAGENS = ['asm', 'sql', 'md', 'c', 'php', 'js'];

    /** @var array<string, ConteudoDaTarefa|false> */
    private array $tarefas = [];

    /** @var array<string, array<string, mixed>|false> */
    private array $guias = [];

    public function __construct(private readonly string $pasta) {}

    public static function daConfig(): self
    {
        return new self((string) config('hello.dificuldade.pasta'));
    }

    /** A linguagem de uma tarefa, pela forma do id (`asm-1` → `asm`). */
    public static function linguagemDe(string $tarefa): ?string
    {
        $prefixo = explode('-', $tarefa)[0];

        return in_array($prefixo, self::LINGUAGENS, true) ? $prefixo : null;
    }

    public function tarefa(string $id): ?ConteudoDaTarefa
    {
        if (preg_match('/^[a-z]{1,5}-\d{1,2}$/', $id) !== 1) {
            return null;
        }

        $c = $this->tarefas[$id] ??= $this->montar($id) ?? false;

        return $c === false ? null : $c;
    }

    /**
     * O guia da linguagem pronto para o navegador (lista fixa de campos), ou null se não existe.
     *
     * @return array{linguagem: string, titulo: string, secoes: list<array{titulo: string, itens: list<array{codigo: string, explicacao: string}>}>, armadilhas: list<string>, glossario: list<array{termo: string, definicao: string}>}|null
     */
    public function guia(string $linguagem): ?array
    {
        if (! in_array($linguagem, self::LINGUAGENS, true)) {
            return null;
        }

        $g = $this->guias[$linguagem] ??= $this->montarGuia($linguagem) ?? false;

        return $g === false ? null : $g;
    }

    /** @return array<string, mixed>|null */
    private function ler(string $caminho): ?array
    {
        if (! is_file($caminho) || ! is_readable($caminho)) {
            return null;
        }

        try {
            $dados = json_decode((string) file_get_contents($caminho), true, 32, JSON_THROW_ON_ERROR);
        } catch (JsonException $e) {
            report($e);

            return null;
        }

        return is_array($dados) ? $dados : null;
    }

    private function montar(string $id): ?ConteudoDaTarefa
    {
        $d = $this->ler("{$this->pasta}/{$id}.json");
        if ($d === null) {
            return null;
        }

        try {
            $facil = is_array($d['facil'] ?? null) ? $d['facil'] : null;
            $dificil = is_array($d['dificil'] ?? null) ? $d['dificil'] : null;

            return new ConteudoDaTarefa(
                id: $id,
                temFacil: $facil !== null,
                visaoGeral: self::texto($facil['visao_geral'] ?? ''),
                preRequisitos: self::textos($facil['pre_requisitos'] ?? []),
                codigoInicialFacil: self::textos($facil['codigo_inicial'] ?? []),
                passos: self::passos($facil['passos'] ?? []),
                errosComuns: self::erros($facil['erros_comuns'] ?? []),
                glossario: self::glossario($facil['glossario'] ?? []),
                solucaoComentada: self::textos($facil['solucao_comentada'] ?? []),
                testesExplicados: self::mapa($facil['testes_explicados'] ?? []),
                temDificil: $dificil !== null,
                codigoInicialDificil: self::textos($dificil['codigo_inicial'] ?? []),
                desafioExtra: self::texto($dificil['desafio_extra'] ?? ''),
                restricoes: Restricoes::deArray(is_array($dificil['restricoes'] ?? null) ? $dificil['restricoes'] : []),
                pontosExtra: is_numeric($dificil['pontos_extra'] ?? null) ? max(0, (int) $dificil['pontos_extra']) : 0,
            );
        } catch (Throwable $e) {
            report($e);

            return null;
        }
    }

    /** @return array<string, mixed>|null */
    private function montarGuia(string $linguagem): ?array
    {
        $d = $this->ler("{$this->pasta}/guias/{$linguagem}.json");
        if ($d === null) {
            return null;
        }

        $secoes = [];
        foreach ((array) ($d['secoes'] ?? []) as $s) {
            if (! is_array($s)) {
                continue;
            }
            $itens = [];
            foreach ((array) ($s['itens'] ?? []) as $i) {
                if (is_array($i)) {
                    $itens[] = ['codigo' => self::texto($i['codigo'] ?? ''), 'explicacao' => self::texto($i['explicacao'] ?? '')];
                }
            }
            $secoes[] = ['titulo' => self::texto($s['titulo'] ?? ''), 'itens' => $itens];
        }

        return [
            'linguagem' => $linguagem,
            'titulo' => self::texto($d['titulo'] ?? ''),
            'secoes' => $secoes,
            'armadilhas' => self::textos($d['armadilhas'] ?? []),
            'glossario' => self::glossario($d['glossario'] ?? []),
        ];
    }

    private static function texto(mixed $v): string
    {
        return is_string($v) ? $v : '';
    }

    /** @return list<string> */
    private static function textos(mixed $v): array
    {
        return is_array($v) ? array_values(array_map(fn ($x) => self::texto($x), $v)) : [];
    }

    /** @return array<string, string> */
    private static function mapa(mixed $v): array
    {
        $saida = [];
        foreach (is_array($v) ? $v : [] as $k => $x) {
            if (is_string($k) && is_string($x)) {
                $saida[$k] = $x;
            }
        }

        return $saida;
    }

    /** @return list<array{etapa: int, titulo: string, explicacao: string, exemplo_minimo: string}> */
    private static function passos(mixed $v): array
    {
        $saida = [];
        foreach (is_array($v) ? $v : [] as $p) {
            if (is_array($p)) {
                $saida[] = [
                    'etapa' => is_numeric($p['etapa'] ?? null) ? max(1, (int) $p['etapa']) : 1,
                    'titulo' => self::texto($p['titulo'] ?? ''),
                    'explicacao' => self::texto($p['explicacao'] ?? ''),
                    'exemplo_minimo' => self::texto($p['exemplo_minimo'] ?? ''),
                ];
            }
        }

        return $saida;
    }

    /** @return list<array{padrao: string, sintoma: string, causa: string, como_corrigir: string}> */
    private static function erros(mixed $v): array
    {
        $saida = [];
        foreach (is_array($v) ? $v : [] as $e) {
            if (is_array($e) && self::texto($e['padrao'] ?? '') !== '') {
                $saida[] = [
                    'padrao' => self::texto($e['padrao']),
                    'sintoma' => self::texto($e['sintoma'] ?? ''),
                    'causa' => self::texto($e['causa'] ?? ''),
                    'como_corrigir' => self::texto($e['como_corrigir'] ?? ''),
                ];
            }
        }

        return $saida;
    }

    /** @return list<array{termo: string, definicao: string}> */
    private static function glossario(mixed $v): array
    {
        $saida = [];
        foreach (is_array($v) ? $v : [] as $g) {
            if (is_array($g) && self::texto($g['termo'] ?? '') !== '') {
                $saida[] = ['termo' => self::texto($g['termo']), 'definicao' => self::texto($g['definicao'] ?? '')];
            }
        }

        return $saida;
    }
}
