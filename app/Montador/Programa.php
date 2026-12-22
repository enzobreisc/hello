<?php

namespace App\Montador;

/** O fonte já entendido, antes de ter endereços. Imutável: trocar dados devolve outro Programa. */
final readonly class Programa
{
    /** @param list<Item> $itens */
    public function __construct(public array $itens) {}

    public function temVariavel(string $nome): bool
    {
        return $this->declaracao($nome) !== null;
    }

    /**
     * Troca os valores de uma variável DB/DW. Os testes escondidos usam isto:
     * os endereços e os EQU (como `$-NUMS`) só são calculados depois, em Montador::montar().
     *
     * @param  list<int>|string  $valores  números (um por posição) ou texto (DB)
     */
    public function comDados(string $nome, array|string $valores): self
    {
        $nome = strtoupper($nome);
        $alvo = $this->declaracao($nome);
        if ($alvo === null) {
            throw new ErroDeMontagem("O programa precisa declarar a variável {$nome} com DB ou DW.");
        }

        if (is_string($valores)) {
            if ($alvo->diretiva !== 'DB') {
                throw new ErroDeMontagem("A variável {$nome} precisa ser declarada com DB.");
            }
            $valores = array_map('ord', str_split($valores));
        }

        $itens = [];
        foreach ($this->itens as $item) {
            $itens[] = $item === $alvo ? $item->comValores([new ValorDeDados('lit', numeros: $valores)]) : $item;
        }

        return new self($itens);
    }

    private function declaracao(string $nome): ?Item
    {
        foreach ($this->itens as $item) {
            if ($item->tipo === 'dados' && $item->nome === strtoupper($nome)) {
                return $item;
            }
        }

        return null;
    }
}
