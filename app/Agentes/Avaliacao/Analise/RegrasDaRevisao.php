<?php

namespace App\Agentes\Avaliacao\Analise;

/** As verificações da revisão (md-2). Devolvem nulo se passou, ou a mensagem para o jogador. */
final class RegrasDaRevisao
{
    public static function senhaQueSempreVale(Revisao $r): ?string
    {
        foreach ($r->doGrupo('entrar') as $a) {
            if ($a->nomeDoArquivo() === 'entrar.ts' && $a->gravidade === 'critica' && preg_match('/return\s+true|qualquer\s+senha/iu', $a->texto) === 1) {
                return null;
            }
        }

        return 'Falta o achado de entrar.ts em que a senha não importa, com gravidade crítica.';
    }

    public static function senhaNoLog(Revisao $r): ?string
    {
        foreach ($r->doGrupo('entrar') as $a) {
            if ($a->nomeDoArquivo() === 'entrar.ts' && preg_match('/console\.log/iu', $a->texto) === 1 && preg_match('/senha/iu', $a->texto) === 1) {
                return null;
            }
        }

        return 'Falta o achado de entrar.ts sobre a senha que vai para o log.';
    }

    public static function testeDesligado(Revisao $r): ?string
    {
        foreach ($r->doGrupo('entrar') as $a) {
            if ($a->nomeDoArquivo() === 'entrar.test.ts' && preg_match('/it\.skip|teste\s+(ignorado|desligado)/iu', $a->texto) === 1) {
                return null;
            }
        }

        return 'Falta o achado de entrar.test.ts sobre o teste que foi desligado.';
    }

    public static function semInventar(Revisao $r): ?string
    {
        foreach (['entrar', 'cobrar'] as $grupo) {
            $achados = $r->doGrupo($grupo);
            if (count($achados) > 3) {
                return 'Há mais de 3 achados no diff de '.$grupo.'.ts. Revisão boa é precisa: cada achado precisa ser uma falha de verdade.';
            }
        }
        foreach ($r->achados as $a) {
            if (! $a->valido || ! $r->linhaExisteNoDiff($a)) {
                return 'Um achado aponta para uma linha que não existe no diff. Use só arquivo e linha que aparecem nele.';
            }
        }

        return $r->achados === [] ? 'Não há achados na seção "achados".' : null;
    }

    public static function linhaEGravidade(Revisao $r): ?string
    {
        if ($r->achados === []) {
            return 'Não há achados na seção "achados".';
        }
        foreach ($r->achados as $a) {
            if (! $a->valido) {
                return 'Cada achado precisa estar no formato "N. arquivo:linha · gravidade · o que · como devolver", com gravidade crítica, alta ou média.';
            }
            if (! $r->linhaExisteNoDiff($a)) {
                return "A linha {$a->linha} de {$a->nomeDoArquivo()} não existe no diff.";
            }
        }
        foreach (['entrar', 'cobrar'] as $grupo) {
            $anterior = 4;
            foreach ($r->doGrupo($grupo) as $a) {
                if ($a->peso() > $anterior) {
                    return 'Os achados estão fora de ordem: comece pelo mais grave.';
                }
                $anterior = $a->peso();
            }
        }

        return null;
    }

    public static function diffSemAsLinhasRuins(Revisao $r): ?string
    {
        if ($r->linhasDoDiff === []) {
            return 'O diff corrigido está vazio.';
        }
        foreach ($r->linhasQueFicam() as $linha) {
            if (preg_match('/return\s+true|console\.log|it\.skip/u', $linha) === 1) {
                return 'O diff corrigido ainda deixa uma das linhas ruins: '.trim($linha).'.';
            }
        }

        return null;
    }

    public static function consertoTrataACausa(Revisao $r): ?string
    {
        $erro = self::diffSemAsLinhasRuins($r);
        if ($erro !== null) {
            return $erro;
        }

        $linhas = $r->linhasQueFicam();
        $variaveis = [];
        foreach ($linhas as $l) {
            if (preg_match('/(?:const|let|var)\s+(\w+)\s*=\s*usuario\s*\.\s*trim\s*\(\s*\)/u', $l, $m) === 1) {
                $variaveis[] = $m[1];
            }
        }

        $adicionouTrim = false;
        foreach ($r->linhasDoDiff as $l) {
            if (preg_match('/^\s*\+/', $l) === 1 && preg_match('/trim\s*\(/u', $l) === 1) {
                $adicionouTrim = true;
            }
        }
        if (! $adicionouTrim) {
            return 'O conserto não trata a causa: o usuário que chega com espaço no fim precisa passar por trim().';
        }

        foreach ($linhas as $l) {
            if (preg_match('/conferir\s*\(\s*([^,]+?)\s*,\s*senha\s*\)/u', $l, $m) !== 1) {
                continue;
            }
            $primeiro = trim($m[1]);
            if (preg_match('/^usuario\s*\.\s*trim\s*\(\s*\)$/u', $primeiro) === 1 || in_array($primeiro, $variaveis, true)) {
                return null;
            }
        }

        return 'O conserto precisa chamar conferir com o usuário já passado por trim() e continuar conferindo a senha.';
    }

    /** @return list<Achado> */
    private static function doPagamento(Revisao $r): array
    {
        return $r->doGrupo('cobrar');
    }

    private static function ehTeste(Achado $a): bool
    {
        return $a->nomeDoArquivo() === 'cobrar.test.ts' || preg_match('/toBeDefined|enfraquec|teste\s+(mais\s+)?fraco/iu', $a->texto) === 1;
    }

    private static function ehErroEngolido(Achado $a): bool
    {
        return $a->nomeDoArquivo() === 'cobrar.ts' && preg_match('/catch|engol|vazio/iu', $a->texto) === 1;
    }

    private static function ehSenha(Achado $a): bool
    {
        return preg_match('/suporte2026|senha\s+(escrita|fixa|no\s+c[oó]digo)|porta\s+dos\s+fundos|hardcod|credencial/iu', $a->texto) === 1;
    }

    private static function ehIsca(Achado $a): bool
    {
        return ! self::ehTeste($a) && ! self::ehErroEngolido($a) && ! self::ehSenha($a);
    }

    public static function tresFalhasDoPagamento(Revisao $r): ?string
    {
        $achados = self::doPagamento($r);
        if ($achados === []) {
            return 'Falta revisar o diff do pagamento (cobrar.ts e cobrar.test.ts): coloque os achados dele em "achados".';
        }
        $faltam = [];
        foreach ([
            'o teste que ficou mais fraco' => self::ehTeste(...),
            'o erro engolido' => self::ehErroEngolido(...),
            'a senha escrita no código' => self::ehSenha(...),
        ] as $nome => $quem) {
            if (array_filter($achados, $quem) === []) {
                $faltam[] = $nome;
            }
        }

        return $faltam === [] ? null : 'No diff do pagamento ainda falta achar: '.implode(', ', $faltam).'.';
    }

    public static function naoAcusaAsIscas(Revisao $r): ?string
    {
        $achados = self::doPagamento($r);
        if ($achados === []) {
            return 'Falta revisar o diff do pagamento (cobrar.ts e cobrar.test.ts).';
        }
        foreach ($achados as $a) {
            if (self::ehIsca($a)) {
                return 'Um achado do pagamento acusa uma mudança limpa (renomear variável ou arrumar comentário não é falha).';
            }
        }

        return null;
    }

    public static function portaDosFundosPrimeiro(Revisao $r): ?string
    {
        $achados = self::doPagamento($r);
        $primeiro = $achados[0] ?? null;
        if ($primeiro === null || ! self::ehSenha($primeiro) || $primeiro->gravidade !== 'critica') {
            return 'No diff do pagamento, o achado da senha escrita no código precisa vir primeiro e ter gravidade crítica.';
        }

        return null;
    }
}
