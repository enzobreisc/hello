<?php

namespace App\BancoDescartavel;

use RuntimeException;
use Symfony\Component\Process\PhpExecutableFinder;

/**
 * A segunda conexão. O jogador pode mudar o próprio statement_timeout com SET (até para 0), então
 * quem impõe o limite é um processo à parte, logado como administrador, que a cada 50 ms olha as
 * sessões do role da tentativa: cancela o comando que passou do tempo, encerra a sessão se ele
 * insistir, e encerra tudo quando passa o tempo total ou o esquema passa do tamanho máximo.
 */
final class Vigia
{
    /** @var list<array<string, mixed>> */
    private array $eventos = [];

    private string $sobra = '';

    /**
     * @param  resource  $processo
     * @param  resource  $entrada
     * @param  resource  $saida
     */
    private function __construct(private $processo, private $entrada, private $saida) {}

    private bool $entradaFechada = false;

    public static function iniciar(Servidor $servidor, Esquema $esquema, int $totalMs): self
    {
        $limites = $esquema->limites();
        $admin = $servidor->credenciaisDeAdmin();
        $config = [...$servidor->destino(), ...$admin, 'papel' => $esquema->papel, 'esquema' => $esquema->nome,
            'tempo_ms' => $limites->tempoMs, 'ocioso_ms' => $limites->ociosoMs, 'total_ms' => $totalMs,
            'tamanho_max' => $limites->tamanhoMaximoEsquema];

        $vigia = self::abrir('vigia', $config);
        if (! $vigia->esperarPronto(5.0)) {
            $vigia->parar();

            throw new RuntimeException('O vigia do banco descartável não iniciou.');
        }

        return $vigia;
    }

    /** @param array<string, mixed> $config */
    public static function abrir(string $modo, array $config): self
    {
        $php = (new PhpExecutableFinder)->find(false);
        if ($php === false) {
            throw new RuntimeException('Não achei o executável do PHP para o processo auxiliar.');
        }
        // proc_open direto: a largada de cada conexão precisa chegar na hora, sem depender de quem consulta o processo.
        $processo = proc_open([$php, __DIR__.'/trabalhador.php', $modo], [0 => ['pipe', 'r'], 1 => ['pipe', 'w'], 2 => ['file', '/dev/null', 'w']], $pipes);
        if (! is_resource($processo)) {
            throw new RuntimeException('Não consegui abrir o processo auxiliar do banco descartável.');
        }
        fwrite($pipes[0], json_encode($config, JSON_THROW_ON_ERROR)."\n");
        fflush($pipes[0]);
        stream_set_blocking($pipes[1], false);
        $entrada = $pipes[0];
        $saida = $pipes[1];

        return new self($processo, $entrada, $saida);
    }

    public function enviar(string $linha): void
    {
        if (! $this->entradaFechada) {
            @fwrite($this->entrada, $linha."\n");
            @fflush($this->entrada);
        }
    }

    public function esperarPronto(float $segundos): bool
    {
        $limite = microtime(true) + $segundos;
        while (microtime(true) < $limite) {
            foreach ($this->novasLinhas() as $dado) {
                if (($dado['pronto'] ?? false) === true) {
                    return true;
                }
                if (isset($dado['erro'])) {
                    return false;
                }
            }
            if (! $this->rodando()) {
                return false;
            }
            usleep(10_000);
        }

        return false;
    }

    /**
     * Espera a próxima linha com a chave dada (ou null no tempo esgotado).
     *
     * @return array<string, mixed>|null
     */
    public function esperarLinha(string $chave, float $segundos): ?array
    {
        $limite = microtime(true) + $segundos;
        do {
            foreach ($this->eventos as $dado) {
                if (array_key_exists($chave, $dado)) {
                    return $dado;
                }
            }
            $this->novasLinhas();
            foreach ($this->eventos as $dado) {
                if (array_key_exists($chave, $dado)) {
                    return $dado;
                }
            }
            usleep(10_000);
        } while (microtime(true) < $limite && $this->rodando());
        $this->novasLinhas();
        foreach ($this->eventos as $dado) {
            if (array_key_exists($chave, $dado)) {
                return $dado;
            }
        }

        return null;
    }

    /** O vigia cancelou ou encerrou alguma coisa até agora? */
    public function acionou(): bool
    {
        $this->novasLinhas();
        foreach ($this->eventos as $dado) {
            if (isset($dado['evento'])) {
                return true;
            }
        }

        return false;
    }

    /** @return list<string> */
    public function eventos(): array
    {
        $this->novasLinhas();

        return array_values(array_map(fn (array $d) => (string) $d['evento'], array_filter($this->eventos, fn (array $d) => isset($d['evento']))));
    }

    public function parar(): void
    {
        if (! $this->entradaFechada) {
            $this->entradaFechada = true;
            @fclose($this->entrada);
        }
        $limite = microtime(true) + 1.0;
        while ($this->rodando() && microtime(true) < $limite) {
            usleep(10_000);
        }
        if ($this->rodando()) {
            proc_terminate($this->processo, 9);
        }
        $this->novasLinhas();
        @fclose($this->saida);
        proc_close($this->processo);
    }

    public function terminou(): bool
    {
        return ! $this->rodando();
    }

    private function rodando(): bool
    {
        return proc_get_status($this->processo)['running'];
    }

    /** @return list<array<string, mixed>> */
    private function novasLinhas(): array
    {
        $lido = @stream_get_contents($this->saida);
        $this->sobra .= $lido === false ? '' : $lido;
        $novas = [];
        while (($pos = strpos($this->sobra, "\n")) !== false) {
            $texto = substr($this->sobra, 0, $pos);
            $this->sobra = substr($this->sobra, $pos + 1);
            $dado = json_decode($texto, true);
            if (is_array($dado)) {
                $this->eventos[] = $dado;
                $novas[] = $dado;
            }
        }

        return $novas;
    }
}
