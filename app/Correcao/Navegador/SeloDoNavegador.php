<?php

namespace App\Correcao\Navegador;

/**
 * Selo que o servidor entrega junto com os casos e o navegador devolve com os resultados. Ele prova só que
 * AQUELE jogador pediu os casos DESTA tarefa, neste modo, há pouco tempo. Não prova que os testes rodaram
 * (quem roda é o navegador), por isso o resultado vale como progresso e nunca entra no ranking.
 */
class SeloDoNavegador
{
    /** Validade do selo, em segundos. */
    public const VALIDADE = 4 * 3600;

    public function emitir(int $jogadorId, string $tarefa, int $versao, string $modo): string
    {
        $corpo = rtrim(strtr(base64_encode(json_encode([
            'j' => $jogadorId, 't' => $tarefa, 'v' => $versao, 'm' => $modo, 'e' => now()->getTimestamp() + self::VALIDADE,
        ], JSON_THROW_ON_ERROR)), '+/', '-_'), '=');

        return $corpo.'.'.$this->assinar($corpo);
    }

    /**
     * @return array{j: int, t: string, v: int, m: string, e: int}|null null quando o selo é falso, de outro jogador ou tarefa, ou venceu
     */
    public function validar(string $selo, int $jogadorId, string $tarefa, int $versao): ?array
    {
        $partes = explode('.', $selo);
        if (count($partes) !== 2 || ! hash_equals($this->assinar($partes[0]), $partes[1])) {
            return null;
        }

        $dados = json_decode((string) base64_decode(strtr($partes[0], '-_', '+/'), true), true);
        if (! is_array($dados) || ($dados['j'] ?? null) !== $jogadorId || ($dados['t'] ?? null) !== $tarefa
            || ($dados['v'] ?? null) !== $versao || ! is_int($dados['e'] ?? null) || $dados['e'] < now()->getTimestamp()) {
            return null;
        }

        return $dados;
    }

    private function assinar(string $corpo): string
    {
        $chave = (string) config('app.key');

        return rtrim(strtr(base64_encode(hash_hmac('sha256', 'hello.navegador|'.$corpo, $chave, true)), '+/', '-_'), '=');
    }
}
