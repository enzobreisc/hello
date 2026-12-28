<?php

namespace App\Correcao;

/**
 * O texto de uma pista liberada, recortado no SERVIDOR até a etapa em que o jogador está. As pistas do arquivo da
 * tarefa cobrem as etapas todas ("Etapa 1: … Etapa 2: … Etapa 3: …"); quem está na etapa 1 só recebe o trecho
 * da 1 e o que vale para todas. Pista sem marcação de etapa que entrega a tarefa inteira (a "quase a resposta")
 * só chega ao navegador na última etapa; antes dela vai um aviso no lugar do texto e `retida: true`.
 *
 * Mesma regra que o front aplicava sozinho (resources/js/fase/pistasPorEtapa.ts), agora antes de o texto sair.
 */
final class PistaPorEtapa
{
    private const MARCA = '/Etapa (\d+):\s*/u';

    /**
     * @param  list<array<string, mixed>>  $liberadas  `RegistroDePistas::liberadas()`: nivel, rotulo, custo, texto
     * @return list<array<string, mixed>> as mesmas pistas, com `texto` recortado e `retida`
     */
    public static function recortarLiberadas(array $liberadas, int $etapaAtual, int $totalDeEtapas, bool $concluida): array
    {
        return array_map(function (array $p) use ($etapaAtual, $totalDeEtapas, $concluida) {
            [$texto, $retida] = self::recortar((string) ($p['texto'] ?? ''), (int) ($p['nivel'] ?? 0), $etapaAtual, $totalDeEtapas, $concluida);

            return [...$p, 'texto' => $texto, 'retida' => $retida];
        }, $liberadas);
    }

    /** @return array{0: string, 1: bool} o texto que pode sair e se ele foi retido */
    public static function recortar(string $texto, int $nivel, int $etapaAtual, int $totalDeEtapas, bool $concluida): array
    {
        $etapaAtual = $concluida ? max($totalDeEtapas, $etapaAtual) : max(1, $etapaAtual);

        if (preg_match_all(self::MARCA, $texto, $marcas, PREG_OFFSET_CAPTURE) < 1) {
            if ($nivel >= 3 && $totalDeEtapas > 1 && $etapaAtual < $totalDeEtapas) {
                return ["Esta pista mostra a resposta das {$totalDeEtapas} etapas. Ela abre quando você chegar à última etapa.", true];
            }

            return [$texto, false];
        }

        $partes = [];
        $antes = trim(substr($texto, 0, (int) $marcas[0][0][1]));
        if ($antes !== '') {
            $partes[] = $antes;
        }
        foreach ($marcas[0] as $i => [$marca, $posicao]) {
            $fim = $marcas[0][$i + 1][1] ?? strlen($texto);
            $corpo = trim(substr($texto, $posicao + strlen($marca), $fim - $posicao - strlen($marca)));
            if ((int) $marcas[1][$i][0] <= $etapaAtual && $corpo !== '') {
                $partes[] = "Etapa {$marcas[1][$i][0]}: {$corpo}";
            }
        }

        return [implode(' ', $partes), false];
    }
}
