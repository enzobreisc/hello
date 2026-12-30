<?php

namespace App\Escritorio\Http;

use App\Contas\Jogador;
use App\Escritorio\Catalogo;
use App\Escritorio\Conquistas;
use App\Jornada\RotaDaJornada;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * POST /escritorio/{fase}/marcos: o front manda em lote os objetos que o jogador visitou (no máximo uma vez a cada
 * 20 s e ao sair da fase). Tudo cosmético: grava só `marcos_escritorio` e `conquistas`; nunca tentativa, progresso,
 * ponto nem ranking, e nada que o cliente mande decide uma conquista. Com o escritório desligado, 404.
 */
class MarcosController
{
    /** Ids por lote. */
    public const LOTE_MAXIMO = 20;

    public function store(Request $request, int $fase, RotaDaJornada $rota, Conquistas $conquistas): JsonResponse
    {
        abort_unless(config('hello.escritorio') === true, 404);
        abort_unless($rota->ativa($fase) && Catalogo::tem($fase), 404);

        $jogador = $request->user();
        abort_unless($jogador instanceof Jogador, 401);

        // Só `objetos` é lido. `jogador_id`, `visitas`, `conquistas` e o resto do corpo são ignorados.
        $dados = $request->validate([
            'objetos' => ['present', 'array', 'max:'.self::LOTE_MAXIMO],
            'objetos.*' => ['string', 'regex:'.Catalogo::FORMA],
        ]);
        // Um id repetido no lote conta uma visita só: um POST nunca soma mais de uma por objeto.
        $objetos = array_values(array_unique($dados['objetos']));
        foreach ($objetos as $objeto) {
            if (! Catalogo::contem($fase, $objeto)) {
                throw ValidationException::withMessages(['objetos' => 'Objeto desconhecido.']);
            }
        }

        $novas = DB::transaction(function () use ($jogador, $fase, $objetos, $conquistas): array {
            if ($objetos !== []) {
                $agora = now();
                // Soma uma visita (até o teto da coluna) e guarda a primeira vez. Sem LEAST: o SQLite não tem.
                DB::table('marcos_escritorio')->upsert(
                    array_map(fn (string $o) => ['jogador_id' => $jogador->id, 'fase' => $fase, 'objeto' => $o, 'visitas' => 1, 'primeira_em' => $agora], $objetos),
                    ['jogador_id', 'fase', 'objeto'],
                    ['visitas' => DB::raw('CASE WHEN marcos_escritorio.visitas < 32767 THEN marcos_escritorio.visitas + 1 ELSE marcos_escritorio.visitas END')],
                );
            }

            return $conquistas->conceder($jogador);
        });

        return response()->json([
            'conquistas_novas' => array_map(fn (string $c) => ['codigo' => $c, 'titulo' => Conquistas::titulo($c)], $novas),
        ]);
    }
}
