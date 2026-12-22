<?php

namespace App\Agentes\Gravacao;

use App\Agentes\Ferramentas\ResultadoDeFerramenta;

/**
 * O que saiu de reproduzir uma gravação ou um roteiro pela caixa de ferramentas.
 *
 * @phpstan-type PassoExecutado array{n: int, texto: string, tokens_entrada: int, tokens_saida: int, chamadas: list<ResultadoDeFerramenta>}
 */
final readonly class Execucao
{
    public const CONCLUIDA = 'concluída';

    public const LIMITE_DE_PASSOS = 'limite de passos';

    public const LIMITE_DE_TOKENS = 'limite de tokens';

    public const REPETICAO = 'repetição';

    /**
     * @param  list<PassoExecutado>  $passos
     * @param  list<string>  $avisos  recados a quem coordena ("repetição")
     */
    public function __construct(
        public array $passos,
        public string $estado,
        public string $relato,
        public int $tokens,
        public array $avisos = [],
    ) {}

    public function passoFinal(): int
    {
        return count($this->passos);
    }

    /** @return list<ResultadoDeFerramenta> */
    public function chamadas(): array
    {
        return array_merge(...array_map(fn (array $p) => $p['chamadas'], $this->passos)) ?: [];
    }
}
