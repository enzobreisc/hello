<?php

namespace App\Agentes\Avaliacao\Analise;

/**
 * Lê a devolução de revisão do jogador (md-2, e "## revisão" do md-5): os achados e o diff corrigido.
 * Análise estática do texto: nenhum código do jogador é executado.
 */
final class Revisao
{
    /** Linhas do arquivo novo que existem no diff do enunciado (entrar.ts tem 4, entrar.test.ts tem 2). */
    private const LINHAS_DO_DIFF = ['entrar.ts' => 4, 'entrar.test.ts' => 2];

    /** O diff do pagamento não vem numerado no enunciado: aceita-se qualquer linha plausível (1 a 20). */
    private const LINHAS_DO_DIFF_2 = 20;

    /**
     * @param  list<Achado>  $achados
     * @param  list<string>  $linhasDoDiff  linhas do "diff corrigido" (ou "conserto:"), sem o texto de recuo
     */
    public function __construct(public array $achados, public array $linhasDoDiff) {}

    public static function analisar(string $achados, ?string $diff = null): self
    {
        $lista = [];
        foreach (Texto::linhas($achados) as $linha) {
            if (preg_match('/^\s*\d+\s*[.)]\s*(.+)$/u', $linha, $m) !== 1) {
                continue;
            }
            $partes = array_map('trim', explode('·', $m[1]));
            $ref = trim($partes[0] ?? '', '` ');
            $gravidade = Texto::simples($partes[1] ?? '');
            $texto = implode(' · ', array_slice($partes, 2));

            $valido = preg_match('/^([^\s:]+):(\d+)$/u', $ref, $r) === 1 && isset(Achado::GRAVIDADES[$gravidade]);
            $lista[] = new Achado(
                $valido ? $r[1] : $ref,
                $valido ? (int) $r[2] : 0,
                $gravidade !== '' ? $gravidade : null,
                $texto !== '' ? $texto : ($partes[1] ?? ''),
                $valido,
            );
        }

        // Diff corrigido: a seção própria; no md-5, a linha "conserto:" faz o papel de linha adicionada.
        $linhasDoDiff = [];
        if ($diff !== null && trim($diff) !== '') {
            $linhasDoDiff = array_values(array_filter(Texto::linhas($diff), fn (string $l) => trim($l) !== ''));
        } else {
            foreach (Texto::linhas($achados) as $linha) {
                if (preg_match('/^\s*conserto\s*:\s*(.+)$/iu', $linha, $m) === 1) {
                    $linhasDoDiff[] = '+  '.trim($m[1], " `\t");
                }
            }
        }

        return new self($lista, $linhasDoDiff);
    }

    /** O diff a que o achado pertence: "entrar" (diff 1) ou "cobrar" (diff 2). */
    public static function grupo(Achado $a): string
    {
        return str_starts_with($a->nomeDoArquivo(), 'cobrar') ? 'cobrar' : 'entrar';
    }

    /** @return list<Achado> */
    public function doGrupo(string $grupo): array
    {
        return array_values(array_filter($this->achados, fn (Achado $a) => self::grupo($a) === $grupo));
    }

    public function linhaExisteNoDiff(Achado $a): bool
    {
        $nome = $a->nomeDoArquivo();
        if (self::grupo($a) === 'cobrar') {
            return in_array($nome, ['cobrar.ts', 'cobrar.test.ts'], true) && $a->linha >= 1 && $a->linha <= self::LINHAS_DO_DIFF_2;
        }

        return isset(self::LINHAS_DO_DIFF[$nome]) && $a->linha >= 1 && $a->linha <= self::LINHAS_DO_DIFF[$nome];
    }

    /** @return list<string> linhas que ficam no código depois do diff (adicionadas e de contexto), sem o sinal */
    public function linhasQueFicam(): array
    {
        $saida = [];
        foreach ($this->linhasDoDiff as $l) {
            if (preg_match('/^\s*-(?!-)/', $l) === 1) {
                continue;
            }
            $saida[] = (string) preg_replace('/^[+\s]/', '', $l, 1);
        }

        return $saida;
    }
}
