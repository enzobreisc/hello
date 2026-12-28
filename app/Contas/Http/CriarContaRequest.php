<?php

namespace App\Contas\Http;

use App\Contas\Email;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Password;

class CriarContaRequest extends FormRequest
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'nome' => ['required', 'string', 'min:2', 'max:60'],
            'email' => ['required', 'string', 'email:rfc', 'max:190'],
            // 72: o bcrypt ignora o que passa disso, então é melhor recusar do que cortar em silêncio.
            'password' => ['required', 'string', Password::min(8)->max(72)],
            // Em campo próprio (não `confirmed`): o erro de senhas diferentes marca "Repita a senha", não "Senha".
            'password_confirmation' => ['required', 'string', 'same:password'],
        ];
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'nome' => is_string($this->input('nome')) ? trim($this->input('nome')) : $this->input('nome'),
            'email' => is_string($this->input('email')) ? Email::normalizar($this->input('email')) : $this->input('email'),
        ]);
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'nome.required' => 'Escolha um nome.',
            'nome.min' => 'O nome precisa ter pelo menos 2 letras.',
            'nome.max' => 'O nome pode ter no máximo 60 caracteres.',
            'email.required' => 'Digite o seu e-mail.',
            'email.email' => 'Esse e-mail não parece válido.',
            'email.max' => 'O e-mail pode ter no máximo 190 caracteres.',
            'password.required' => 'Escolha uma senha.',
            'password_confirmation.required' => 'Repita a senha.',
            'password_confirmation.same' => 'As duas senhas precisam ser iguais.',
            'password.min' => 'A senha precisa ter pelo menos 8 caracteres.',
            'password.max' => 'A senha pode ter no máximo 72 caracteres.',
        ];
    }
}
