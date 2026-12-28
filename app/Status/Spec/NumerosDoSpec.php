<?php

namespace App\Status\Spec;

use Throwable;

/**
 * Os números do rodapé de /spec (testes PHP, testes do front e checagens sem erro), gravados por `spec:numeros`
 * em public/spec-numeros.json. Nada disso fica fixo no código: se o arquivo não existe ou está torto, a folha
 * sai sem o rodapé.
 */
final class NumerosDoSpec
{
    public const ARQUIVO = 'spec-numeros.json';

    public const CHAVES = ['testes_php', 'testes_front', 'checagens'];

    public function __construct(private readonly ?string $caminho = null) {}

    public function caminho(): string
    {
        return $this->caminho ?? public_path(self::ARQUIVO);
    }

    /** @return array{testes_php?: int, testes_front?: int, checagens?: int}|null */
    public function ler(): ?array
    {
        try {
            if (! is_file($this->caminho())) {
                return null;
            }

            $dados = json_decode((string) file_get_contents($this->caminho()), true, 8, JSON_THROW_ON_ERROR);
        } catch (Throwable) {
            return null;
        }

        if (! is_array($dados)) {
            return null;
        }

        $numeros = [];
        foreach (self::CHAVES as $chave) {
            if (isset($dados[$chave]) && is_int($dados[$chave]) && $dados[$chave] >= 0) {
                $numeros[$chave] = $dados[$chave];
            }
        }

        // Zero testes não é uma medição: é o que sai quando a imagem não tem a pasta tests/ (ver .dockerignore).
        // A folha então esconde a conta em vez de mostrar um 0 que parece verdadeiro.
        foreach (['testes_php', 'testes_front'] as $chave) {
            if (($numeros[$chave] ?? null) === 0) {
                unset($numeros[$chave]);
            }
        }

        return $numeros === [] ? null : $numeros;
    }

    /** @param array{testes_php?: int, testes_front?: int, checagens?: int} $numeros */
    public function gravar(array $numeros): void
    {
        $limpos = array_intersect_key($numeros, array_flip(self::CHAVES));
        file_put_contents(
            $this->caminho(),
            json_encode($limpos + ['gerado_em' => now()->toIso8601String()], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)."\n",
        );
    }
}
