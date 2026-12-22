<?php

namespace App\Jornada\Dialogos;

use App\Contas\Jogador;
use App\Support\TimestampsEmPortugues;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * Onde o jogador parou em um roteiro de diálogo e quais opções escolheu.
 * Uma linha por (jogador, roteiro).
 *
 * @property int $id
 * @property int $jogador_id
 * @property string $roteiro
 * @property string $no
 * @property list<array{no: string, indice: int}> $escolhas
 * @property string|null $ultimo_tom
 * @property Carbon|null $concluido_em
 */
class ProgressoDoRoteiro extends Model
{
    use TimestampsEmPortugues;

    protected $table = 'roteiro_progressos';

    /** @var list<string> */
    protected $fillable = ['jogador_id', 'roteiro', 'no', 'escolhas', 'ultimo_tom', 'concluido_em'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['escolhas' => 'array', 'concluido_em' => 'datetime'];
    }

    /** @return BelongsTo<Jogador, $this> */
    public function jogador(): BelongsTo
    {
        return $this->belongsTo(Jogador::class);
    }
}
