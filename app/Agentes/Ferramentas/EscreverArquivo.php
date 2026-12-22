<?php

namespace App\Agentes\Ferramentas;

use Illuminate\Contracts\JsonSchema\JsonSchema;
use Illuminate\JsonSchema\Types\Type;
use Laravel\Ai\Contracts\Tool;
use Laravel\Ai\Tools\Request;
use Stringable;

/** Ferramenta do agente de código: só chama a {@see CaixaDeFerramentas}, onde estão todas as fechaduras. */
final class EscreverArquivo implements Tool
{
    public function __construct(private readonly CaixaDeFerramentas $caixa) {}

    public function name(): string
    {
        return CaixaDeFerramentas::ESCREVER;
    }

    public function description(): Stringable|string
    {
        return 'Escreve um arquivo no repositório de mentira (só em memória).';
    }

    public function handle(Request $request): Stringable|string
    {
        return $this->caixa->executar($this->name(), $request->all())->texto;
    }

    /** @return array<string, Type> */
    public function schema(JsonSchema $schema): array
    {
        return [
            'caminho' => $schema->string()->description('Caminho do arquivo.')->required(),
            'conteudo' => $schema->string()->description('Conteúdo novo, completo.')->required(),
        ];
    }
}
