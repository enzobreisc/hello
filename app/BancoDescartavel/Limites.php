<?php

namespace App\BancoDescartavel;

use App\Dificuldade\Restricoes;

/** Limites da fase de SQL, lidos de config('hello.sql'). */
final readonly class Limites
{
    public function __construct(
        public int $tempoMs = 5000,
        public int $tempoTotalMs = 60000,
        public int $lockMs = 2000,
        public int $ociosoMs = 10000,
        public int $tamanhoMaximo = 20000,
        public int $comandosMaximos = 100,
        public int $linhasMaximas = 200,
        public int $conexoes = 5,
        public int $tamanhoMaximoEsquema = 268435456,
        public int $idadeLimpezaS = 600,
    ) {}

    public static function daConfig(): self
    {
        /** @var array<string, int> $c */
        $c = config('hello.sql', []);

        return new self(
            tempoMs: $c['tempo_ms'] ?? 5000,
            tempoTotalMs: $c['tempo_total_ms'] ?? 60000,
            lockMs: $c['lock_ms'] ?? 2000,
            ociosoMs: $c['ocioso_ms'] ?? 10000,
            tamanhoMaximo: $c['tamanho_maximo'] ?? 20000,
            comandosMaximos: $c['comandos_maximos'] ?? 100,
            linhasMaximas: $c['linhas_maximas'] ?? 200,
            conexoes: $c['conexoes'] ?? 5,
            tamanhoMaximoEsquema: $c['tamanho_maximo_esquema'] ?? 268435456,
            idadeLimpezaS: $c['idade_limpeza_s'] ?? 600,
        );
    }

    /** Uma cópia com o tempo por comando e as linhas máximas do Difícil. Só aperta: nunca passa do limite atual. */
    public function restringir(Restricoes $r): self
    {
        return new self(
            tempoMs: $r->sqlTempoMs($this->tempoMs),
            tempoTotalMs: $this->tempoTotalMs,
            lockMs: $this->lockMs,
            ociosoMs: $this->ociosoMs,
            tamanhoMaximo: $r->sqlTamanho($this->tamanhoMaximo),
            comandosMaximos: $r->sqlComandos($this->comandosMaximos),
            linhasMaximas: $r->sqlLinhas($this->linhasMaximas),
            conexoes: $this->conexoes,
            tamanhoMaximoEsquema: $this->tamanhoMaximoEsquema,
            idadeLimpezaS: $this->idadeLimpezaS,
        );
    }
}
