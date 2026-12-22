<?php

namespace App\Agentes\Avaliacao\Analise;

/**
 * Lê as configurações de agente do jogador (md-3 e "## permissões" do md-5): blocos "agente N:" com
 * "ferramentas" e "limite", e o bloco "orcamento". Aceita as duas formas: um campo por linha ou tudo
 * na mesma linha ("ferramentas: ler src/, docs/ · escrever docs/incidente.md").
 */
final class Permissoes
{
    /** @param array<int, ConfigDeAgente> $agentes */
    public function __construct(public array $agentes, public ?int $restante, public ?int $reserva) {}

    public static function analisar(string $texto): self
    {
        $agentes = [];
        $restante = null;
        $reserva = null;
        $atual = null;       // ConfigDeAgente|null
        $noOrcamento = false;

        $aplicar = function (string $campo, string $valor) use (&$atual, &$restante, &$reserva, &$noOrcamento): void {
            $campo = Texto::simples(trim($campo));
            $valor = trim($valor, " \t`");
            $lista = fn (string $v) => array_values(array_filter(array_map(fn (string $s) => trim($s, " \t`"), explode(',', $v)), fn (string $s) => $s !== ''));

            if ($noOrcamento) {
                if ($campo === 'restante') {
                    $restante = Texto::numero($valor);
                } elseif ($campo === 'reserva') {
                    $reserva = Texto::numero($valor);
                }

                return;
            }
            if ($atual === null) {
                return;
            }
            match ($campo) {
                'ler' => $atual->ler = $lista($valor),
                'escrever' => $atual->escrever = $lista($valor),
                'terminal' => $atual->terminal = $valor !== '' && preg_match('/^(nenhum|nao|sem|nada|-|—)\b/u', Texto::simples($valor)) !== 1,
                'tokens' => $atual->tokens = Texto::numero($valor),
                'passos' => $atual->passos = Texto::numero($valor),
                'ao repetir' => $atual->aoRepetir = $valor,
                default => null,
            };
        };

        // Segmentos na mesma linha: "ler src/, docs/ · escrever docs/x.md" ou "tokens 500, passos 3, ao repetir parar e avisar".
        $inline = function (string $resto, string $separador) use ($aplicar): void {
            foreach (explode($separador, $resto) as $segmento) {
                if (preg_match('/^\s*(ler|escrever|terminal|tokens|passos|ao repetir|restante|reserva)\b\s*:?\s*(.*)$/iu', $segmento, $m) === 1) {
                    $aplicar($m[1], $m[2]);
                }
            }
        };

        foreach (Texto::linhas($texto) as $linha) {
            if (preg_match('/^\s*agente\s+(\d+)\s*:\s*(.*)$/iu', $linha, $m) === 1) {
                $atual = $agentes[(int) $m[1]] = new ConfigDeAgente((int) $m[1]);
                $noOrcamento = false;

                continue;
            }
            if (preg_match('/^\s*or[cç]amento\s*:\s*(.*)$/iu', $linha, $m) === 1) {
                $noOrcamento = true;
                $inline($m[1], ',');

                continue;
            }
            if (preg_match('/^\s*(ferramentas|limites?)\s*:\s*(.*)$/iu', $linha, $m) === 1) {
                $inline($m[2], str_starts_with(Texto::simples($m[1]), 'ferramenta') ? '·' : ',');

                continue;
            }
            if (preg_match('/^\s*(ler|escrever|terminal|tokens|passos|ao repetir|restante|reserva)\s*:\s*(.*)$/iu', $linha, $m) === 1) {
                $aplicar($m[1], $m[2]);
            }
        }

        return new self($agentes, $restante, $reserva);
    }
}
