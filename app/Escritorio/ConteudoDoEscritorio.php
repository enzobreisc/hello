<?php

namespace App\Escritorio;

/**
 * O escritório de uma época, já validado e montado campo a campo pelo carregador.
 * `paraNavegador()` é a única saída: campo novo no arquivo nunca chega ao navegador sem alguém decidir.
 */
final readonly class ConteudoDoEscritorio
{
    /**
     * @param  array<string, mixed>  $dados  montado por lista fixa de campos
     */
    public function __construct(
        public int $ano,
        public int $fase,
        private array $dados,
    ) {}

    /**
     * Os ids dos objetos (o que o `POST` de marcos da etapa E2 aceita).
     *
     * @return list<string>
     */
    public function idsDosObjetos(): array
    {
        return array_map(fn (array $o) => (string) $o['id'], $this->objetos());
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function objetos(): array
    {
        /** @var list<array<string, mixed>> */
        return $this->dados['objetos'];
    }

    /**
     * @return array<string, mixed>
     */
    public function paraNavegador(): array
    {
        return $this->dados;
    }
}
