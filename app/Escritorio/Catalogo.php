<?php

namespace App\Escritorio;

/**
 * A lista fixa dos escritórios: o ano de cada fase e os ids de objeto que o POST de marcos aceita (lista em config, nunca do cliente). É a única fonte do que o carregador pode abrir, então um ano
 * ou uma fase vindos de fora nunca viram caminho de arquivo.
 */
final class Catalogo
{
    /** @var array<int, int> fase => ano */
    public const ANO_DA_FASE = [1 => 1985, 2 => 1989, 3 => 2000, 4 => 2005, 5 => 2015, 6 => 2026];

    /** Tipos de ponto (docs/v2/escritorios/_modelo-de-interacao.md). */
    public const TIPOS = ['editor', 'canal', 'npc', 'guia', 'saida', 'calendario', 'lembranca', 'segredo', 'passeio', 'porta', 'pordentro'];

    /** Os estados que `some_quando` e `so_quando` aceitam: o mesmo que a arte da época usa para trocar de cenário. */
    public const ESTADOS_DE_VISIBILIDADE = ['porta_aberta', 'porta_trancada'];

    /** Quanto o dev pode encolher na cena (`dev.escala`): menos que isso ele vira um ponto. */
    public const ESCALA_MINIMA_DO_DEV = 0.5;

    /** Os tipos que podem sumir por estado: o resto (editor, porta, calendário, lembrança, canal, NPC...) é peça do jogo. */
    public const TIPOS_QUE_SOMEM = ['segredo', 'guia', 'saida'];

    /** Como a lembrança aparece: `folha` (frente e verso, como o caderno de 1985) ou `peca` (um objeto só, com legenda). */
    public const FORMATOS_DA_LEMBRANCA = ['folha', 'peca'];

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

    /** Forma de um id válido: minúsculas, números e hífen. Barra, ponto, nulo e texto longo nunca passam. */
    public const FORMA = '/^[a-z0-9-]{1,40}$/D';

    /** @return list<string> */
    public static function de(int $fase): array
    {
        $ids = config('hello.escritorio_objetos')[$fase] ?? [];

        return array_values(array_filter(
            is_array($ids) ? $ids : [],
            fn ($id) => is_string($id) && preg_match(self::FORMA, $id) === 1,
        ));
    }

    public static function tem(int $fase): bool
    {
        return self::de($fase) !== [];
    }

    public static function contem(int $fase, string $objeto): bool
    {
        return in_array($objeto, self::de($fase), true);
    }
}
