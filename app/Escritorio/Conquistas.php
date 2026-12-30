<?php

namespace App\Escritorio;

use App\Contas\Jogador;
use App\Jornada\Progresso;
use Illuminate\Support\Facades\DB;

/**
 * Conquistas cosméticas (docs/v2/ideias.md §2.1). Só o servidor concede, a partir de fatos que ele mesmo guardou
 * (marcos do escritório e `progressos`), e nunca por pedido do cliente. Cada uma é concedida uma vez: a linha
 * `(jogador_id, codigo)` é única e `concedida_em` nunca é reescrito. Nunca dá ponto nem mexe em tentativas,
 * progressos, resultados ou cota de IA.
 *
 * Regra de cada conquista: `marcos` (objeto => visitas mínimas, na fase `fase`), `tarefas` (concluídas em `progressos`)
 * e `sem_pista` (tarefas que o jogador concluiu sem abrir nenhuma pista).
 */
final class Conquistas
{
    /**
     * @var array<string, array{titulo: string, fase: int, marcos?: array<string, int>, tarefas?: list<string>, sem_pista?: list<string>}>
     */
    public const REGRAS = [
        'primeira-listagem' => ['titulo' => 'Primeira listagem', 'fase' => 1, 'marcos' => ['matricial' => 1]],
        'mesa-do-fundo' => ['titulo' => 'Mesa do fundo', 'fase' => 1, 'marcos' => ['balde' => 10]],
        'boletim-em-dia' => ['titulo' => 'Boletim em dia', 'fase' => 2, 'marcos' => ['radio' => 1]],
        'no-meu-tempo' => ['titulo' => 'No meu tempo', 'fase' => 2, 'marcos' => ['cartao' => 1]],
        'pulso-unico' => ['titulo' => 'Pulso único', 'fase' => 3, 'marcos' => ['telefone' => 5]],
        'madrugada' => ['titulo' => 'Madrugada', 'fase' => 3, 'marcos' => ['pizza' => 1]],
        'primeiro-emprego' => ['titulo' => 'Primeiro emprego', 'fase' => 4, 'marcos' => ['pc-dev' => 1]],
        'cabo-de-rede' => ['titulo' => 'Cabo de rede', 'fase' => 4, 'marcos' => ['armario' => 1], 'tarefas' => ['sql-4']],
        'mil-panelas' => ['titulo' => 'Mil panelas', 'fase' => 4, 'marcos' => ['panelas' => 1], 'tarefas' => ['sql-5']],
        'zero-nao-menos-1' => ['titulo' => 'Zero, não -1', 'fase' => 4, 'tarefas' => ['sql-4']],
        'eletricista-as-18h' => ['titulo' => 'Eletricista às 18h', 'fase' => 5, 'marcos' => ['mapa' => 1], 'tarefas' => ['js-5']],
        'capsula' => ['titulo' => 'Cápsula', 'fase' => 5, 'marcos' => ['cafe' => 1]],
        'planta' => ['titulo' => 'Planta', 'fase' => 6, 'marcos' => ['planta' => 1]],
        'sem-achado-inventado' => ['titulo' => 'Sem achado inventado', 'fase' => 6, 'tarefas' => ['md-2'], 'sem_pista' => ['md-2']],
        'eu-nao-vou' => ['titulo' => 'Eu não vou', 'fase' => 6, 'tarefas' => ['md-4']],
        'fechou-as-17-57' => ['titulo' => 'Fechou às 17:57', 'fase' => 6, 'tarefas' => ['md-5']],
    ];

    /** O título de uma conquista, para a tela (vazio para código desconhecido). */
    public static function titulo(string $codigo): string
    {
        return self::REGRAS[$codigo]['titulo'] ?? '';
    }

    /**
     * Avalia todas as regras com o que o servidor já guardou e concede as que faltam.
     *
     * @return list<string> Códigos concedidos agora.
     */
    public function conceder(Jogador $jogador): array
    {
        $tem = Conquista::where('jogador_id', $jogador->id)->pluck('codigo')->all();
        $pendentes = array_diff(array_keys(self::REGRAS), $tem);
        if ($pendentes === []) {
            return [];
        }

        $visitas = [];
        foreach (MarcoDoEscritorio::where('jogador_id', $jogador->id)->get(['fase', 'objeto', 'visitas']) as $m) {
            $visitas["{$m->fase}:{$m->objeto}"] = $m->visitas;
        }
        $concluidas = Progresso::where('jogador_id', $jogador->id)->whereNotNull('concluida_em')->pluck('tarefa')->all();
        $comPista = null;

        $novas = [];
        foreach ($pendentes as $codigo) {
            $regra = self::REGRAS[$codigo];
            foreach ($regra['marcos'] ?? [] as $objeto => $minimo) {
                if (($visitas["{$regra['fase']}:{$objeto}"] ?? 0) < $minimo) {
                    continue 2;
                }
            }
            if (array_diff($regra['tarefas'] ?? [], $concluidas) !== []) {
                continue;
            }
            if (($regra['sem_pista'] ?? []) !== []) {
                $comPista ??= DB::table('usos_pista')->where('jogador_id', $jogador->id)->distinct()->pluck('tarefa')->all();
                if (array_intersect($regra['sem_pista'], $comPista) !== []) {
                    continue;
                }
            }
            $novas[] = $codigo;
        }

        if ($novas !== []) {
            DB::table('conquistas')->insertOrIgnore(array_map(
                fn (string $codigo) => ['jogador_id' => $jogador->id, 'codigo' => $codigo, 'concedida_em' => now()],
                $novas,
            ));
        }

        return $novas;
    }
}
