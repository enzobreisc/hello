<?php

namespace App\Montador;

/**
 * O resultado de uma rodada da Maquina: como terminou e o estado final.
 *
 * status: 'concluido', 'interrompido' (passou do limite de instruções) ou 'erro'.
 * encerramento (só se concluído): 'int21_4c', 'fim_do_codigo' ou 'retorno_da_rotina'.
 */
final readonly class Execucao
{
    /**
     * @param  array<string, int>  $registradores
     * @param  array<string, int>  $flags
     * @param  list<string>  $chamadas  rótulos dos CALL, na ordem em que rodaram
     */
    public function __construct(
        public string $status,
        public ?string $encerramento,
        public ?ErroDoMontador $erro,
        public int $instrucoes,
        public string $saida,
        public array $registradores,
        public array $flags,
        public string $memoria,
        public int $profundidadeDaPilha,
        public array $chamadas,
        public Traco $traco,
        public Imagem $imagem,
    ) {}

    public function concluiu(): bool
    {
        return $this->status === 'concluido';
    }

    /** Um registrador de 16 bits ou uma metade de 8 bits (AL, AH, BL...). */
    public function reg(string $nome): int
    {
        if (isset($this->registradores[$nome])) {
            return $this->registradores[$nome];
        }
        if (strlen($nome) === 2 && in_array($nome[1], ['L', 'H'], true) && isset($this->registradores[$nome[0].'X'])) {
            $palavra = $this->registradores[$nome[0].'X'];

            return $nome[1] === 'L' ? $palavra & 0xFF : $palavra >> 8;
        }

        return 0;
    }

    public function byte(int $endereco): int
    {
        return ord($this->memoria[$endereco & 0xFFFF]);
    }

    public function palavra(int $endereco): int
    {
        return $this->byte($endereco) | ($this->byte($endereco + 1) << 8);
    }

    public function bytes(int $endereco, int $quantidade): string
    {
        return substr($this->memoria, $endereco, $quantidade);
    }

    public function enderecoDe(string $variavel): ?int
    {
        return $this->imagem->variaveis[strtoupper($variavel)]['endereco'] ?? null;
    }

    public function tamanhoDe(string $variavel): ?int
    {
        return $this->imagem->variaveis[strtoupper($variavel)]['bytes'] ?? null;
    }
}
