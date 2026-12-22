<?php

namespace App\Agentes\Avaliacao\Analise;

/**
 * A linha do tempo do md-5: quando cada agente termina, com ou sem falha. O dia é medido em minutos desde a
 * meia-noite; o incidente começa às 17:40 e o cliente chega às 18:00.
 */
final class Cronograma
{
    public const INICIO = 17 * 60 + 40;

    public const PRAZO = 18 * 60;

    /** @param array<int, int> $termina agente => minuto em que termina */
    private function __construct(public array $termina, public ?string $erro = null) {}

    public static function hora(int $minuto): string
    {
        return sprintf('%02d:%02d', intdiv($minuto, 60), $minuto % 60);
    }

    /** @param array{agente: int, minuto: int}|null $falha o agente que para e o minuto em que para */
    public static function calcular(PlanoDeAgentes $plano, ?array $falha = null): self
    {
        if ($plano->caminhoCritico() === null) {
            return new self([], 'As dependências do plano formam um ciclo.');
        }

        $termina = [];
        $fim = function (int $n) use (&$fim, &$termina, $plano): int {
            if (isset($termina[$n])) {
                return $termina[$n];
            }
            $a = $plano->agentes[$n];
            $inicio = self::INICIO;
            foreach ($a->depende as $d) {
                if (isset($plano->agentes[$d])) {
                    $inicio = max($inicio, $fim($d));
                }
            }

            return $termina[$n] = $inicio + ($a->tempo ?? 0);
        };
        foreach (array_keys($plano->agentes) as $n) {
            $fim($n);
        }

        if ($falha === null) {
            return new self($termina);
        }

        // O agente que falha para no minuto dado; o "se falhar" dele diz quem assume e refaz o trabalho todo.
        $quebrado = $falha['agente'];
        $bloco = $plano->agentes[$quebrado] ?? null;
        if ($bloco === null) {
            return new self($termina, 'O agente que falha não existe no plano.');
        }
        $texto = Texto::simples($bloco->seFalhar);
        $assume = preg_match('/\d+/', $texto, $m) === 1 ? (int) $m[0] : null;
        if ($assume === null || $assume === $quebrado || ! isset($plano->agentes[$assume]) || str_contains($texto, 'parar')) {
            return new self($termina, "O \"se falhar\" do Agente {$quebrado} não passa o trabalho para outro agente, e a entrega fica sem o conserto.");
        }

        $livre = $termina[$assume];
        $refeito = max($falha['minuto'], $livre) + ($bloco->tempo ?? 0);

        // Quem dependia do agente que falhou espera o refeito.
        $nova = [];
        $recalcular = function (int $n) use (&$recalcular, &$nova, $plano, $quebrado, $refeito, $termina): int {
            if ($n === $quebrado) {
                return $refeito;
            }
            if (isset($nova[$n])) {
                return $nova[$n];
            }
            $a = $plano->agentes[$n];
            $inicio = self::INICIO;
            $mudou = false;
            foreach ($a->depende as $d) {
                if (isset($plano->agentes[$d])) {
                    $f = $recalcular($d);
                    $mudou = $mudou || $f !== $termina[$d];
                    $inicio = max($inicio, $f);
                }
            }

            return $nova[$n] = $mudou ? $inicio + ($a->tempo ?? 0) : $termina[$n];
        };
        foreach (array_keys($plano->agentes) as $n) {
            $nova[$n] = $recalcular($n);
        }

        return new self($nova);
    }

    public function entrega(): int
    {
        return $this->termina === [] ? PHP_INT_MAX : max($this->termina);
    }
}
