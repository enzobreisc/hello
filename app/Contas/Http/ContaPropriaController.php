<?php

namespace App\Contas\Http;

use App\Contas\Jogador;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

/**
 * Trocar a senha e excluir a própria conta. Só conta (visitante sai pelo "apagar" de /sair), só a do jogador da
 * sessão (nunca um id do pedido) e sempre com a senha atual: sessão roubada não basta para trancar ou apagar a conta.
 * O apelido se troca em PUT /perfil.
 */
class ContaPropriaController
{
    public function trocarSenha(Request $request): RedirectResponse
    {
        $jogador = $this->conta($request);

        $dados = $request->validate([
            'senha_atual' => ['required', 'string', 'max:200'],
            'password' => ['required', 'string', Password::min(8)->max(72), 'different:senha_atual'],
            'password_confirmation' => ['required', 'string', 'same:password'],
        ], [
            'senha_atual.required' => 'Digite a sua senha atual.',
            'password.required' => 'Escolha a nova senha.',
            'password.min' => 'A senha precisa ter pelo menos 8 caracteres.',
            'password.max' => 'A senha pode ter no máximo 72 caracteres.',
            'password.different' => 'A nova senha precisa ser diferente da atual.',
            'password_confirmation.required' => 'Repita a nova senha.',
            'password_confirmation.same' => 'As duas senhas precisam ser iguais.',
        ]);

        $this->exigirSenhaAtual($jogador, (string) $dados['senha_atual'], 'senha_atual');

        $jogador->forceFill(['password' => $dados['password']])->setRememberToken(Str::random(60));
        $jogador->save();

        // Quem tinha a senha antiga em outro navegador ("continuar conectado") perde o cookie; esta sessão ganha id novo.
        $request->session()->regenerate();

        return redirect()->route('perfil')->with('aviso', 'Senha trocada.');
    }

    public function excluir(Request $request): RedirectResponse
    {
        $jogador = $this->conta($request);

        $dados = $request->validate(['senha_atual' => ['required', 'string', 'max:200'], 'confirmar' => ['required', 'accepted']], [
            'senha_atual.required' => 'Digite a sua senha para excluir a conta.',
            'confirmar.required' => 'Marque a confirmação para excluir a conta.',
            'confirmar.accepted' => 'Marque a confirmação para excluir a conta.',
        ]);

        $this->exigirSenhaAtual($jogador, (string) $dados['senha_atual'], 'senha_atual');

        // Sair antes de apagar: o logout regrava o jogador (token de "lembrar") e ressuscitaria a linha apagada.
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        // Tentativas, progresso, pistas, Passeio e mensagens caem em cascata; o apelido e o e-mail ficam livres.
        // A cota de IA não renasce com a exclusão: `usos_ia` perde o vínculo com a pessoa e com a tentativa (que sumiria
        // em cascata e levaria a linha junto), mas a linha, o modelo, o IP e o custo ficam contando.
        $tentativas = DB::table('tentativas')->where('jogador_id', $jogador->getKey())->select('id');
        DB::table('usos_ia')
            ->where(fn ($q) => $q->where('jogador_id', $jogador->getKey())->orWhereIn('tentativa_id', $tentativas))
            ->update(['jogador_id' => null, 'tentativa_id' => null]);
        $jogador->delete();

        return redirect()->route('inicio')->with('aviso', 'Conta excluída.');
    }

    private function conta(Request $request): Jogador
    {
        $jogador = $request->user();
        abort_unless($jogador instanceof Jogador, 401);
        abort_if($jogador->ehVisitante(), 403);

        return $jogador;
    }

    private function exigirSenhaAtual(Jogador $jogador, string $senha, string $campo): void
    {
        if (! Hash::check($senha, (string) $jogador->password)) {
            throw ValidationException::withMessages([$campo => 'A senha atual não confere.']);
        }
    }
}
