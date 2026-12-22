<?php

namespace App\Correcao;

use App\Support\TimestampsEmPortugues;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Consumo do modelo de IA em uma tentativa (usado pela fase de agentes).
 *
 * @property int $id
 * @property int $tentativa_id
 * @property string $modelo
 * @property int $tokens_entrada
 * @property int $tokens_saida
 * @property int $passos
 * @property string $custo
 */
class UsoDeIa extends Model
{
    use TimestampsEmPortugues;

    protected $table = 'usos_ia';

    /** @var list<string> */
    protected $fillable = ['tentativa_id', 'modelo', 'tokens_entrada', 'tokens_saida', 'passos', 'custo'];

    /** @return BelongsTo<Tentativa, $this> */
    public function tentativa(): BelongsTo
    {
        return $this->belongsTo(Tentativa::class);
    }
}
