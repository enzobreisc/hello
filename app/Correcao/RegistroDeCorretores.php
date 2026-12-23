<?php

namespace App\Correcao;

use App\Dificuldade\Restricoes;
use Illuminate\Contracts\Container\Container;

/** Escolhe o corretor de uma fase pelo mapa em config('hello.corretores'). */
class RegistroDeCorretores
{
    public function __construct(private readonly Container $container) {}

    public function paraFase(int $fase, ?Restricoes $restricoes = null): ?Corretor
    {
        /** @var array<int, class-string<Corretor>> $mapa */
        $mapa = config('hello.corretores', []);

        /** @var array<int, class-string<Corretor>> $doNavegador */
        $doNavegador = config('hello.corretores_navegador', []);

        $classe = $mapa[$fase] ?? $doNavegador[$fase] ?? null;

        if ($classe === null) {
            return null;
        }

        $corretor = $this->container->make($classe);

        return $restricoes !== null && $corretor instanceof CorretorRestringivel ? $corretor->comRestricoes($restricoes) : $corretor;
    }
}
