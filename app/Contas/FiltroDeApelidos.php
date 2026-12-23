<?php

namespace App\Contas;

use Illuminate\Support\Str;

/**
 * Palavrões e ofensas nos apelidos do ranking. A lista é curta e em português do Brasil, de propósito: pega o
 * óbvio sem virar moderação. A comparação ignora acento, caixa, separadores ("_", "-") e números usados como letra
 * (p0rr4, c4r4lh0), e letras esticadas (porrraaa vira porraa).
 *
 * Duas listas, para não barrar palavras inocentes: as longas valem em qualquer parte do apelido; as curtas só
 * quando são um pedaço inteiro dele ("cu" barra "cu" e "dev_cu", mas não "cuscuz"; "puta" não barra "computador").
 */
final class FiltroDeApelidos
{
    /** Valem dentro de qualquer apelido. */
    private const EM_QUALQUER_PARTE = [
        'caralho', 'porra', 'buceta', 'boceta', 'piroca', 'cacete', 'arrombad', 'merd', 'punheta', 'xoxota', 'xereca',
        'cuzao', 'vagabund', 'fdp', 'filhadaputa', 'filhodaputa', 'putaquepariu', 'vaisefuder', 'foder', 'fodase',
        'fodido', 'babaca', 'escroto', 'retardad', 'nazis', 'hitler', 'estupr', 'pedofil',
    ];

    /** Só quando são um pedaço inteiro do apelido (separado por "_", "-" ou pelas pontas). */
    private const PEDACO_INTEIRO = [
        'cu', 'pau', 'rola', 'pica', 'puta', 'puto', 'putas', 'bct', 'krl', 'pqp', 'vsf', 'tnc', 'corno', 'bicha', 'foda',
        'nazi', 'bosta', 'mijo', 'piru', 'xota', 'cona', 'anus', 'viado', 'otario',
    ];

    /** Números e símbolos usados como letra. */
    private const COMO_LETRA = ['0' => 'o', '1' => 'i', '3' => 'e', '4' => 'a', '5' => 's', '7' => 't', '8' => 'b', '9' => 'g', '@' => 'a', '$' => 's', '!' => 'i', '|' => 'l'];

    public static function ofensivo(string $apelido): bool
    {
        $pedacos = array_values(array_filter(array_map(self::normalizar(...), preg_split('/[_\-\s.]+/', $apelido) ?: [])));
        $inteiro = implode('', $pedacos);

        // As listas passam pela mesma normalização que o apelido.
        foreach (self::EM_QUALQUER_PARTE as $palavra) {
            if (str_contains($inteiro, self::normalizar($palavra))) {
                return true;
            }
        }
        $curtas = array_map(self::normalizar(...), self::PEDACO_INTEIRO);

        return array_intersect($pedacos, $curtas) !== [] || in_array($inteiro, $curtas, true);
    }

    /**
     * Minúsculas, sem acento, números como letras, só letras. Três ou mais letras iguais seguidas viram duas
     * ("porrraaa" vira "porraa"): juntar até uma só faria "porra" virar "pora" e barrar "corporativo".
     */
    private static function normalizar(string $texto): string
    {
        $texto = strtr(Str::lower(Str::ascii($texto)), self::COMO_LETRA);
        $texto = (string) preg_replace('/[^a-z]/', '', $texto);

        return (string) preg_replace('/(.)\1{2,}/', '$1$1', $texto);
    }
}
