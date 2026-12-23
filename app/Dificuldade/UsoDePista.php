<?php

namespace App\Dificuldade;

use App\Support\TimestampsEmPortugues;
use Illuminate\Database\Eloquent\Model;

/**
 * Uma pista liberada: nível, etapa, modo e o custo da hora em que foi aberta.
 *
 * @property int $id
 * @property int $jogador_id
 * @property string $tarefa
 * @property int $nivel
 * @property int $etapa
 * @property Modo $modo
 * @property int $custo
 */
class UsoDePista extends Model
{
    use TimestampsEmPortugues;

    protected $table = 'usos_pista';

    /** @var list<string> */
    protected $fillable = ['jogador_id', 'tarefa', 'nivel', 'etapa', 'modo', 'custo'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['modo' => Modo::class];
    }
}
