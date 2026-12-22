<?php

namespace App\BancoDescartavel;

/** O que um comando do script devolveu: linhas (como texto) ou só a contagem de linhas afetadas. */
final readonly class ResultadoDeComando
{
    /**
     * @param  list<string>|null  $colunas
     * @param  list<list<string|null>>  $linhas
     */
    public function __construct(
        public string $comando,
        public ?array $colunas = null,
        public array $linhas = [],
        public bool $truncado = false,
        public int $afetadas = 0,
    ) {}

    public function devolveLinhas(): bool
    {
        return $this->colunas !== null;
    }

    /**
     * No formato que o front espera (`TabelaDeResultado`: cols e lin).
     *
     * @return array{cols: list<array{t: string}>, lin: list<array{cs: list<array{t: string}>}>}
     */
    public function paraTabela(): array
    {
        return [
            'cols' => array_map(fn (string $c) => ['t' => $c], $this->colunas ?? []),
            'lin' => array_map(fn (array $l) => ['cs' => array_map(fn ($v) => ['t' => $v ?? 'NULL'], $l)], $this->linhas),
        ];
    }
}
