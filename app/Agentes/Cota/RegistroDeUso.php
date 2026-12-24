<?php

namespace App\Agentes\Cota;

use App\Support\TimestampsEmPortugues;
use Illuminate\Database\Eloquent\Model;

/**
 * Uma linha de `usos_ia`: o que uma partida (ao vivo, gravada ou de avaliação) gastou.
 * `passos` é o número de pedidos ao provedor, que é o que o Groq cobra da cota.
 *
 * @property int $id
 * @property int|null $tentativa_id
 * @property int|null $jogador_id
 * @property string|null $ip
 * @property string $origem
 * @property string $modelo
 * @property int $tokens_entrada
 * @property int $tokens_saida
 * @property int $passos
 * @property string $custo
 */
class RegistroDeUso extends Model
{
    use TimestampsEmPortugues;

    public const AO_VIVO = 'ao_vivo';

    public const AVALIACAO = 'avaliacao';

    public const GRAVADA = 'gravada';

    /** Comentário do juiz por modelo (tem teto próprio em `hello.agentes.cotas.juiz`). */
    public const JUIZ = 'juiz';

    protected $table = 'usos_ia';

    /** @var list<string> */
    protected $fillable = [
        'tentativa_id', 'jogador_id', 'ip', 'origem', 'modelo',
        'tokens_entrada', 'tokens_saida', 'passos', 'custo',
    ];
}
