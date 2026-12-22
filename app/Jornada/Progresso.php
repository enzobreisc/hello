<?php

namespace App\Jornada;

use App\Contas\Jogador;
use App\Correcao\Tentativa;
use App\Support\TimestampsEmPortugues;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * Tarefa concluída por um jogador e a melhor tentativa. Um por jogador e tarefa.
 *
 * @property int $id
 * @property int $jogador_id
 * @property string $tarefa
 * @property int|null $melhor_tentativa_id
 * @property Carbon|null $concluida_em
 */
class Progresso extends Model
{
    use TimestampsEmPortugues;

    protected $table = 'progressos';

    /** @var list<string> */
    protected $fillable = ['jogador_id', 'tarefa', 'melhor_tentativa_id', 'concluida_em'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['concluida_em' => 'datetime'];
    }

    /** @return BelongsTo<Jogador, $this> */
    public function jogador(): BelongsTo
    {
        return $this->belongsTo(Jogador::class);
    }

    /** @return BelongsTo<Tentativa, $this> */
    public function melhorTentativa(): BelongsTo
    {
        return $this->belongsTo(Tentativa::class, 'melhor_tentativa_id');
    }
}
