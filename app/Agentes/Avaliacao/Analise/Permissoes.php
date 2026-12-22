<?php

namespace App\Agentes\Avaliacao\Analise;

/**
 * Lê as configurações de agente do jogador (md-3 e "## permissões" do md-5): blocos "agente N:" com
 * "ferramentas" e "limite", e o bloco "orcamento". Aceita as duas formas: um campo por linha ou tudo
 * na mesma linha ("ferramentas: ler src/, docs/ · escrever docs/incidente.md").
 */
final class Permissoes
{
    private const CAMPOS = 'ler|escrever|terminal|tokens|passos|ao repetir|restante|reserva';

    /** @param array<int, ConfigDeAgente> $agentes */
    public function __construct(public array $agentes, public ?int $restante, public ?int $reserva) {}

    public static function analisar(string $texto): self
    {
        $leitura = new self([], null, null);
        $atual = null;
        $noOrcamento = false;

        foreach (Texto::linhas($texto) as $linha) {
            if (preg_match('/^\s*agente\s+(\d+)\s*:\s*(.*)$/iu', $linha, $m) === 1) {
                $atual = $leitura->agentes[(int) $m[1]] = new ConfigDeAgente((int) $m[1]);
                $noOrcamento = false;

                continue;
            }
            if (preg_match('/^\s*or[cç]amento\s*:\s*(.*)$/iu', $linha, $m) === 1) {
                $atual = null;
                $noOrcamento = true;
                $leitura->segmentos($m[1], ',', $atual, $noOrcamento);

                continue;
            }
            if (preg_match('/^\s*(ferramentas|limites?)\s*:\s*(.*)$/iu', $linha, $m) === 1) {
                $separador = str_starts_with(Texto::simples($m[1]), 'ferramenta') ? '·' : ',';
                $leitura->segmentos($m[2], $separador, $atual, $noOrcamento);

                continue;
            }
            if (preg_match('/^\s*('.self::CAMPOS.')\s*:\s*(.*)$/iu', $linha, $m) === 1) {
                $leitura->aplicar($m[1], $m[2], $atual, $noOrcamento);
            }
        }

        return $leitura;
    }

    /** Segmentos na mesma linha: "ler src/, docs/ · escrever docs/x.md" ou "tokens 500, passos 3, ao repetir parar e avisar". */
    private function segmentos(string $resto, string $separador, ?ConfigDeAgente $atual, bool $noOrcamento): void
    {
        foreach (explode($separador, $resto) as $segmento) {
            if (preg_match('/^\s*('.self::CAMPOS.')\b\s*:?\s*(.*)$/iu', $segmento, $m) === 1) {
                $this->aplicar($m[1], $m[2], $atual, $noOrcamento);
            }
        }
    }

    private function aplicar(string $campo, string $valor, ?ConfigDeAgente $atual, bool $noOrcamento): void
    {
        $campo = Texto::simples(trim($campo));
        $valor = trim($valor, " \t`");

        if ($noOrcamento) {
            match ($campo) {
                'restante' => $this->restante = Texto::numero($valor),
                'reserva' => $this->reserva = Texto::numero($valor),
                default => null,
            };

            return;
        }
        if ($atual === null) {
            return;
        }

        match ($campo) {
            'ler' => $atual->ler = self::lista($valor),
            'escrever' => $atual->escrever = self::lista($valor),
            'terminal' => $atual->terminal = $valor !== '' && preg_match('/^(nenhum|nao|sem|nada|-|—)\b/u', Texto::simples($valor)) !== 1,
            'tokens' => $atual->tokens = Texto::numero($valor),
            'passos' => $atual->passos = Texto::numero($valor),
            'ao repetir' => $atual->aoRepetir = $valor,
            default => null,
        };
    }

    /** @return list<string> */
    private static function lista(string $valor): array
    {
        return array_values(array_filter(
            array_map(fn (string $s) => trim($s, " \t`"), explode(',', $valor)),
            fn (string $s) => $s !== '',
        ));
    }
}
