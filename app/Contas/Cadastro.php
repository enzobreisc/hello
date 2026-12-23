<?php

namespace App\Contas;

use Illuminate\Contracts\Auth\Guard;
use Illuminate\Contracts\Auth\StatefulGuard;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

/** Criar conta: o visitante atual vira conta no mesmo registro (tentativas e progresso ficam), ou nasce uma conta nova. */
class Cadastro
{
    public const EMAIL_INDISPONIVEL = 'Não foi possível criar a conta com este e-mail. Se você já tem conta, entre.';

    public function criar(?Jogador $atual, string $nome, string $email, string $senha): Jogador
    {
        $email = Email::normalizar($email);

        if ($atual !== null && ! $atual->ehVisitante()) {
            throw ValidationException::withMessages(['email' => 'Você já está em uma conta. Saia dela antes de criar outra.']);
        }

        // A checagem prévia dá a mensagem; o índice único é a garantia contra duas criações ao mesmo tempo.
        if (Jogador::where('email', $email)->exists()) {
            throw ValidationException::withMessages(['email' => self::EMAIL_INDISPONIVEL]);
        }

        try {
            $jogador = $atual ?? new Jogador;
            $jogador->virarConta($nome, $email, $senha);
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['email' => self::EMAIL_INDISPONIVEL]);
        }

        // O cookie "lembrar" do visitante não vale mais: um novo, atrelado à conta, é emitido no login.
        $jogador->forceFill(['remember_token' => null])->save();

        /** @var Guard&StatefulGuard $guard */
        $guard = Auth::guard();
        $guard->login($jogador, remember: true);

        return $jogador;
    }
}
