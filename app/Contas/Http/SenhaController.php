<?php

namespace App\Contas\Http;

use App\Contas\Email;
use App\Contas\RecuperacaoDeSenha;
use Illuminate\Cache\RateLimiter;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

use function Illuminate\Support\defer;

/** "Esqueci a senha" e "Nova senha". Ver docs/contas.md. */
class SenhaController
{
    /** Pedidos por IP em 15 minutos: passou disso, erro no campo (não depende de a conta existir). */
    public const LIMITE_POR_IP = 5;

    /** E-mails por endereço em uma hora: passou disso, a resposta é a mesma, mas nada é enviado. */
    public const LIMITE_POR_EMAIL = 3;

    public const AVISO_DO_PEDIDO = 'Se houver uma conta com este e-mail, mandamos um link para trocar a senha. Ele vale 30 minutos e serve uma vez. Confira também a caixa de spam.';

    public function esqueci(): Response
    {
        return Inertia::render('conta/EsqueciASenha');
    }

    public function pedir(Request $request, RateLimiter $limitador, RecuperacaoDeSenha $recuperacao): RedirectResponse
    {
        $email = Email::normalizar((string) $request->validate(
            ['email' => ['required', 'string', 'max:190', 'email:rfc']],
            ['email.required' => 'Digite o seu e-mail.', 'email.email' => 'Esse e-mail não parece válido.'],
        )['email']);

        $chaveIp = 'senha-ip:'.$request->ip();
        if ($limitador->tooManyAttempts($chaveIp, self::LIMITE_POR_IP)) {
            $minutos = (int) ceil($limitador->availableIn($chaveIp) / 60);

            // Como o limite do login do Laravel: erro no campo (302), que o Inertia mostra embaixo do e-mail.
            throw ValidationException::withMessages(['email' => "Muitos pedidos deste aparelho. Tente de novo em {$minutos} min."]);
        }
        $limitador->hit($chaveIp, 15 * 60);

        $chaveEmail = 'senha-email:'.hash('sha256', $email);
        if (! $limitador->tooManyAttempts($chaveEmail, self::LIMITE_POR_EMAIL)) {
            $limitador->hit($chaveEmail, 60 * 60);
            // Depois da resposta: o tempo de resposta não muda se a conta existe e o e-mail sai.
            defer(function () use ($recuperacao, $email) {
                $recuperacao->limparVencidos();
                $recuperacao->pedir($email);
            });
        }

        return redirect('/senha/esqueci')->with('aviso', self::AVISO_DO_PEDIDO);
    }

    public function nova(string $token, RecuperacaoDeSenha $recuperacao): Response
    {
        return Inertia::render('conta/NovaSenha', [
            'token' => $token,
            'valido' => $recuperacao->valido($token),
        ]);
    }

    public function redefinir(Request $request, RecuperacaoDeSenha $recuperacao): RedirectResponse
    {
        $dados = $request->validate([
            'token' => ['required', 'string', 'max:100'],
            'password' => ['required', 'string', Password::min(8)->max(72)],
            'password_confirmation' => ['required', 'string', 'same:password'],
        ], [
            'password.required' => 'Escolha uma senha.',
            'password_confirmation.required' => 'Repita a senha.',
            'password_confirmation.same' => 'As duas senhas precisam ser iguais.',
            'password.min' => 'A senha precisa ter pelo menos 8 caracteres.',
            'password.max' => 'A senha pode ter no máximo 72 caracteres.',
        ]);

        if ($recuperacao->redefinir((string) $dados['token'], (string) $dados['password']) === null) {
            return back()->withErrors(['token' => 'Este link venceu ou já foi usado. Peça outro em "Esqueci a senha".']);
        }

        // Quem estava logado neste navegador sai: a senha nova vale para entrar de novo.
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/entrar')->with('aviso', 'Senha trocada. Entre com a senha nova.');
    }
}
