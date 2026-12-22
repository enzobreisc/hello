<?php

namespace App\Contas;

/** E-mail em uma forma só: o índice único do PostgreSQL diferencia maiúsculas, então "Ana@" e "ana@" seriam duas contas. */
final class Email
{
    public static function normalizar(string $email): string
    {
        return mb_strtolower(trim($email));
    }
}
