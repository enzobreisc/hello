<?php

namespace App\Dificuldade;

use App\Contas\Jogador;
use App\Jornada\Fase;
use App\Jornada\ProgressoDaFase;
use Illuminate\Contracts\Auth\Authenticatable;

/**
 * Monta o que a página da fase recebe, já no modo certo de cada tarefa: o código inicial da etapa,
 * os testes (sem nome no Difícil), o conteúdo do Fácil e o desafio extra do Difícil.
 *
 * Os campos saem de listas fixas: `solucao_comentada` e `restricoes` não têm caminho até aqui.
 */
class PreparadorDaFase
{
    public function __construct(
        private readonly ProgressoDaFase $progresso,
        private readonly CarregadorDeDificuldade $conteudos,
        private readonly ApresentadorDoModo $apresentador,
    ) {}

    /**
     * @return array{fase: array<string, mixed>, progresso: array<string, mixed>|null, dificuldade: array<string, mixed>}
     */
    public function preparar(Fase $fase, ?Authenticatable $jogador): array
    {
        $preferencia = $jogador instanceof Jogador ? $jogador->modo : Modo::Normal;
        $progresso = $jogador === null ? null : $this->progresso->de((int) $jogador->getAuthIdentifier(), $fase, $preferencia);

        $paraNavegador = $fase->paraNavegador();
        $dificuldade = [];

        foreach ($fase->tarefas as $i => $tarefa) {
            $estado = $progresso['tarefas'][$tarefa->id] ?? null;
            $modo = Modo::daTexto($estado['modo'] ?? null, $preferencia);
            $etapa = (int) ($estado['etapa'] ?? 1);
            $conteudo = $this->conteudos->tarefa($tarefa->id);

            $inicial = $conteudo?->codigoInicial($modo, $etapa);
            $linguagem = CarregadorDeDificuldade::linguagemDe($tarefa->id);

            if ($inicial !== null) {
                $paraNavegador['tarefas'][$i]['code'] = $inicial;
                // A linha destacada é a do código da tarefa: num código inicial diferente ela não vale.
                $paraNavegador['tarefas'][$i]['hl'] = -1;
            }
            $paraNavegador['tarefas'][$i]['etapas'] = $this->apresentador->etapas($tarefa, $modo);

            $dificuldade[$tarefa->id] = [
                'modo' => $modo->value,
                'linguagem' => $linguagem,
                'tem_conteudo' => $conteudo !== null,
                // Fácil: visão geral, passos guiados e glossário. Os demais modos não recebem nada disto.
                'facil' => $modo === Modo::Facil && $conteudo !== null && $conteudo->temFacil ? $conteudo->paraFacil() : null,
                // Difícil: o desafio extra entra no enunciado. As restrições (limites) ficam só no servidor.
                'desafio_extra' => $modo === Modo::Dificil && $conteudo !== null && $conteudo->desafioExtra !== '' ? $conteudo->desafioExtra : null,
                // O guia aparece (aberto no Fácil, fechado no Normal) quando existe; no Difícil, nunca.
                'guia' => $modo !== Modo::Dificil && $linguagem !== null && $this->conteudos->guia($linguagem) !== null,
            ];
        }

        return [
            'fase' => $paraNavegador,
            'progresso' => $progresso,
            'dificuldade' => [
                'modo' => $preferencia->value,
                'modos' => array_map(fn (Modo $m) => $m->cartao(), Modo::cases()),
                'tarefas' => $dificuldade,
            ],
        ];
    }
}
