<?php

namespace App\Jornada\Mensagens;

use App\Contas\Jogador;
use App\Support\TimestampsEmPortugues;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * O que o jogador fez com uma mensagem: abriu (`lida_em`) e, se quis, escolheu uma resposta (`resposta`).
 * A resposta só muda o tom da conversa, nunca o resultado.
 *
 * @property int $id
 * @property int $jogador_id
 * @property string $conversa
 * @property string $mensagem
 * @property Carbon|null $lida_em
 * @property string|null $resposta
 */
class EstadoDeMensagem extends Model
{
    use TimestampsEmPortugues;

    protected $table = 'estado_de_mensagens';

    /** @var list<string> */
    protected $fillable = ['jogador_id', 'conversa', 'mensagem', 'lida_em', 'resposta'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['lida_em' => 'datetime'];
    }

    /** @return BelongsTo<Jogador, $this> */
    public function jogador(): BelongsTo
    {
        return $this->belongsTo(Jogador::class);
    }
}
