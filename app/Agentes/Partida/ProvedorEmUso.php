<?php

namespace App\Agentes\Partida;

use Laravel\Ai\AiManager;
use Throwable;

/** Provedor e modelo que a partida usa. Tudo vem de config/ai.php e config/hello.php, nada fixo no código. */
class ProvedorEmUso
{
    public function nome(): string
    {
        return (string) config('ai.default', 'groq');
    }

    public function modelo(): string
    {
        $configurado = config('hello.agentes.modelo');
        if (is_string($configurado) && $configurado !== '') {
            return $configurado;
        }

        try {
            return app(AiManager::class)->textProvider($this->nome())->defaultTextModel();
        } catch (Throwable) {
            return 'padrao';
        }
    }

    /** Sem chave configurada não há como chamar o provedor: a partida cai na gravação. */
    public function temChave(): bool
    {
        $chave = config('ai.providers.'.$this->nome().'.key');
        $semChave = ['ollama'];

        return (is_string($chave) && $chave !== '') || in_array($this->nome(), $semChave, true);
    }
}
