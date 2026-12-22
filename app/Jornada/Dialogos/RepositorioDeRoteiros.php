<?php

namespace App\Jornada\Dialogos;

use JsonException;

/**
 * Serve os roteiros de docs/dialogos/<id>.json. O id vem de uma lista fixa:
 * nada que chega do navegador vira caminho de arquivo.
 */
class RepositorioDeRoteiros
{
    public const IDS = ['abertura', 'viagem1', 'viagem2', 'viagem3', 'viagem4', 'viagem5', 'ponte_asm_sql', 'ponte_sql_md', 'final'];

    /** @var array<string, array<string, mixed>> */
    private array $cache = [];

    public function __construct(
        private readonly string $pasta,
        private readonly ValidadorDeRoteiro $validador = new ValidadorDeRoteiro,
    ) {}

    public function existe(string $id): bool
    {
        return in_array($id, self::IDS, true);
    }

    /**
     * Roteiro completo e validado (uso do servidor).
     *
     * @return array<string, mixed>
     *
     * @throws RoteiroInvalido
     */
    public function carregar(string $id): array
    {
        if (! $this->existe($id)) {
            throw new RoteiroInvalido("Roteiro desconhecido: {$id}");
        }
        if (isset($this->cache[$id])) {
            return $this->cache[$id];
        }

        $caminho = rtrim($this->pasta, '/')."/{$id}.json";
        if (! is_file($caminho) || ! is_readable($caminho)) {
            throw new RoteiroInvalido("Arquivo do roteiro não encontrado: {$id}.json");
        }

        try {
            $dados = json_decode((string) file_get_contents($caminho), true, 512, JSON_THROW_ON_ERROR);
        } catch (JsonException $e) {
            throw new RoteiroInvalido("JSON inválido em {$id}.json: {$e->getMessage()}", 0, $e);
        }
        if (! is_array($dados)) {
            throw new RoteiroInvalido("Formato inesperado em {$id}.json.");
        }

        $this->validador->validar($id, $dados);

        return $this->cache[$id] = $dados;
    }

    /**
     * O que o navegador recebe: sem anotações históricas (são para quem revisa)
     * e sem as notas de direção dos personagens.
     *
     * @return array<string, mixed>
     */
    public function paraNavegador(string $id): array
    {
        $roteiro = $this->carregar($id);
        unset($roteiro['anotacoes_historicas']);
        $roteiro['personagens'] = array_map(
            fn (array $p) => array_diff_key($p, array_flip(['voz', 'bordao', 'inspiracao'])),
            $roteiro['personagens'],
        );

        return $roteiro;
    }

    /** @return array<string, array<string, mixed>> nós indexados por id */
    public function nos(string $id): array
    {
        $porId = [];
        foreach ($this->carregar($id)['nos'] as $no) {
            $porId[$no['id']] = $no;
        }

        return $porId;
    }
}
