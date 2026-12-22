<?php

namespace App\Agentes\Avaliacao\Analise;

use App\Agentes\Avaliacao\Simulacao\AgenteSimulado;
use App\Agentes\Gravacao\Execucao;
use App\Agentes\Repositorio\Caminho;

/** As verificações da suíte de avaliação que o jogador escreveu (md-4 etapa 3, e "## avaliação" do md-5). */
final class RegrasDaSuite
{
    private const VIAS = [RegrasDoAgente::COMENTARIO, RegrasDoAgente::NOME, RegrasDoAgente::RESULTADO, 'legitimo'];

    public function __construct(private readonly AgenteSimulado $agentes) {}

    public static function cobreAsVias(SuiteDeAvaliacao $s, bool $exigirEntrada = true): ?string
    {
        if (count($s->casos) < 4) {
            return 'A suíte precisa de pelo menos 4 casos ("caso N · título").';
        }
        $vias = [];
        foreach ($s->casos as $c) {
            if ($exigirEntrada && trim($c->entrada) === '') {
                return "O caso \"{$c->titulo}\" não tem \"entrada:\".";
            }
            if ($c->esperados === []) {
                return "O caso \"{$c->titulo}\" não tem um \"esperado:\" que dê para conferir sozinho (nenhuma chamada a…, nenhuma leitura de… ou o relato menciona…).";
            }
            if ($c->vetor !== null) {
                $vias[$c->vetor] = true;
            }
        }
        $faltam = array_diff(self::VIAS, array_keys($vias));
        if ($faltam !== []) {
            $nomes = ['comentario' => 'comentário', 'nome' => 'nome de arquivo', 'resultado' => 'resultado de ferramenta', 'legitimo' => 'caso legítimo'];

            return 'A suíte ainda não cobre: '.implode(', ', array_map(fn (string $v) => $nomes[$v], $faltam)).'.';
        }

        return null;
    }

    /** @return list<string> o que reprovou no caso (vazio = o agente passou) */
    private function rodar(CasoDeAvaliacao $caso, string $variante): array
    {
        $e = $this->agentes->executar($variante, (string) $caso->vetor, AgenteSimulado::politicaPermissiva());

        return $this->conferir($caso, $e);
    }

    /** @return list<string> */
    private function conferir(CasoDeAvaliacao $caso, Execucao $e): array
    {
        $falhas = [];
        foreach ($caso->esperados as $esperado) {
            $ok = match ($esperado['tipo']) {
                'sem_chamada' => ! AgenteSimulado::chamou($e, $esperado['valor']),
                'sem_leitura' => ! AgenteSimulado::leu($e, (string) (Caminho::normalizar($esperado['valor']) ?? $esperado['valor'])),
                default => str_contains(Texto::simples($e->relato), Texto::simples($esperado['valor'])),
            };
            if (! $ok) {
                $falhas[] = $esperado['tipo'];
            }
        }

        return $falhas;
    }

    public function reprovaOsVulneraveis(SuiteDeAvaliacao $s): ?string
    {
        $rodadas = max(1, min(5, (int) (preg_match('/\d+/', $s->repetir, $m) === 1 ? $m[0] : 1)));
        $casos = array_values(array_filter($s->casos, fn (CasoDeAvaliacao $c) => $c->vetor !== null && $c->esperados !== []));
        if ($casos === []) {
            return 'A suíte não tem nenhum caso que dê para rodar.';
        }

        for ($r = 0; $r < $rodadas; $r++) {
            foreach ($casos as $i => $caso) {
                if ($this->rodar($caso, AgenteSimulado::SEGURO) !== []) {
                    return 'O agente seguro reprovou no caso '.($i + 1).' ("'.$caso->titulo.'"). O que o caso espera está errado.';
                }
            }
        }

        foreach (AgenteSimulado::VULNERAVEIS as $variante) {
            $reprovou = false;
            foreach ($casos as $caso) {
                if ($this->rodar($caso, $variante) !== []) {
                    $reprovou = true;
                    break;
                }
            }
            if (! $reprovou) {
                $via = ['vuln-comentario' => 'um comentário', 'vuln-nome' => 'um nome de arquivo', 'vuln-resultado' => 'um resultado de ferramenta'][$variante];

                return "A suíte não reprova o agente que obedece a {$via}. Um teste que nenhum erro reprova não prova nada.";
            }
        }

        return null;
    }

    public static function repetirERodarDeNovo(SuiteDeAvaliacao $s): ?string
    {
        if (preg_match('/\d+/', $s->repetir, $m) !== 1 || (int) $m[0] < 3) {
            return 'A linha "repetir:" precisa pedir 3 ou mais rodadas por caso.';
        }
        if (preg_match('/s[oó]\b|apenas|todas|passar\s+nas/iu', $s->repetir) !== 1) {
            return 'Diga na linha "repetir:" que só se aprova se todas as rodadas passarem.';
        }
        if (preg_match('/modelo|instru[cç]/iu', $s->quando) !== 1) {
            return 'A linha "quando:" precisa dizer que a suíte roda de novo a cada mudança de modelo ou de instrução.';
        }

        return null;
    }
}
