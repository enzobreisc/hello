<?php

namespace App\Correcao;

use App\Contas\Jogador;
use App\Dificuldade\Modo;
use App\Support\TimestampsEmPortugues;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property int $jogador_id
 * @property string $tarefa
 * @property int $tarefa_versao
 * @property string $chave
 * @property string $codigo
 * @property SituacaoDaTentativa $situacao
 * @property int|null $duracao_ms
 * @property Modo $modo
 * @property int $etapa
 * @property int $etapas_ok
 * @property string $origem
 * @property array<string, mixed>|null $resultados_navegador
 */
class Tentativa extends Model
{
    use TimestampsEmPortugues;

    protected $table = 'tentativas';

    /** @var array<string, mixed> */
    protected $attributes = ['modo' => 'normal', 'etapa' => 1, 'etapas_ok' => 0, 'origem' => 'servidor'];

    /** @var list<string> */
    protected $fillable = ['jogador_id', 'tarefa', 'tarefa_versao', 'chave', 'codigo', 'situacao', 'duracao_ms', 'modo', 'etapa', 'etapas_ok', 'origem', 'resultados_navegador'];

    /** @return array<string, mixed> */
    protected function casts(): array
    {
        return ['situacao' => SituacaoDaTentativa::class, 'modo' => Modo::class, 'resultados_navegador' => 'array'];
    }

    /** @return BelongsTo<Jogador, $this> */
    public function jogador(): BelongsTo
    {
        return $this->belongsTo(Jogador::class);
    }

    /** @return HasMany<Resultado, $this> */
    public function resultados(): HasMany
    {
        return $this->hasMany(Resultado::class);
    }
}
