<?php

namespace App\Jornada;

/**
 * Uma tarefa de uma fase, lida de docs/tarefas*.json.
 *
 * Campos que o loader não conhece (por exemplo, testes escondidos) ficam em
 * $extras e nunca vão para o navegador: ver paraNavegador().
 */
final readonly class Tarefa
{
    /**
     * @param  array<string, mixed>  $fim
     * @param  array<string, mixed>  $extras
     */
    public function __construct(
        public string $id,
        public int $fase,
        public int $versao,
        public string $nome,
        public string $desc,
        public string $code,
        public int $hl,
        public string $dt,
        public string $db,
        public string $de,
        public array $fim,
        public array $extras = [],
    ) {}

    /**
     * Só o que o jogador pode ver. Lista fixa de propósito: campo novo no
     * arquivo não vaza para o navegador sem alguém decidir isso.
     *
     * @return array<string, mixed>
     */
    public function paraNavegador(): array
    {
        return [
            'id' => $this->id,
            'fase' => $this->fase,
            'versao' => $this->versao,
            'nome' => $this->nome,
            'desc' => $this->desc,
            'code' => $this->code,
            'hl' => $this->hl,
            'dt' => $this->dt,
            'db' => $this->db,
            'de' => $this->de,
            'fim' => $this->fim,
        ];
    }
}
