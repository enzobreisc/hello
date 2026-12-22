<?php

namespace App\Dificuldade;

use App\Correcao\Tentativa;
use App\Jornada\Tarefa;

/**
 * Pontos de uma tarefa concluída.
 *
 *   com_ajuda ? 0 : round(max(0, base − custo das pistas) × multiplicador) (+ pontos_extra no Difícil)
 *
 * O modo que vale é o MAIS FÁCIL usado em qualquer envio ou pista da tarefa. Assim, vencer a etapa 1 no Fácil
 * e a 3 no Difícil não rende o multiplicador do Difícil. As pistas do Fácil custam 0, as do Normal custam 10, 25 e 50.
 * O multiplicador é 0,5, 1 e 1,5. Quem viu a solução comentada fica com 0 pontos e fora do ranking.
 */
class Pontuacao
{
    public function __construct(private readonly CarregadorDeDificuldade $conteudos) {}

    /** @return array{modo: Modo, pontos: int, com_ajuda: bool, custo_pistas: int, base: int, multiplicador: float} */
    public function calcular(int $jogadorId, Tarefa $tarefa): array
    {
        $modos = Tentativa::where('jogador_id', $jogadorId)->where('tarefa', $tarefa->id)->pluck('modo')->all();
        $pistas = UsoDePista::where('jogador_id', $jogadorId)->where('tarefa', $tarefa->id)->get(['modo', 'custo']);

        $modo = Modo::Dificil;
        $achou = false;
        foreach ([...$modos, ...$pistas->pluck('modo')->all()] as $m) {
            if ($m instanceof Modo) {
                $achou = true;
                if ($m->grau() < $modo->grau()) {
                    $modo = $m;
                }
            }
        }
        if (! $achou) {
            $modo = Modo::Normal;
        }

        $comAjuda = SolucaoVista::where('jogador_id', $jogadorId)->where('tarefa', $tarefa->id)->exists();
        $custo = (int) $pistas->sum('custo');
        $base = (int) config($tarefa->extras['chefe'] ?? false ? 'hello.pontos.desafio' : 'hello.pontos.base', 100);

        $pontos = (int) round(max(0, $base - $custo) * $modo->multiplicador());
        $conteudo = $this->conteudos->tarefa($tarefa->id);
        if ($modo === Modo::Dificil && $conteudo !== null) {
            $pontos += $conteudo->pontosExtra;
        }

        return [
            'modo' => $modo,
            'pontos' => $comAjuda ? 0 : $pontos,
            'com_ajuda' => $comAjuda,
            'custo_pistas' => $custo,
            'base' => $base,
            'multiplicador' => $modo->multiplicador(),
        ];
    }
}
