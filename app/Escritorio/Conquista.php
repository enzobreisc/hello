<?php

namespace App\Escritorio;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * Conquista cosmética de um jogador (tabela `conquistas`). Só o servidor concede (ver Conquistas) e nunca dá ponto.
 * Uma por jogador e código.
 *
 * @property int $id
 * @property int $jogador_id
 * @property string $codigo
 * @property Carbon|null $concedida_em
 */
class Conquista extends Model
{
    protected $table = 'conquistas';

    public $timestamps = false;

    /** @var list<string> */
    protected $fillable = ['jogador_id', 'codigo', 'concedida_em'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['concedida_em' => 'datetime'];
    }
}
