<?php

namespace App\Correcao;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * Uma correção medida pelo servidor, para a página de status. Não guarda nada do jogador: só fase, tarefa,
 * desfecho e quanto demorou (ver a migração).
 *
 * @property int $id
 * @property int|null $fase
 * @property string|null $tarefa
 * @property string $desfecho
 * @property int $duracao_ms
 * @property Carbon $criado_em
 */
class MedicaoDeCorrecao extends Model
{
    public const APROVADA = 'aprovada';

    public const REPROVADA = 'reprovada';

    public const ERRO = 'erro';

    public const INDISPONIVEL = 'indisponivel';

    protected $table = 'medicoes_de_correcao';

    // Só criado_em, sem atualizado_em: o registro é escrito uma vez e nunca muda.
    public $timestamps = false;

    /** @var list<string> */
    protected $fillable = ['fase', 'tarefa', 'desfecho', 'duracao_ms', 'criado_em'];

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['criado_em' => 'datetime'];
    }
}
