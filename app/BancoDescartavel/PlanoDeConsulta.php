<?php

namespace App\BancoDescartavel;

use InvalidArgumentException;

/**
 * O plano do EXPLAIN interpretado: Seq Scan x Index Scan, Sort, índices usados e páginas lidas.
 * Entende a saída `EXPLAIN (FORMAT JSON)` (a que os testes usam) e o texto que o jogador vê.
 */
final class PlanoDeConsulta
{
    /** @param list<array<string, mixed>> $nos todos os nós, do topo para baixo */
    private function __construct(private readonly array $nos) {}

    public static function deJson(string $json): self
    {
        $doc = json_decode($json, true);
        $raiz = is_array($doc) ? ($doc[0]['Plan'] ?? null) : null;
        if (! is_array($raiz)) {
            throw new InvalidArgumentException('Plano em JSON inválido.');
        }
        $nos = [];
        $visitar = function (array $no) use (&$visitar, &$nos): void {
            $nos[] = $no;
            foreach ($no['Plans'] ?? [] as $filho) {
                if (is_array($filho)) {
                    $visitar($filho);
                }
            }
        };
        $visitar($raiz);

        return new self($nos);
    }

    /** @param list<string> $linhas as linhas de `QUERY PLAN` do EXPLAIN em texto */
    public static function deTexto(array $linhas): self
    {
        $nos = [];
        foreach ($linhas as $linha) {
            if (preg_match('/^\s*(?:->\s+)?((?:Parallel )?(?:Seq Scan|Index Only Scan|Index Scan|Bitmap Heap Scan|Bitmap Index Scan|Incremental Sort|Sort|Limit|[A-Z][A-Za-z ]+?))(?:\s+(?:Backward\s+)?using\s+(\S+))?(?:\s+on\s+(\S+))?\s+\(cost=/', $linha, $m) === 1) {
                $no = ['Node Type' => trim(str_replace('Parallel ', '', $m[1]))];
                if (($m[2] ?? '') !== '') {
                    $no['Index Name'] = $m[2];
                }
                if (($m[3] ?? '') !== '') {
                    $no['Relation Name'] = $m[3];
                }
                $nos[] = $no;
            }
        }

        return new self($nos);
    }

    public function temSeqScan(?string $tabela = null): bool
    {
        foreach ($this->nos as $no) {
            if ($no['Node Type'] === 'Seq Scan' && ($tabela === null || ($no['Relation Name'] ?? null) === $tabela)) {
                return true;
            }
        }

        return false;
    }

    public function temSort(): bool
    {
        foreach ($this->nos as $no) {
            if (in_array($no['Node Type'], ['Sort', 'Incremental Sort'], true)) {
                return true;
            }
        }

        return false;
    }

    /** Index Scan, Index Only Scan ou Bitmap Heap Scan. */
    public function usaIndice(): bool
    {
        return $this->indices() !== [];
    }

    /** @return list<string> nomes dos índices lidos */
    public function indices(): array
    {
        $nomes = [];
        foreach ($this->nos as $no) {
            if (isset($no['Index Name']) && is_string($no['Index Name'])) {
                $nomes[] = $no['Index Name'];
            }
        }

        return array_values(array_unique($nomes));
    }

    /** Páginas lidas (shared hit + read) do plano inteiro; só existe com BUFFERS. */
    public function paginasLidas(): int
    {
        $raiz = $this->nos[0] ?? [];

        return (int) ($raiz['Shared Hit Blocks'] ?? 0) + (int) ($raiz['Shared Read Blocks'] ?? 0);
    }
}
