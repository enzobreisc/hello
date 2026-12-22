<?php

namespace App\BancoDescartavel;

use RuntimeException;

/**
 * Compras (ou pagamentos) em conexões de verdade: um processo por conexão, todos largando juntos.
 * Cada compra abre a própria transação (o corretor é quem faz BEGIN e COMMIT), espera 50 ms depois
 * de cada SELECT, para a corrida aparecer sempre, e é recusada se a guarda falhar ou se o banco
 * devolver erro (aí há ROLLBACK).
 */
final class Concorrencia
{
    public function __construct(private readonly Esquema $esquema) {}

    /**
     * @param  list<array{rotulo: string, comandos: list<string>, qtd: int, opcoes?: string}>  $compras
     * @param  'todas'|'primeira'  $guarda  todas: cada SELECT/UPDATE vale como guarda (sql-4); primeira: só o primeiro comando (sql-5)
     * @param  ?string  $leitor  consulta (uma coluna) que outra conexão repete a cada 10 ms
     * @return array{compras: list<array{rotulo: string, estado: string, sqlstate: ?string, lido: ?string}>, leitor: ?array{minimo: ?float, leituras: int}}
     */
    public function executar(array $compras, int $conexoes, string $guarda, ?string $leitor = null): array
    {
        $limites = $this->esquema->limites();
        $base = $this->esquema->paraProcesso();
        $grupos = array_fill(0, $conexoes, []);
        foreach ($compras as $i => $compra) {
            $grupos[$i % $conexoes][] = ['opcoes' => '', ...$compra];
        }

        $processos = [];
        foreach ($grupos as $grupo) {
            if ($grupo !== []) {
                $processos[] = Vigia::abrir('compras', [...$base, 'compras' => $grupo, 'espera_ms' => 50, 'guarda' => $guarda,
                    'tempo_ms' => $limites->tempoMs, 'lock_ms' => $limites->lockMs]);
            }
        }
        $leitorProcesso = $leitor === null ? null : Vigia::abrir('leitor', [...$base, 'consulta' => $leitor]);

        try {
            foreach ([...$processos, ...($leitorProcesso === null ? [] : [$leitorProcesso])] as $p) {
                if (! $p->esperarPronto(10.0)) {
                    throw new RuntimeException('Um trabalhador de concorrência não conectou.');
                }
            }
            foreach ([...$processos, ...($leitorProcesso === null ? [] : [$leitorProcesso])] as $p) {
                $p->enviar('ir');
            }
            $resultados = [];
            foreach ($processos as $p) {
                $linha = $p->esperarLinha('resultados', (float) ($limites->tempoTotalMs / 1000));
                if ($linha === null) {
                    throw new RuntimeException('Um trabalhador de concorrência não respondeu.');
                }
                foreach ($linha['resultados'] as $r) {
                    $resultados[] = $r;
                }
            }
            $lido = null;
            if ($leitorProcesso !== null) {
                $leitorProcesso->enviar('parar');
                $lido = $leitorProcesso->esperarLinha('leituras', 10.0);
            }
        } finally {
            foreach ([...$processos, ...($leitorProcesso === null ? [] : [$leitorProcesso])] as $p) {
                $p->parar();
            }
        }

        return ['compras' => $resultados, 'leitor' => $lido === null ? null : ['minimo' => $lido['minimo'], 'leituras' => (int) $lido['leituras']]];
    }
}
