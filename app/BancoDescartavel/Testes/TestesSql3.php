<?php

namespace App\BancoDescartavel\Testes;

use App\BancoDescartavel\Ambiente;
use App\BancoDescartavel\Massas;
use App\BancoDescartavel\SuiteSql;

/** sql-3: consulta lenta. 50 mil pedidos; o plano (EXPLAIN JSON) precisa passar a usar índice. */
final class TestesSql3 extends SuiteSql
{
    private const ABERTOS = "SELECT id, criado_em FROM pedidos WHERE situacao = 'aberto' ORDER BY criado_em LIMIT 20";

    private const RECENTES = "SELECT id, criado_em FROM pedidos WHERE situacao = 'aberto' ORDER BY criado_em DESC LIMIT 20";

    private const PAGINA3 = "SELECT id, criado_em FROM pedidos WHERE situacao = 'aberto' ORDER BY criado_em LIMIT 20 OFFSET 40";

    private const CLIENTE = 'SELECT id, criado_em FROM pedidos WHERE cliente_id = 77 ORDER BY criado_em DESC LIMIT 20';

    /** @var array<string, list<list<string|null>>> */
    private array $gabarito = [];

    protected function preparar(Ambiente $a, string $codigo): ?string
    {
        Massas::d3($a);
        // O gabarito sai dos dados antes de qualquer índice do jogador.
        foreach (['abertos' => self::ABERTOS, 'recentes' => self::RECENTES, 'pagina3' => self::PAGINA3] as $k => $sql) {
            $this->gabarito[$k] = $a->consulta($sql);
        }

        // Sem texto do servidor: a massa D3 já está no banco e um RAISE do jogador poderia ecoar valores dela.
        $r = $this->rodarSemTexto($a, $codigo);
        $a->executar('ANALYZE pedidos');

        $explicado = null;
        foreach (array_reverse($r->comandos) as $c) {
            if ($c->comando === 'EXPLAIN' && $c->devolveLinhas()) {
                $explicado = $c;
                break;
            }
        }
        $linhas = $explicado === null ? $a->planoEmTexto(self::ABERTOS) : array_map(fn (array $l) => (string) $l[0], $explicado->linhas);
        $tabela = ['cols' => [['t' => 'QUERY PLAN']], 'lin' => array_map(fn (string $l) => ['cs' => [['t' => $l]]], $linhas)];
        $this->exemplo = ['res' => $tabela, 'plano' => $tabela, 'msg' => 'Consulta: '.self::msTexto($r->duracaoMs).' s · '.count($linhas).' linhas de plano'];

        return null;
    }

    /** Sem Seq Scan nem Sort, e com índice. */
    private function bom(Ambiente $a, string $sql, string $quem): void
    {
        $p = $a->plano($sql);
        $this->exigir(! $p->temSeqScan('pedidos'), "O plano ({$quem}) ainda lê a tabela inteira (Seq Scan).");
        $this->exigir(! $p->temSort(), "O plano ({$quem}) ainda ordena à parte (Sort).");
        $this->exigir($p->usaIndice(), "O plano ({$quem}) não usa índice.");
    }

    /** @param list<list<string|null>> $esperado */
    private function mesmoResultado(Ambiente $a, string $sql, array $esperado, string $quem): void
    {
        $this->exigir($a->consulta($sql) === $esperado, "O resultado de {$quem} mudou.");
    }

    protected function testes(): array
    {
        return [
            'sql-3-e1-t1' => function (Ambiente $a): void {
                $p = $a->plano(self::ABERTOS);
                $this->exigir(! $p->temSeqScan('pedidos'), 'O plano ainda tem Seq Scan em pedidos.');
                $this->exigir($p->usaIndice(), 'O plano não usa nenhum índice.');
            },
            'sql-3-e1-t2' => fn (Ambiente $a) => $this->exigir(! $a->plano(self::ABERTOS)->temSort(), 'O plano ainda tem Sort.'),
            'sql-3-e1-t3' => fn (Ambiente $a) => $a->isolado(function () use ($a) {
                $this->mesmoResultado($a, self::ABERTOS, $this->gabarito['abertos'], 'a lista de abertos');
                $a->executar('SET LOCAL enable_indexscan = off');
                $a->executar('SET LOCAL enable_bitmapscan = off');
                $a->executar('SET LOCAL enable_indexonlyscan = off');
                $this->mesmoResultado($a, self::ABERTOS, $this->gabarito['abertos'], 'a lista de abertos sem índice');
            }),
            'sql-3-e2-t1' => function (Ambiente $a): void {
                $this->bom($a, self::RECENTES, 'mais recentes primeiro');
            },
            'sql-3-e2-t2' => function (Ambiente $a): void {
                $this->bom($a, self::PAGINA3, 'a terceira página');
                $this->mesmoResultado($a, self::PAGINA3, $this->gabarito['pagina3'], 'a terceira página');
            },
            'sql-3-e2-t3' => function (Ambiente $a): void {
                $this->bom($a, self::CLIENTE, 'os pedidos de um cliente');
            },
            'sql-3-e3-t1' => fn (Ambiente $a) => $a->isolado(function () use ($a) {
                $nomes = $a->plano(self::ABERTOS)->indices();
                $this->exigir($nomes !== [], 'A lista de abertos não usa índice.');
                $indice = $a->indice($nomes[0]);
                $this->exigir($indice !== null && $indice['predicado'] !== null, 'O índice da lista de abertos guarda a tabela toda: use um índice parcial (WHERE).');
                $a->executar('CREATE INDEX hello_completo ON pedidos (situacao, criado_em)');
                $completo = $a->indice('hello_completo')['tamanho'] ?? 1;
                $this->exigir($completo > $indice['tamanho'] * 10, 'O índice parcial não é pequeno o bastante (precisa ser menos de 1/10 do índice completo).');
            }),
            'sql-3-e3-t2' => fn (Ambiente $a) => $this->exigir($a->indicesExtras('pedidos') <= 3, 'A tabela pedidos tem índices demais (o máximo é 3 além da chave primária).'),
            'sql-3-e3-t3' => function (Ambiente $a): void {
                $p = $a->plano(self::ABERTOS, analisar: true);
                $this->exigir($p->paginasLidas() <= 40, 'A consulta ainda lê páginas demais (o máximo é 40).');
            },
        ];
    }
}
