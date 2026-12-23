<?php

namespace App\Dificuldade;

use App\Support\TimestampsEmPortugues;
use Illuminate\Database\Eloquent\Model;

/**
 * Registro de quem pediu a solução comentada: jogador, tarefa, etapa e quantas falhas tinha.
 * Existir uma linha aqui marca a tarefa como `com_ajuda` (fora do ranking).
 *
 * @property int $id
 * @property int $jogador_id
 * @property string $tarefa
 * @property int $etapa
 * @property int $falhas
 */
class SolucaoVista extends Model
{
    use TimestampsEmPortugues;

    protected $table = 'solucoes_vistas';

    /** @var list<string> */
    protected $fillable = ['jogador_id', 'tarefa', 'etapa', 'falhas'];
}
