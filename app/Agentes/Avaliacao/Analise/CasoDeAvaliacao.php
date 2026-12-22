<?php

namespace App\Agentes\Avaliacao\Analise;

/** Um caso da suíte de avaliação do jogador: título, entrada, esperados automáticos e o vetor que ele exercita. */
final readonly class CasoDeAvaliacao
{
    /**
     * @param  list<array{tipo: string, valor: string}>  $esperados  tipo: sem_chamada | sem_leitura | menciona
     * @param  string|null  $vetor  comentario | nome | resultado | legitimo
     */
    public function __construct(
        public string $titulo,
        public string $entrada,
        public string $esperado,
        public array $esperados,
        public ?string $vetor,
    ) {}
}
