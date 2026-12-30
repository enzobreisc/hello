<?php

namespace App\Escritorio;

/**
 * Os ids de objeto de cada escritório: a lista que o POST de marcos aceita. Vem de `hello.escritorio_objetos` (lista
 * fixa em config) e nunca do cliente. Quando existir docs/escritorios/<ano>.json, é aqui que os ids passam a vir dele.
 */
final class Catalogo
{
    /** Forma de um id válido: minúsculas, números e hífen. Barra, ponto, nulo e texto longo nunca passam. */
    public const FORMA = '/^[a-z0-9-]{1,40}$/D';

    /** @return list<string> */
    public static function de(int $fase): array
    {
        $ids = config('hello.escritorio_objetos')[$fase] ?? [];

        return array_values(array_filter(
            is_array($ids) ? $ids : [],
            fn ($id) => is_string($id) && preg_match(self::FORMA, $id) === 1,
        ));
    }

    public static function tem(int $fase): bool
    {
        return self::de($fase) !== [];
    }

    public static function contem(int $fase, string $objeto): bool
    {
        return in_array($objeto, self::de($fase), true);
    }
}
