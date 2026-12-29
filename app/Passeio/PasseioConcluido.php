<?php

namespace App\Passeio;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * Tarefa que o jogador leu até o fim no Passeio (tabela `passeio_progresso`). Só guia o Passeio e abre as cenas
 * de viagem: nunca vira progresso do jogo, ponto nem ranking. Um por jogador e tarefa.
 *
 * @property int $id
 * @property int $jogador_id
 * @property string $tarefa
 * @property Carbon|null $concluido_em
 */
class PasseioConcluido extends Model
{
    protected $table = 'passeio_progresso';

    public $timestamps = false;

    /** @var list<string> */
    protected $fillable = ['jogador_id', 'tarefa', 'concluido_em'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['concluido_em' => 'datetime'];
    }
}
