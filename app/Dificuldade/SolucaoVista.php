<?php

namespace App\Dificuldade;

use App\Passeio\PasseioVisto;
use App\Support\TimestampsEmPortugues;
use Illuminate\Database\Eloquent\Model;

/**
 * Registro de quem pediu a solução comentada: jogador, tarefa, etapa e quantas falhas tinha.
 * Existir uma linha aqui marca a tarefa como `com_ajuda` (fora do ranking). Ter aberto o Passeio da tarefa
 * (`passeios_vistos`) marca do mesmo jeito: `tarefaComAjuda` é a única pergunta que o resto do código faz.
 *
 * @property int $id
 * @property int $jogador_id
 * @property string $tarefa
 * @property int $etapa
 * @property int $falhas
 */
class SolucaoVista extends Model
{
    use TimestampsEmPortugues;

    protected $table = 'solucoes_vistas';

    /** @var list<string> */
    protected $fillable = ['jogador_id', 'tarefa', 'etapa', 'falhas'];

    /**
     * A tarefa vale `com_ajuda` (0 ponto, fora do ranking) para este jogador? Sim se ele viu a solução comentada
     * ou abriu o Passeio dela. Quem decide a pontuação e o estado da tarefa pergunta só isto.
     */
    public static function tarefaComAjuda(int $jogadorId, string $tarefa): bool
    {
        return self::where('jogador_id', $jogadorId)->where('tarefa', $tarefa)->exists()
            || PasseioVisto::where('jogador_id', $jogadorId)->where('tarefa', $tarefa)->exists();
    }
}
