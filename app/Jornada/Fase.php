<?php

namespace App\Jornada;

/** Uma época do jogo, com as suas tarefas. */
final readonly class Fase
{
    /**
     * @param  list<Tarefa>  $tarefas
     * @param  array<string, mixed>  $extras
     */
    public function __construct(
        public int $numero,
        public int $ano,
        public string $linguagem,
        public string $arquivo,
        public int $versao,
        public array $tarefas,
        public array $extras = [],
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function paraNavegador(): array
    {
        return [
            'numero' => $this->numero,
            'ano' => $this->ano,
            'linguagem' => $this->linguagem,
            'arquivo' => $this->arquivo,
            'versao' => $this->versao,
            'tarefas' => array_map(fn (Tarefa $t) => $t->paraNavegador(), $this->tarefas),
        ];
    }
}
