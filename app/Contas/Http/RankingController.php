<?php

namespace App\Contas\Http;

use App\Contas\Jogador;
use App\Contas\PerfilDoJogador;
use App\Contas\Ranking;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class RankingController
{
    public function ranking(Request $request, Ranking $ranking): Response
    {
        $jogador = $request->user();

        return Inertia::render('Ranking', [
            ...$ranking->pagina($request->integer('pagina', 1)),
            // O jogador de agora, para a tela marcar a linha dele e mostrar a posição mesmo em outra página.
            'eu' => $jogador instanceof Jogador ? [
                'jogador' => $jogador->nomePublico(),
                'fora_do_ranking' => $jogador->fora_do_ranking,
                'situacao' => $ranking->situacaoDe($jogador->id),
            ] : null,
        ]);
    }

    /** O perfil de qualquer pessoa que está no ranking, pelo apelido ou código público. Quem ficou de fora é 404. */
    public function perfil(string $identificador, PerfilDoJogador $perfil): Response
    {
        $jogador = Jogador::where('apelido', $identificador)->orWhere('codigo_publico', $identificador)->first();
        abort_if($jogador === null || $jogador->fora_do_ranking, 404);

        return Inertia::render('Perfil', ['perfil' => $perfil->montar($jogador), 'meu' => null]);
    }

    /** O perfil de quem está jogando, com o formulário de apelido e de ficar fora do ranking. */
    public function meu(Request $request, PerfilDoJogador $perfil): Response|RedirectResponse
    {
        $jogador = $request->user();
        if (! $jogador instanceof Jogador) {
            return redirect()->route('inicio');
        }

        return Inertia::render('Perfil', [
            'perfil' => $perfil->montar($jogador),
            'meu' => [
                'nome' => $jogador->ehVisitante() ? null : $jogador->nome,
                'apelido' => $jogador->apelido,
                'codigo_publico' => $jogador->codigo_publico,
                'fora_do_ranking' => $jogador->fora_do_ranking,
                'visitante' => $jogador->ehVisitante(),
            ],
        ]);
    }

    public function atualizar(PerfilRequest $request): RedirectResponse
    {
        /** @var Jogador $jogador */
        $jogador = $request->user();
        $jogador->forceFill([
            'apelido' => $request->validated('apelido'),
            'fora_do_ranking' => $request->boolean('fora_do_ranking'),
        ])->save();

        return redirect()->route('perfil')->with('aviso', 'Perfil atualizado.');
    }
}
