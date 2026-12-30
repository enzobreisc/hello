<?php

namespace App\Escritorio;

/**
 * A lista fixa dos escritórios: o ano de cada fase. É a única fonte do que o carregador pode abrir, então um ano
 * ou uma fase vindos de fora nunca viram caminho de arquivo.
 */
final class Catalogo
{
    /** @var array<int, int> fase => ano */
    public const ANO_DA_FASE = [1 => 1985, 2 => 1989, 3 => 2000, 4 => 2005, 5 => 2015, 6 => 2026];

    /** Tipos de ponto (docs/v2/escritorios/_modelo-de-interacao.md). */
    public const TIPOS = ['editor', 'canal', 'npc', 'guia', 'saida', 'calendario', 'lembranca', 'segredo', 'passeio', 'porta'];

    /** Canais que as mensagens usam (resources/js/canais/tipos.ts). */
    public const CANAIS = ['memorando', 'bilhete', 'telefone', 'fax', 'bbs', 'listagem', 'email', 'mensageiro', 'irc', 'quadro', 'chat', 'celular', 'alerta'];

    /** @return list<int> */
    public static function anos(): array
    {
        return array_values(self::ANO_DA_FASE);
    }

    public static function anoDaFase(int $fase): ?int
    {
        return self::ANO_DA_FASE[$fase] ?? null;
    }

    public static function faseDoAno(int $ano): ?int
    {
        $fase = array_search($ano, self::ANO_DA_FASE, true);

        return $fase === false ? null : $fase;
    }
}
