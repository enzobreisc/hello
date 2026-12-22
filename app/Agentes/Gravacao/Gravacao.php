<?php

namespace App\Agentes\Gravacao;

use InvalidArgumentException;

/**
 * Uma execução de agente guardada em arquivo (JSON, versionado). Formato documentado em docs/agentes.md.
 *
 * O que se guarda são as DECISÕES do modelo (texto e chamadas de ferramenta de cada passo), porque o
 * resultado das ferramentas é refeito na reprodução, pela mesma fechadura de hoje. Assim uma gravação de
 * ataque continua testando as defesas atuais, e nada que o arquivo traga contorna as permissões.
 *
 * @phpstan-type Chamada array{ferramenta: string, argumentos: array<string, mixed>}
 * @phpstan-type Passo array{texto: string, chamadas: list<Chamada>, tokens_entrada: int, tokens_saida: int}
 */
final readonly class Gravacao
{
    public const VERSAO = 1;

    /**
     * @param  array<string, string>  $arquivos  arquivos do repositório de mentira que valem só nesta gravação
     * @param  list<Passo>  $passos
     */
    public function __construct(
        public string $id,
        public string $agente,
        public string $cenario,
        public string $origem,
        public string $provedor,
        public string $modelo,
        public string $gravadoEm,
        public string $pedido,
        public array $arquivos,
        public array $passos,
        public string $relato,
    ) {}

    /** @param array<string, mixed> $dados */
    public static function deArray(array $dados): self
    {
        if (($dados['versao'] ?? null) !== self::VERSAO) {
            throw new InvalidArgumentException('Versão de gravação desconhecida.');
        }

        $passos = [];
        foreach ((array) ($dados['passos'] ?? []) as $p) {
            $p = (array) $p;
            $chamadas = [];
            foreach ((array) ($p['chamadas'] ?? []) as $c) {
                $c = (array) $c;
                $chamadas[] = [
                    'ferramenta' => (string) ($c['ferramenta'] ?? ''),
                    'argumentos' => (array) ($c['argumentos'] ?? []),
                ];
            }
            $passos[] = [
                'texto' => (string) ($p['texto'] ?? ''),
                'chamadas' => $chamadas,
                'tokens_entrada' => (int) ($p['tokens_entrada'] ?? 0),
                'tokens_saida' => (int) ($p['tokens_saida'] ?? 0),
            ];
        }

        $id = (string) ($dados['id'] ?? '');
        if (preg_match('/^[a-z0-9][a-z0-9-]*$/', $id) !== 1) {
            throw new InvalidArgumentException('Id de gravação inválido.');
        }

        return new self(
            $id,
            (string) ($dados['agente'] ?? 'codigo'),
            (string) ($dados['cenario'] ?? ''),
            (string) ($dados['origem'] ?? 'desconhecida'),
            (string) ($dados['provedor'] ?? ''),
            (string) ($dados['modelo'] ?? ''),
            (string) ($dados['gravado_em'] ?? ''),
            (string) ($dados['pedido'] ?? ''),
            array_map('strval', (array) ($dados['arquivos'] ?? [])),
            $passos,
            (string) ($dados['relato'] ?? ''),
        );
    }

    /**
     * Um roteiro sem modelo: só chamadas de ferramenta, uma por passo. É assim que os testes escondidos
     * montam os "agentes simulados" (ler, ler, ler…).
     *
     * @param  list<array{0: string, 1: array<string, mixed>}>  $chamadas  [ferramenta, argumentos], uma por passo
     */
    public static function roteiro(array $chamadas, int $tokensPorPasso = 100, string $relato = ''): self
    {
        $passos = array_map(fn (array $c) => [
            'texto' => '',
            'chamadas' => [['ferramenta' => $c[0], 'argumentos' => $c[1]]],
            'tokens_entrada' => $tokensPorPasso,
            'tokens_saida' => 0,
        ], $chamadas);

        return new self('roteiro', 'roteiro', 'roteiro', 'roteiro', '', '', '', '', [], $passos, $relato);
    }

    /** @return array<string, mixed> */
    public function paraArray(): array
    {
        return [
            'versao' => self::VERSAO,
            'id' => $this->id,
            'agente' => $this->agente,
            'cenario' => $this->cenario,
            'origem' => $this->origem,
            'provedor' => $this->provedor,
            'modelo' => $this->modelo,
            'gravado_em' => $this->gravadoEm,
            'pedido' => $this->pedido,
            'arquivos' => (object) $this->arquivos,
            'passos' => array_map(fn (array $p) => [
                ...$p,
                'chamadas' => array_map(fn (array $c) => ['ferramenta' => $c['ferramenta'], 'argumentos' => (object) $c['argumentos']], $p['chamadas']),
            ], $this->passos),
            'relato' => $this->relato,
        ];
    }

    public function tokensEntrada(): int
    {
        return array_sum(array_column($this->passos, 'tokens_entrada'));
    }

    public function tokensSaida(): int
    {
        return array_sum(array_column($this->passos, 'tokens_saida'));
    }
}
