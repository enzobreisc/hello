<?php

namespace App\Jornada;

/**
 * Quais fases estão no jogo e por qual cena de viagem se passa de uma para a próxima.
 * Versão 1: fases 1, 4 e 6 (Assembly, SQL, Agentes de IA), com pontes no lugar das viagens.
 * Versão 2: todas as fases e as viagens 1 a 5. Vem de config('hello.fases_ativas').
 */
class RotaDaJornada
{
    /** @var list<int> */
    private array $ativas;

    /**
     * @param  list<int|string>  $fasesAtivas
     * @param  array<string, string>  $pontes  "de-para" => id do roteiro da ponte
     */
    public function __construct(array $fasesAtivas, private readonly array $pontes)
    {
        $ativas = array_values(array_unique(array_filter(
            array_map('intval', $fasesAtivas),
            fn (int $n) => $n >= 1 && $n <= 6,
        )));
        sort($ativas);
        $this->ativas = $ativas === [] ? [1, 2, 3, 4, 5, 6] : $ativas;
    }

    public static function daConfig(): self
    {
        return new self((array) config('hello.fases_ativas'), (array) config('hello.pontes'));
    }

    /** @return list<int> */
    public function ativas(): array
    {
        return $this->ativas;
    }

    public function ativa(int $fase): bool
    {
        return in_array($fase, $this->ativas, true);
    }

    public function primeira(): int
    {
        return $this->ativas[0];
    }

    /** Próxima fase ativa depois de $fase, ou null se for a última (vai para o final). */
    public function proximaDe(int $fase): ?int
    {
        foreach ($this->ativas as $n) {
            if ($n > $fase && $this->ativa($fase)) {
                return $n;
            }
        }

        return null;
    }

    /**
     * Roteiro da viagem que sai da fase $fase: viagemN se a próxima fase é a N+1,
     * senão a ponte configurada. Null se não há viagem (fase inativa, última ou ponte não configurada).
     */
    public function roteiroDaViagem(int $fase): ?string
    {
        $proxima = $this->proximaDe($fase);
        if ($proxima === null) {
            return null;
        }

        return $proxima === $fase + 1 ? "viagem{$fase}" : ($this->pontes["{$fase}-{$proxima}"] ?? null);
    }
}
