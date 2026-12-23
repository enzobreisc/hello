<?php

namespace App\Jornada;

use App\Contas\Jogador;
use App\Correcao\Tentativa;
use App\Dificuldade\Modo;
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
 * @property Modo $modo
 * @property bool $com_ajuda
 * @property int $pontos
 * @property bool $conta_no_ranking
 */
class Progresso extends Model
{
    use TimestampsEmPortugues;

    protected $table = 'progressos';

    /** @var array<string, mixed> */
    protected $attributes = ['modo' => 'normal', 'com_ajuda' => false, 'pontos' => 0, 'conta_no_ranking' => true];

    /** @var list<string> */
    protected $fillable = ['jogador_id', 'tarefa', 'melhor_tentativa_id', 'concluida_em', 'modo', 'com_ajuda', 'pontos', 'conta_no_ranking'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['concluida_em' => 'datetime', 'modo' => Modo::class, 'com_ajuda' => 'boolean', 'conta_no_ranking' => 'boolean'];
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
