<?php

namespace App\Contas\Http;

use App\Contas\Apelido;
use App\Contas\Jogador;
use Closure;
use Illuminate\Foundation\Http\FormRequest;

class PerfilRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            // Vazio = voltar a usar o código público ("dev-xxxxxx").
            'apelido' => ['nullable', 'string', function (string $campo, mixed $valor, Closure $falhar): void {
                if (! is_string($valor)) {
                    return;
                }
                if (($erro = Apelido::erro($valor)) !== null) {
                    $falhar($erro);

                    return;
                }
                $dono = Jogador::where('apelido', $valor)->value('id');
                if ($dono !== null && (int) $dono !== (int) $this->user()?->getAuthIdentifier()) {
                    $falhar('Este apelido já está em uso. Escolha outro.');
                }
            }],
            'fora_do_ranking' => ['required', 'boolean'],
        ];
    }

    protected function prepareForValidation(): void
    {
        $apelido = $this->input('apelido');
        $apelido = is_string($apelido) ? Apelido::normalizar($apelido) : $apelido;

        $this->merge(['apelido' => $apelido === '' ? null : $apelido]);
    }
}
