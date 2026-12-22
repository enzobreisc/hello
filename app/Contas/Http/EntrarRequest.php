<?php

namespace App\Contas\Http;

use Illuminate\Foundation\Http\FormRequest;

class EntrarRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'email' => ['required', 'string', 'max:190'],
            'password' => ['required', 'string', 'max:200'],
            'lembrar' => ['sometimes', 'boolean'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'email.required' => 'Digite o seu e-mail.',
            'password.required' => 'Digite a sua senha.',
        ];
    }
}
