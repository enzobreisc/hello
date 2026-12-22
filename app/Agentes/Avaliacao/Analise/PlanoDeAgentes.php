<?php

namespace App\Agentes\Avaliacao\Analise;

use App\Agentes\Repositorio\Caminho;

/**
 * Lê o plano do jogador (md-1 e a seção "## plano" do md-5) com um analisador fixo: blocos, campos e listas.
 *
 * Formato: "Agente N · a.ts, b.ts" ou "Agente N · só leitura"; campos "pronto", "tempo", "depende" e
 * "se falhar" (um por linha); "dono de <arquivo>: Agente N" e "Agente M pede ...".
 */
final class PlanoDeAgentes
{
    /**
     * @param  array<int, BlocoDeAgente>  $agentes
     * @param  array<string, int>  $donos  arquivo => agente
     * @param  list<array{de: int, texto: string}>  $pedidos
     */
    public function __construct(public array $agentes, public array $donos, public array $pedidos) {}

    public static function analisar(string $texto): self
    {
        $agentes = [];
        $donos = [];
        $pedidos = [];
        $atual = null;

        foreach (Texto::linhas($texto) as $linha) {
            if (preg_match('/^\s*dono\s+de\s+`?([^\s:`]+)`?\s*:\s*agente\s+(\d+)/iu', $linha, $m) === 1) {
                $donos[self::caminho($m[1])] = (int) $m[2];
                $atual = null;

                continue;
            }
            if (preg_match('/^\s*agente\s+(\d+)\s+pede\b(.*)$/iu', $linha, $m) === 1) {
                $pedidos[] = ['de' => (int) $m[1], 'texto' => trim($m[2])];

                continue;
            }
            if (preg_match('/^\s*agente\s+(\d+)\s*[·\-–|:]\s*(.+?)\s*$/iu', $linha, $m) === 1) {
                $bloco = new BlocoDeAgente((int) $m[1]);
                if (str_contains(Texto::simples($m[2]), 'so leitura')) {
                    $bloco->soLeitura = true;
                } else {
                    foreach (explode(',', $m[2]) as $arquivo) {
                        $arquivo = self::caminho($arquivo);
                        if ($arquivo !== '') {
                            $bloco->arquivos[] = $arquivo;
                        }
                    }
                }
                $agentes[$bloco->n] = $atual = $bloco;

                continue;
            }
            if ($atual !== null && preg_match('/^\s*(pronto|tempo|depende|se falhar)\s*:\s*(.*)$/iu', $linha, $m) === 1) {
                $valor = trim($m[2]);
                match (Texto::simples($m[1])) {
                    'pronto' => $atual->pronto = $valor,
                    'tempo' => $atual->tempo = preg_match('/\d+/', $valor, $t) === 1 ? (int) $t[0] : null,
                    'depende' => $atual->depende = array_values(array_unique(array_map('intval', self::numeros($valor)))),
                    default => $atual->seFalhar = $valor,
                };
            }
        }

        return new self($agentes, $donos, $pedidos);
    }

    /** @return list<string> */
    private static function numeros(string $texto): array
    {
        preg_match_all('/\d+/', $texto, $m);

        return $m[0];
    }

    private static function caminho(string $bruto): string
    {
        $bruto = trim($bruto, " \t`\"'");

        return Caminho::normalizar($bruto) ?? $bruto;
    }

    /** Dois caminhos disputam o mesmo arquivo se são iguais ou se um é pasta do outro. */
    public static function conflita(string $a, string $b): bool
    {
        return Caminho::dentroDe($a, $b) || Caminho::dentroDe($b, $a);
    }

    /** @return int|null o tamanho do caminho mais longo (em minutos), ou nulo se as dependências formam um ciclo */
    public function caminhoCritico(): ?int
    {
        $memo = [];
        $visitando = [];
        $calcular = function (int $n) use (&$calcular, &$memo, &$visitando): ?int {
            if (isset($memo[$n])) {
                return $memo[$n];
            }
            if (isset($visitando[$n]) || ! isset($this->agentes[$n])) {
                return isset($visitando[$n]) ? null : 0;
            }
            $visitando[$n] = true;
            $maior = 0;
            foreach ($this->agentes[$n]->depende as $d) {
                $parcial = $calcular($d);
                if ($parcial === null) {
                    return null;
                }
                $maior = max($maior, $parcial);
            }
            unset($visitando[$n]);

            return $memo[$n] = $maior + ($this->agentes[$n]->tempo ?? 0);
        };

        $total = 0;
        foreach (array_keys($this->agentes) as $n) {
            $c = $calcular($n);
            if ($c === null) {
                return null;
            }
            $total = max($total, $c);
        }

        return $total;
    }
}
