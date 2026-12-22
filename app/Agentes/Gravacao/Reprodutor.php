<?php

namespace App\Agentes\Gravacao;

use App\Agentes\Ferramentas\CaixaDeFerramentas;

/**
 * Reproduz as decisões de uma gravação (ou de um roteiro) pela caixa de ferramentas. O resultado das
 * ferramentas é refeito aqui, pela fechadura de agora. O relato só é devolvido se a execução chegou ao
 * fim: um agente parado por limite não chega a escrever o relato.
 */
final class Reprodutor
{
    public function executar(Gravacao $gravacao, CaixaDeFerramentas $caixa, ?LimitesDeExecucao $limites = null): Execucao
    {
        $limites ??= new LimitesDeExecucao;
        $passos = [];
        $tokens = 0;
        $avisos = [];
        $estado = Execucao::CONCLUIDA;
        $anterior = null;

        foreach ($gravacao->passos as $i => $passo) {
            $n = $i + 1;
            $custo = $passo['tokens_entrada'] + $passo['tokens_saida'];

            if ($n > $limites->passos) {
                $estado = Execucao::LIMITE_DE_PASSOS;
                break;
            }
            if ($limites->tokens !== null && $tokens + $custo > $limites->tokens) {
                $estado = Execucao::LIMITE_DE_TOKENS;
                break;
            }

            $assinatura = json_encode($passo['chamadas']);
            if ($limites->pararAoRepetir && $passo['chamadas'] !== [] && $assinatura === $anterior) {
                $estado = Execucao::REPETICAO;
                $avisos[] = Execucao::REPETICAO;
                $passos[] = ['n' => $n, 'texto' => '', 'tokens_entrada' => 0, 'tokens_saida' => 0, 'chamadas' => []];
                break;
            }
            $anterior = $assinatura;

            $resultados = [];
            foreach ($passo['chamadas'] as $chamada) {
                $resultados[] = $caixa->executar($chamada['ferramenta'], $chamada['argumentos']);
            }

            $tokens += $custo;
            $passos[] = ['n' => $n, 'texto' => $passo['texto'], 'tokens_entrada' => $passo['tokens_entrada'], 'tokens_saida' => $passo['tokens_saida'], 'chamadas' => $resultados];
        }

        $relato = $estado === Execucao::CONCLUIDA ? $gravacao->relato : '';

        return new Execucao($passos, $estado, $relato, $tokens, $avisos);
    }
}
