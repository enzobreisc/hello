<?php

namespace App\Montador;

/** O que o Avaliador precisa saber da montagem em andamento. */
interface Simbolos
{
    /** Valor de um nome (variável, EQU ou segmento). Rótulos de código não entram em expressões. */
    public function valorDe(string $nome, int $linha): Valor;

    /** O valor de `$`: posição atual no segmento de dados. */
    public function contador(): int;
}
