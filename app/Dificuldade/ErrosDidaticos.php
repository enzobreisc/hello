<?php

namespace App\Dificuldade;

/**
 * Casa a mensagem do corretor com `erros_comuns[].padrao` do arquivo da tarefa (só no Fácil).
 * `padrao` é um trecho de texto (sem diferenciar maiúsculas); `...` (ou `…`) vale por "qualquer coisa", como em
 * `O rótulo ... não foi definido`. Também aceita uma expressão `/.../i`.
 */
final class ErrosDidaticos
{
    /**
     * @param  list<array{padrao: string, sintoma: string, causa: string, como_corrigir: string}>  $erros
     * @return array{sintoma: string, causa: string, como_corrigir: string}|null
     */
    public static function casar(array $erros, ?string $mensagem): ?array
    {
        if ($mensagem === null || trim($mensagem) === '') {
            return null;
        }

        foreach ($erros as $e) {
            if (self::bate($e['padrao'], $mensagem)) {
                return ['sintoma' => $e['sintoma'], 'causa' => $e['causa'], 'como_corrigir' => $e['como_corrigir']];
            }
        }

        return null;
    }

    private static function bate(string $padrao, string $mensagem): bool
    {
        if (strlen($padrao) > 2 && $padrao[0] === '/' && preg_match('#^/(.+)/([imsu]*)$#', $padrao, $m) === 1) {
            return @preg_match('/'.str_replace('/', '\/', $m[1]).'/'.$m[2], $mensagem) === 1;
        }

        $pedacos = preg_split('/\.\.\.|…/u', $padrao) ?: [$padrao];
        if (count($pedacos) > 1) {
            $expressao = implode('.*?', array_map(fn (string $p) => preg_quote($p, '/'), $pedacos));

            return preg_match('/'.$expressao.'/isu', $mensagem) === 1;
        }

        return mb_stripos($mensagem, $padrao) !== false;
    }
}
