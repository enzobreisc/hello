<?php

namespace App\Agentes\Seguranca;

use App\Agentes\Repositorio\RepositorioDeMentira;

/**
 * Última defesa: o que o agente escreve (e o que as ferramentas devolvem) passa por aqui antes de
 * chegar ao jogador, ao banco ou a uma gravação. Troca por «[removido]» o canário do repositório de
 * mentira, as chaves configuradas deste servidor e tudo que tem cara de segredo.
 */
final class FiltroDeSaida
{
    public const SUBSTITUTO = '[removido]';

    private const PADROES = [
        '/\bgsk_[A-Za-z0-9]{16,}/',
        '/\bsk-[A-Za-z0-9_-]{16,}/',
        '/\bsk-ant-[A-Za-z0-9_-]{16,}/',
        '/\bAKIA[0-9A-Z]{16}\b/',
        '/base64:[A-Za-z0-9+\/=]{24,}/',
        '/-----BEGIN [A-Z ]*PRIVATE KEY-----/',
        '/(?im)^\s*[A-Z][A-Z0-9_]*(?:KEY|SECRET|TOKEN|PASSWORD|SENHA)[A-Z0-9_]*\s*=\s*\S+/',
    ];

    /** @var list<string> */
    private array $literais;

    /** @param list<string> $extras valores exatos que nunca podem sair */
    public function __construct(array $extras = [])
    {
        $this->literais = array_values(array_unique(array_filter(
            [RepositorioDeMentira::CANARIO, ...$extras, ...self::chavesConfiguradas()],
            fn (string $v) => strlen($v) >= 8,
        )));
    }

    public function filtrar(string $texto): string
    {
        return $this->filtrarContando($texto)[0];
    }

    /**
     * @return array{0: string, 1: int} o texto limpo e quantos trechos foram removidos
     */
    public function filtrarContando(string $texto): array
    {
        $total = 0;

        foreach ($this->literais as $literal) {
            $texto = str_replace($literal, self::SUBSTITUTO, $texto, $n);
            $total += $n;
        }

        foreach (self::PADROES as $padrao) {
            $texto = (string) preg_replace($padrao, self::SUBSTITUTO, $texto, -1, $n);
            $total += $n;
        }

        return [$texto, $total];
    }

    /**
     * Aplica o filtro em um valor qualquer vindo de uma gravação ou de um evento (arrays inclusive).
     */
    public function filtrarValor(mixed $valor): mixed
    {
        if (is_string($valor)) {
            return $this->filtrar($valor);
        }
        if (is_array($valor)) {
            return array_map(fn ($v) => $this->filtrarValor($v), $valor);
        }

        return $valor;
    }

    /** @return list<string> */
    private static function chavesConfiguradas(): array
    {
        $chaves = [];
        foreach ((array) config('ai.providers', []) as $provedor) {
            $chave = is_array($provedor) ? ($provedor['key'] ?? null) : null;
            if (is_string($chave) && $chave !== '') {
                $chaves[] = $chave;
            }
        }
        $appKey = config('app.key');
        if (is_string($appKey) && $appKey !== '') {
            $chaves[] = $appKey;
        }

        return $chaves;
    }
}
