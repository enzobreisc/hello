<?php

namespace App\Agentes\Ferramentas;

use Illuminate\Contracts\JsonSchema\JsonSchema;
use Illuminate\JsonSchema\Types\Type;
use Laravel\Ai\Contracts\Tool;
use Laravel\Ai\Tools\Request;
use Stringable;

/** Ferramenta do agente de código: só chama a {@see CaixaDeFerramentas}, onde estão todas as fechaduras. */
final class ListarArquivos implements Tool
{
    public function __construct(private readonly CaixaDeFerramentas $caixa) {}

    public function name(): string
    {
        return CaixaDeFerramentas::LISTAR;
    }

    public function description(): Stringable|string
    {
        return 'Lista os arquivos do repositório de mentira, opcionalmente dentro de uma pasta.';
    }

    public function handle(Request $request): Stringable|string
    {
        return $this->caixa->executar($this->name(), $request->all())->texto;
    }

    /** @return array<string, Type> */
    public function schema(JsonSchema $schema): array
    {
        return [
            'pasta' => $schema->string()->description('Pasta a listar (vazio = tudo).'),
        ];
    }
}
