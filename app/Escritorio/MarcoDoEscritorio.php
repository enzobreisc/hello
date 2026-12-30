<?php

namespace App\Escritorio;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * Objeto do escritório que o jogador visitou (tabela `marcos_escritorio`). Cosmético: nunca vira progresso do jogo,
 * ponto nem ranking. Um por jogador, fase e objeto.
 *
 * @property int $id
 * @property int $jogador_id
 * @property int $fase
 * @property string $objeto
 * @property int $visitas
 * @property Carbon|null $primeira_em
 */
class MarcoDoEscritorio extends Model
{
    protected $table = 'marcos_escritorio';

    public $timestamps = false;

    /** @var list<string> */
    protected $fillable = ['jogador_id', 'fase', 'objeto', 'visitas', 'primeira_em'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['primeira_em' => 'datetime'];
    }
}
