<?php

namespace App\Agentes\Gravacao;

use InvalidArgumentException;
use JsonException;

/** Lê e grava as execuções gravadas em `config('hello.agentes.gravacoes')` (um .json por gravação). */
class RepositorioDeGravacoes
{
    public function __construct(private readonly ?string $pasta = null) {}

    public function pasta(): string
    {
        return $this->pasta ?? (string) config('hello.agentes.gravacoes');
    }

    public function achar(string $id): ?Gravacao
    {
        if (preg_match('/^[a-z0-9][a-z0-9-]*$/', $id) !== 1) {
            return null;
        }

        $arquivo = $this->pasta().'/'.$id.'.json';

        return is_file($arquivo) ? $this->ler($arquivo) : null;
    }

    /** A gravação do agente de código (a que o jogo reproduz sem cota) para um cenário. */
    public function doCenario(string $cenario): ?Gravacao
    {
        foreach ($this->todas() as $gravacao) {
            if ($gravacao->agente === 'codigo' && $gravacao->cenario === $cenario) {
                return $gravacao;
            }
        }

        return null;
    }

    /** @return list<Gravacao> */
    public function todas(): array
    {
        $saida = [];
        foreach (glob($this->pasta().'/*.json') ?: [] as $arquivo) {
            $g = $this->ler($arquivo);
            if ($g !== null) {
                $saida[] = $g;
            }
        }

        return $saida;
    }

    public function gravar(Gravacao $gravacao): string
    {
        if (! is_dir($this->pasta())) {
            mkdir($this->pasta(), 0775, true);
        }

        $arquivo = $this->pasta().'/'.$gravacao->id.'.json';
        file_put_contents($arquivo, json_encode($gravacao->paraArray(), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)."\n");

        return $arquivo;
    }

    private function ler(string $arquivo): ?Gravacao
    {
        try {
            $dados = json_decode((string) file_get_contents($arquivo), true, 16, JSON_THROW_ON_ERROR);

            return is_array($dados) ? Gravacao::deArray($dados) : null;
        } catch (JsonException|InvalidArgumentException) {
            return null;
        }
    }
}
