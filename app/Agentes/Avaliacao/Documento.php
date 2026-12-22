<?php

namespace App\Agentes\Avaliacao;

use App\Agentes\Avaliacao\Analise\Texto;

/**
 * O texto que o jogador enviou, já limpo, e as seções dele ("## plano", "## permissões"…).
 * Nas tarefas md-1 a md-4 o arquivo é uma seção só; no md-5 são cinco.
 */
final readonly class Documento
{
    public const LIMITE = 20_000;

    /** @param array<string, string> $secoes */
    private function __construct(public string $texto, private array $secoes) {}

    public static function deTexto(string $texto): self
    {
        $texto = Texto::limpar(mb_substr($texto, 0, self::LIMITE));

        return new self($texto, Texto::secoes($texto));
    }

    /** Texto de uma seção (título sem acento, como "permissoes"); se não existir, vazio. */
    public function secao(string $nome): string
    {
        return $this->secoes[Texto::simples($nome)] ?? '';
    }

    public function temSecao(string $nome): bool
    {
        return trim($this->secao($nome)) !== '';
    }
}
