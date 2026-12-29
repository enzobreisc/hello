<?php

namespace App\Passeio;

/**
 * A lista única das tarefas do Passeio: uma por fase, a primeira de cada época, na ordem das épocas.
 * Mora em `config('hello.passeio.trilha')`; quem precisa saber quais tarefas o Passeio percorre pergunta aqui.
 * As outras tarefas continuam no jogo normal (e seus roteiros em docs/passeio), só não fazem parte da trilha.
 */
class ListaDoPasseio
{
    /** @return list<string> */
    public function ids(): array
    {
        return array_values(array_unique(array_map('strval', (array) config('hello.passeio.trilha'))));
    }

    public function contem(string $id): bool
    {
        return in_array($id, $this->ids(), true);
    }
}
