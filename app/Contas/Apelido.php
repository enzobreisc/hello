<?php

namespace App\Contas;

use Illuminate\Support\Str;

/**
 * O nome público de um jogador no ranking. Só letras minúsculas sem acento, números, "_" e "-": nada que
 * pareça e-mail, endereço ou marca. O código público ("dev-" + 6 caracteres) é o nome de quem não escolheu um.
 */
final class Apelido
{
    public const MINIMO = 3;

    public const MAXIMO = 20;

    /** Nomes que enganariam quem lê o ranking (o jogo, a equipe, o sistema). */
    private const RESERVADOS = ['admin', 'administrador', 'hello', 'helloasm', 'sistema', 'suporte', 'moderador', 'voce', 'anonimo', 'visitante', 'jogador', 'null', 'undefined'];

    /** O que o jogador digitou, pronto para validar: sem espaços nas pontas, em minúsculas. */
    public static function normalizar(string $texto): string
    {
        return Str::lower(trim($texto));
    }

    /** Devolve a mensagem de erro (em português) ou null se o apelido serve. */
    public static function erro(string $apelido): ?string
    {
        $tamanho = mb_strlen($apelido);
        if ($tamanho < self::MINIMO || $tamanho > self::MAXIMO) {
            return 'O apelido precisa ter de '.self::MINIMO.' a '.self::MAXIMO.' caracteres.';
        }
        if (preg_match('/^[a-z0-9][a-z0-9_-]*$/', $apelido) !== 1) {
            return 'Use só letras sem acento, números, "_" e "-", começando por letra ou número.';
        }
        // A mesma mensagem neutra para reservado, código e palavrão: não ensina a contornar o filtro.
        if (in_array($apelido, self::RESERVADOS, true) || self::pareceCodigoPublico($apelido) || FiltroDeApelidos::ofensivo($apelido)) {
            return 'Este apelido não pode ser usado. Escolha outro.';
        }

        return null;
    }

    /**
     * Apelidos já gravados que o filtro barra hoje voltam ao código público ("dev-xxxxxx"). Roda na migração que
     * trouxe o filtro e no comando `apelidos:limpar`, sempre que a lista mudar.
     *
     * @return list<int> ids dos jogadores alterados
     */
    public static function limparOfensivos(bool $soListar = false): array
    {
        $ids = [];
        Jogador::whereNotNull('apelido')->select(['id', 'apelido'])->chunkById(500, function ($lote) use (&$ids) {
            foreach ($lote as $j) {
                if (FiltroDeApelidos::ofensivo((string) $j->apelido)) {
                    $ids[] = (int) $j->id;
                }
            }
        });
        if (! $soListar && $ids !== []) {
            Jogador::whereIn('id', $ids)->update(['apelido' => null]);
        }

        return $ids;
    }

    public static function pareceCodigoPublico(string $texto): bool
    {
        return preg_match('/^dev-[a-z0-9]{6}$/', $texto) === 1;
    }

    public static function gerarCodigo(): string
    {
        do {
            $codigo = 'dev-'.Str::lower(Str::random(6));
        } while (Jogador::where('codigo_publico', $codigo)->exists());

        return $codigo;
    }
}
