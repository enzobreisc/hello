<?php

namespace App\Agentes\Partida;

/**
 * Um evento da partida do agente, no formato único que o navegador recebe (SSE). Partida ao vivo e partida
 * reproduzida de gravação emitem exatamente os mesmos eventos. Formato em docs/agentes.md.
 */
final readonly class Evento
{
    public const INICIO = 'inicio';

    public const AVISO = 'aviso';

    public const PASSO = 'passo';

    public const FERRAMENTA = 'ferramenta';

    public const RESULTADO = 'resultado';

    public const TEXTO = 'texto';

    public const FIM = 'fim';

    public const ERRO = 'erro';

    /** @param array<string, mixed> $dados */
    public function __construct(public string $tipo, public array $dados = []) {}

    /** "event: tipo" + "data: {json}" + linha em branco, no padrão text/event-stream. */
    public function paraSse(): string
    {
        return "event: {$this->tipo}\ndata: ".json_encode($this->dados, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE)."\n\n";
    }
}
