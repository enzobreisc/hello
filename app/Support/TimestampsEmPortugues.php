<?php

namespace App\Support;

/**
 * Usa criado_em e atualizado_em no lugar de created_at e updated_at,
 * como no desenho do banco em docs/estrutura.md.
 */
trait TimestampsEmPortugues
{
    public function getCreatedAtColumn(): string
    {
        return 'criado_em';
    }

    public function getUpdatedAtColumn(): string
    {
        return 'atualizado_em';
    }
}
