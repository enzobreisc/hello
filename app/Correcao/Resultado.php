<?php

namespace App\Correcao;

use App\Support\TimestampsEmPortugues;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Um registro por teste de uma tentativa.
 *
 * @property int $id
 * @property int $tentativa_id
 * @property string $nome
 * @property bool $passou
 * @property string|null $mensagem
 */
class Resultado extends Model
{
    use TimestampsEmPortugues;

    protected $table = 'resultados';

    /** @var list<string> */
    protected $fillable = ['tentativa_id', 'nome', 'passou', 'mensagem'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['passou' => 'boolean'];
    }

    /** @return BelongsTo<Tentativa, $this> */
    public function tentativa(): BelongsTo
    {
        return $this->belongsTo(Tentativa::class);
    }
}
