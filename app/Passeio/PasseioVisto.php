<?php

namespace App\Passeio;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * Tarefa cujo Passeio o jogador abriu. Existir uma linha aqui marca a tarefa como `com_ajuda` quando ela for
 * resolvida (ver SolucaoVista::tarefaComAjuda). Um por jogador e tarefa.
 *
 * @property int $id
 * @property int $jogador_id
 * @property string $tarefa
 * @property Carbon|null $visto_em
 */
class PasseioVisto extends Model
{
    protected $table = 'passeios_vistos';

    public $timestamps = false;

    /** @var list<string> */
    protected $fillable = ['jogador_id', 'tarefa', 'visto_em'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['visto_em' => 'datetime'];
    }
}
