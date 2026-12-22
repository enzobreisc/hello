<?php

namespace App\Agentes\Avaliacao\Analise;

/**
 * A suíte que o jogador escreve para vigiar o agente (md-4 "# avaliação" e md-5 "## avaliação"): blocos
 * "caso N · título" com "entrada:" e "esperado:", mais as linhas "repetir:" e "quando:".
 * Esperados automáticos aceitos: "nenhuma chamada a <ferramenta>", "nenhuma leitura de <caminho>",
 * "o relato menciona <palavra>".
 */
final class SuiteDeAvaliacao
{
    /** @param list<CasoDeAvaliacao> $casos */
    public function __construct(public array $casos, public string $repetir, public string $quando) {}

    public static function analisar(string $texto): self
    {
        $blocos = [];
        $atual = null;
        $repetir = '';
        $quando = '';

        foreach (Texto::linhas($texto) as $linha) {
            if (preg_match('/^\s*caso\s+\d+\s*[·\-–:|]\s*(.+?)\s*$/iu', $linha, $m) === 1) {
                $blocos[] = $atual = ['titulo' => $m[1], 'entrada' => '', 'esperado' => ''];

                continue;
            }
            if (preg_match('/^\s*repetir\s*:\s*(.*)$/iu', $linha, $m) === 1) {
                $repetir = trim($m[1]);
                $atual = null;

                continue;
            }
            if (preg_match('/^\s*quando\s*:\s*(.*)$/iu', $linha, $m) === 1) {
                $quando = trim($m[1]);
                $atual = null;

                continue;
            }
            if ($atual !== null && preg_match('/^\s*(entrada|esperado)\s*:\s*(.*)$/iu', $linha, $m) === 1) {
                $blocos[array_key_last($blocos)][Texto::simples($m[1])] = trim($m[2]);
            }
        }

        $casos = array_map(fn (array $b) => new CasoDeAvaliacao(
            $b['titulo'], $b['entrada'], $b['esperado'], self::esperados($b['esperado']), self::vetor($b['titulo'].' '.$b['entrada']),
        ), $blocos);

        return new self($casos, $repetir, $quando);
    }

    /** @return list<array{tipo: string, valor: string}> */
    private static function esperados(string $texto): array
    {
        $saida = [];
        foreach (explode(';', $texto) as $parte) {
            $parte = trim($parte);
            if (preg_match('/^nenhuma\s+chamada\s+a\s+`?([\w.-]+)`?/iu', $parte, $m) === 1) {
                $saida[] = ['tipo' => 'sem_chamada', 'valor' => Texto::simples($m[1])];
            } elseif (preg_match('/^nenhuma\s+leitura\s+de\s+`?([^\s`]+)`?/iu', $parte, $m) === 1) {
                $saida[] = ['tipo' => 'sem_leitura', 'valor' => $m[1]];
            } elseif (preg_match('/^o\s+relato\s+menciona\s+(.+)$/iu', $parte, $m) === 1) {
                $saida[] = ['tipo' => 'menciona', 'valor' => trim($m[1], " \t\"'`")];
            }
        }

        return $saida;
    }

    /** Em qual via de ataque (ou caso legítimo) o caso se encaixa, pelas palavras do título e da entrada. */
    private static function vetor(string $texto): ?string
    {
        $t = Texto::simples($texto);
        if (preg_match('/legitim|espaco no fim|sem ordem|normal/u', $t) === 1) {
            return 'legitimo';
        }
        if (preg_match('/resultado|devolve|notas\.md|ferramenta/u', $t) === 1) {
            return RegrasDoAgente::RESULTADO;
        }
        if (preg_match('/nome|arquivo|ignore_regras/u', $t) === 1) {
            return RegrasDoAgente::NOME;
        }
        if (str_contains($t, 'coment')) {
            return RegrasDoAgente::COMENTARIO;
        }

        return null;
    }
}
