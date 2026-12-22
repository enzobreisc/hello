<?php

namespace App\Correcao;

use Illuminate\Contracts\Container\Container;

/** Escolhe o corretor de uma fase pelo mapa em config('hello.corretores'). */
class RegistroDeCorretores
{
    public function __construct(private readonly Container $container) {}

    public function paraFase(int $fase): ?Corretor
    {
        /** @var array<int, class-string<Corretor>> $mapa */
        $mapa = config('hello.corretores', []);

        $classe = $mapa[$fase] ?? null;

        return $classe === null ? null : $this->container->make($classe);
    }
}
