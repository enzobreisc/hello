<?php

namespace App\Contas;

use Illuminate\Cache\RateLimiter;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

/**
 * Confere e-mail e senha com limite de tentativas e sem revelar se o e-mail existe: a mensagem, o
 * tempo de resposta (aproximadamente) e o bloqueio são os mesmos para e-mail desconhecido e senha errada.
 */
class Entrada
{
    public const ERRO_GENERICO = 'E-mail ou senha incorretos.';

    /** Erros por e-mail e IP, e por IP sozinho (quem varre muitos e-mails), dentro de DECAIMENTO segundos. */
    public const LIMITE_POR_EMAIL_E_IP = 5;

    public const LIMITE_POR_IP = 30;

    public const DECAIMENTO = 900;

    /** Hash bcrypt (custo 12) de uma senha sem dono: gasta o mesmo tempo quando o e-mail não existe. */
    private const HASH_FALSO = '$2y$12$Ug7Z/QoSHbzGUS5lTYZQruuVd9amaiUli.9S2jUp50Dp5qjB2vzxC';

    public function __construct(private readonly RateLimiter $limitador) {}

    public function autenticar(string $email, string $senha, string $ip): Jogador
    {
        $email = Email::normalizar($email);
        $chaveEmail = $this->chaveEmailEIp($email, $ip);
        $chaveIp = $this->chaveIp($ip);

        $bloqueado = $this->limitador->tooManyAttempts($chaveEmail, self::LIMITE_POR_EMAIL_E_IP)
            ? $chaveEmail
            : ($this->limitador->tooManyAttempts($chaveIp, self::LIMITE_POR_IP) ? $chaveIp : null);
        if ($bloqueado !== null) {
            $segundos = $this->limitador->availableIn($bloqueado);
            throw ValidationException::withMessages([
                'email' => "Muitas tentativas de entrar. Espere {$segundos} segundos e tente de novo.",
            ]);
        }

        $conta = $email === '' ? null : Jogador::where('email', $email)->first();
        if ($conta === null) {
            // Gasta o mesmo tempo de uma senha conferida de verdade.
            Hash::check($senha, self::HASH_FALSO);
        }

        if ($conta === null || $conta->password === null || ! Hash::check($senha, $conta->password)) {
            $this->limitador->hit($chaveEmail, self::DECAIMENTO);
            $this->limitador->hit($chaveIp, self::DECAIMENTO);

            throw ValidationException::withMessages(['email' => self::ERRO_GENERICO]);
        }

        $this->limitador->clear($chaveEmail);

        return $conta;
    }

    private function chaveEmailEIp(string $email, string $ip): string
    {
        return 'entrar:email-ip:'.sha1($email.'|'.$ip);
    }

    private function chaveIp(string $ip): string
    {
        return 'entrar:ip:'.sha1($ip);
    }
}
