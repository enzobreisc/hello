<?php

namespace App\Jornada\Mensagens;

use JsonException;

/** Lê e valida `docs/mensagens/<id>.json`. Arquivo ausente ou quebrado vira `null`, e a fase segue com o enunciado. */
class CarregadorDeMensagens
{
    /** @var array<string, list<array<string, mixed>>|null> */
    private array $lidos = [];

    public function __construct(
        private readonly ?string $pasta = null,
        private readonly ValidadorDeMensagens $validador = new ValidadorDeMensagens,
    ) {}

    /** @return list<array<string, mixed>>|null */
    public function arquivo(string $id): ?array
    {
        if (! preg_match('/^[a-z0-9_-]{1,40}$/i', $id)) {
            return null;
        }

        return $this->lidos[$id] ??= $this->ler($id);
    }

    /**
     * A conversa de uma tarefa (`asm-1`), da abertura ou de uma ponte (`ponte_asm_sql`, que vive em `pontes.json`).
     *
     * @return list<array<string, mixed>>|null
     */
    public function conversa(string $id): ?array
    {
        $arquivo = str_starts_with($id, 'ponte_') ? 'pontes' : $id;
        $lista = $this->arquivo($arquivo);
        if ($lista === null) {
            return null;
        }
        $da = array_values(array_filter($lista, fn (array $m) => $m['tarefa'] === $id));

        return $da === [] ? null : $da;
    }

    /** @return list<array<string, mixed>>|null */
    private function ler(string $id): ?array
    {
        $caminho = rtrim($this->pasta ?? (string) config('hello.mensagens.pasta'), '/')."/{$id}.json";
        if (! is_file($caminho)) {
            return null;
        }

        try {
            $json = json_decode((string) file_get_contents($caminho), true, 32, JSON_THROW_ON_ERROR);

            return $this->validador->validar($json, "{$id}.json");
        } catch (JsonException|MensagensInvalidas $e) {
            report($e);

            return null;
        }
    }
}
