<?php

namespace App\Correcao\Navegador;

/**
 * Os casos executáveis de uma tarefa que roda no navegador e as restrições do Difícil que o executor mede.
 * Na versão 2 os testes rodam no navegador, então NÃO são secretos: ver docs/v2-navegador.md.
 */
class PacoteDeCasos
{
    public function __construct(private readonly string $pastaDeCasos, private readonly string $pastaDeDificuldade) {}

    public static function daConfig(): self
    {
        return new self(__DIR__.'/casos', (string) config('hello.dificuldade.pasta'));
    }

    /** O texto JavaScript dos casos; null quando a tarefa não tem casos. O id é conferido antes de virar caminho. */
    public function casos(string $tarefa): ?string
    {
        if (! preg_match('/^[a-z]+-[0-9]+$/', $tarefa)) {
            return null;
        }
        $caminho = $this->pastaDeCasos.'/'.$tarefa.'.js';

        return is_file($caminho) ? (string) file_get_contents($caminho) : null;
    }

    /**
     * `dificil.restricoes.js` do arquivo de dificuldade, só com chaves e valores conhecidos (número ou lista de textos).
     *
     * @return array<string, int|list<string>>|null
     */
    public function restricoesJs(string $tarefa): ?array
    {
        if (! preg_match('/^[a-z]+-[0-9]+$/', $tarefa)) {
            return null;
        }
        $caminho = $this->pastaDeDificuldade.'/'.$tarefa.'.json';
        $json = is_file($caminho) ? json_decode((string) file_get_contents($caminho), true) : null;
        $bruto = is_array($json) ? ($json['dificil']['restricoes']['js'] ?? null) : null;
        if (! is_array($bruto)) {
            return null;
        }

        $saida = [];
        foreach ($bruto as $chave => $valor) {
            if (! is_string($chave) || ! preg_match('/^[a-z_]+$/', $chave)) {
                continue;
            }
            if (is_int($valor) && $valor >= 0) {
                $saida[$chave] = $valor;
            } elseif (is_array($valor) && array_is_list($valor) && collect($valor)->every(fn ($v) => is_string($v) && strlen($v) <= 40)) {
                $saida[$chave] = $valor;
            }
        }

        return $saida === [] ? null : $saida;
    }
}
