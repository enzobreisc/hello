<?php

namespace App\Correcao;

/**
 * No modo Difícil o jogador não recebe a mensagem do corretor, só a CATEGORIA do que deu errado: ela diz de que
 * lado olhar (o resultado, a execução, o tempo, o plano), sem nome, valor nem solução. A categoria sai da própria
 * mensagem já pronta, que nunca carrega dado de teste escondido.
 */
final class CategoriaDoErro
{
    public const RESULTADO = 'resultado diferente do esperado';

    public const EXECUCAO = 'erro de execução';

    public const MONTAGEM = 'o programa não foi montado';

    public const LIMITE = 'estourou o tempo ou o limite de instruções';

    public const PLANO_SEQ_SCAN = 'plano ainda com Seq Scan';

    public const PLANO = 'plano de consulta ainda não é o esperado';

    public const INCOMPLETO = 'ainda há lacunas no código';

    /** A categoria de um teste reprovado; null para um teste que passou. */
    public static function de(bool $passou, ?string $mensagem): ?string
    {
        if ($passou) {
            return null;
        }
        $m = mb_strtolower(trim((string) $mensagem));

        return match (true) {
            $m === '' => self::RESULTADO,
            str_contains($m, 'lacuna') => self::INCOMPLETO,
            str_contains($m, 'não foi montado') => self::MONTAGEM,
            str_contains($m, 'seq scan') => self::PLANO_SEQ_SCAN,
            preg_match('/\bplano\b.*(sort|índice|ordena|tabela inteira)/u', $m) === 1 => self::PLANO,
            preg_match('/instruções|demorou demais|tempo|cancelado|limite de/u', $m) === 1 => self::LIMITE,
            preg_match('/parou com erro|não pôde ser executado|falhou|sqlstate|erro de sintaxe|o banco recusou|a correção|indispon/u', $m) === 1 => self::EXECUCAO,
            default => self::RESULTADO,
        };
    }
}
