<?php

namespace App\Correcao;

use App\Dificuldade\Restricoes;

/**
 * Corretor que aceita as restrições do modo Difícil. Devolve uma cópia: o corretor original não muda.
 * As restrições só apertam o que a fase já limita (veja `Restricoes::apertar`).
 */
interface CorretorRestringivel extends Corretor
{
    public function comRestricoes(Restricoes $restricoes): static;
}
